import { db } from "@/lib/db";
import { createNotionPage, postWebhook, sendDiscord, sendSlack } from "@/lib/integrations";
import { alertFailure } from "./alerts";
import { returnCredit, takeCredit } from "./credits";
import { type GraphStep, planSteps, type Settings } from "./graph";
import { checkRule } from "./rules";
import { type FileInfo, fillTemplate, SAMPLE_FILE } from "./template";

const TURNED_OFF = "Workflow was turned off";

export const senders = { sendDiscord, sendSlack, createNotionPage, postWebhook };
export type Senders = typeof senders;

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error)).slice(0, 300);

/**
 * Runs, or resumes, one run. Steps that already succeeded are never sent again.
 * Returns "sleeping" while a Wait block is counting down.
 * Throws when a step failed and another attempt is allowed.
 */
export async function executeRun(runId: string, lastAttempt: boolean, send: Senders = senders) {
  const run = await db.run.findUnique({ where: { id: runId }, include: { workflow: true, steps: true } });
  if (!run || run.status === "succeeded" || run.status === "failed") return run?.status;

  const { workflow: flow, userId } = run;
  await db.run.update({ where: { id: runId }, data: { status: "running" } });

  const previous = new Map(run.steps.map((s) => [s.nodeId, s]));
  const blocked = new Set<string>();
  const stopped = new Map<string, string>(); // step id -> why nothing below it runs
  const asleep = new Set<string>(); // a running Wait and everything below it
  const test = run.triggerKey.startsWith("test-");
  let failed = false;
  let retry = false;

  const plan = planFor(run.triggerKey, planSteps(flow.nodes, flow.edges));
  // recorded up front so the activity view can show what is still to come
  await db.runStep.createMany({
    data: plan.map((s, position) => ({ runId, nodeId: s.id, type: s.type, position, status: "waiting" })),
    skipDuplicates: true,
  });

  for (const [position, step] of plan.entries()) {
    const record = (status: string, detail: string | null, charged = false) =>
      db.runStep.upsert({
        where: { runId_nodeId: { runId, nodeId: step.id } },
        create: { runId, nodeId: step.id, type: step.type, position, status, detail, charged },
        update: { status, detail, charged, position },
      });

    if (step.parents.some((p) => blocked.has(p))) {
      blocked.add(step.id);
      await record("skipped", "An earlier step did not succeed");
      continue;
    }
    const why = step.parents.map((p) => stopped.get(p)).find(Boolean);
    if (why) {
      stopped.set(step.id, why);
      await record("skipped", why);
      continue;
    }
    // left as "waiting" until the delay is over
    if (step.parents.some((p) => asleep.has(p))) {
      asleep.add(step.id);
      continue;
    }
    const before = previous.get(step.id);
    // checked before the shortcut below: what is under a digest never runs per file
    if (step.type === "Daily Digest" && !test) {
      stopped.set(step.id, "Sent in the daily digest");
      // every step is pre-recorded as waiting; anything else was decided in an earlier pass
      if (!before || before.status === "waiting") {
        if (step.at === undefined) await record("skipped", "No time set");
        else await record("held", "Held for the daily digest");
      }
      continue;
    }
    if (step.type === "Wait" && before?.detail === TURNED_OFF) {
      stopped.set(step.id, TURNED_OFF);
      continue;
    }
    if (before?.status === "succeeded") continue;
    // given up on in an earlier pass; a delayed run comes back through here
    if (before?.status === "failed" && !before.charged) {
      blocked.add(step.id);
      failed = true;
      continue;
    }

    if (step.type === "Condition") {
      const { pass, detail } = checkRule(step.rule, run);
      if (!pass) stopped.set(step.id, "Stopped by a condition");
      await record(pass ? "succeeded" : "skipped", detail);
      continue;
    }
    if (step.type === "Wait") {
      if (before?.status === "sleeping") {
        if (new Date(before.detail!) > new Date()) asleep.add(step.id);
        else if (!test && !flow.publish) {
          stopped.set(step.id, TURNED_OFF);
          await record("skipped", TURNED_OFF);
        } else await record("succeeded", "Waited");
      } else if (!step.minutes) {
        // carries on, as an empty Wait block always has
        await record("skipped", "No delay set");
      } else {
        asleep.add(step.id);
        await record("sleeping", new Date(Date.now() + step.minutes * 60_000).toISOString());
      }
      continue;
    }
    if (step.type === "Daily Digest") {
      // only a test gets here: it shows what would be sent, without waiting a day
      await record("succeeded", "Test run: sent now, not held");
      continue;
    }

    const action = await actionFor(step.type, userId, flow, send, run, step);
    if (typeof action === "string") {
      await record("skipped", action);
      continue;
    }

    // reserve the credit and note it in one transaction, so a retry can't charge twice
    const paid =
      before?.charged ||
      (await db.$transaction(async (tx) => {
        if (!(await takeCredit(userId, tx))) return false;
        await tx.runStep.upsert({
          where: { runId_nodeId: { runId, nodeId: step.id } },
          create: { runId, nodeId: step.id, type: step.type, position, status: "sending", charged: true },
          update: { status: "sending", charged: true },
        });
        return true;
      }));
    if (!paid) {
      blocked.add(step.id);
      failed = true;
      await record("failed", "No credits left");
      continue;
    }

    try {
      await action();
      await record("succeeded", null, true);
    } catch (error) {
      blocked.add(step.id);
      failed = true;
      if (lastAttempt) {
        await refund(runId, step.id, userId);
        await record("failed", reason(error));
      } else {
        retry = true;
        await record("failed", reason(error), true);
      }
    }
  }

  const status = retry ? "retrying" : asleep.size ? "sleeping" : failed ? "failed" : "succeeded";
  await db.run.update({
    where: { id: runId },
    data: { status, finishedAt: retry || asleep.size ? null : new Date() },
  });
  if (retry) throw new Error(`Run ${runId}: a step failed and will be retried`);
  if (status === "failed") await alertFailure(runId, send);
  return status;
}

// a digest run starts below its digest block
function planFor(triggerKey: string, plan: GraphStep[]) {
  if (!triggerKey.startsWith("digest:")) return plan;
  const from = new Set([triggerKey.split(":")[1]]);
  return plan.flatMap((step) => {
    const parents = step.parents.filter((p) => from.has(p));
    if (!parents.length) return [];
    from.add(step.id);
    return [{ ...step, parents: parents.filter((p) => p !== triggerKey.split(":")[1]) }];
  });
}

/** When the earliest running Wait in a run is over. */
export async function nextWake(runId: string) {
  const sleeping = await db.runStep.findMany({ where: { runId, status: "sleeping" }, select: { detail: true } });
  const times = sleeping.map((s) => Date.parse(s.detail!));
  return new Date(times.length ? Math.min(...times) : Date.now()).toISOString();
}

// only the call that clears `charged` gives the credit back
async function refund(runId: string, nodeId: string, userId: string) {
  await db.$transaction(async (tx) => {
    const { count } = await tx.runStep.updateMany({
      where: { runId, nodeId, charged: true, NOT: { status: "succeeded" } },
      data: { charged: false },
    });
    if (count) await returnCredit(userId, tx);
  });
}

/** Closes a run whose job gave up, returning credits for anything not sent. */
export async function abandonRun(runId: string, send: Senders = senders) {
  const run = await db.run.findUnique({ where: { id: runId }, include: { steps: true } });
  if (!run || run.status === "succeeded" || run.status === "failed") return;
  for (const step of run.steps) {
    if (step.charged && step.status !== "succeeded") await refund(runId, step.nodeId, run.userId);
  }
  await db.runStep.updateMany({
    where: { runId, status: "sending" },
    data: { status: "failed", detail: "The job stopped before finishing" },
  });
  await db.runStep.updateMany({
    where: { runId, status: { in: ["waiting", "sleeping"] } },
    data: { status: "skipped", detail: "The job stopped before reaching this step" },
  });
  await db.run.update({ where: { id: runId }, data: { status: "failed", finishedAt: new Date() } });
  await alertFailure(runId, send);
}

type Flow = {
  discordTemplate: string | null;
  slackTemplate: string | null;
  slackChannels: string[];
  notionTemplate: string | null;
};

/** The send to perform, or the reason this block does nothing. */
export async function actionFor(
  type: string,
  userId: string,
  flow: Flow,
  send: Senders,
  file: FileInfo = { ...SAMPLE_FILE, createdAt: new Date() },
  settings: Settings = {},
) {
  const fill = (template: string) => fillTemplate(template, file, type);
  if (type === "Discord") {
    const hook = await db.discordWebhook.findFirst({ where: { userId } });
    if (!hook) return "Discord is not connected";
    if (!flow.discordTemplate) return "No message saved";
    return () => send.sendDiscord(hook.url, fill(flow.discordTemplate!));
  }
  if (type === "Slack") {
    const slack = await db.slack.findFirst({ where: { userId } });
    if (!slack) return "Slack is not connected";
    if (!flow.slackTemplate || !flow.slackChannels.length) return "No message or channel saved";
    return () => send.sendSlack(slack.slackAccessToken, flow.slackChannels, fill(flow.slackTemplate!));
  }
  if (type === "Notion") {
    const notion = await db.notion.findFirst({ where: { userId } });
    if (!notion) return "Notion is not connected";
    if (!flow.notionTemplate) return "No content saved";
    return () => send.createNotionPage(notion.databaseId, notion.accessToken, fill(readTemplate(flow.notionTemplate!)));
  }
  if (type === "Custom Webhook") {
    if (!settings.url) return "No address saved";
    const body = { file_name: file.fileName, file_link: file.fileUrl, date: file.createdAt.toISOString() };
    return () => send.postWebhook(settings.url!, body);
  }
  return `${type} blocks do nothing yet`;
}

// templates are stored either as plain text or as a JSON string
export function readTemplate(template: string): string {
  try {
    const value = JSON.parse(template);
    return typeof value === "string" ? value : JSON.stringify(value);
  } catch {
    return template;
  }
}
