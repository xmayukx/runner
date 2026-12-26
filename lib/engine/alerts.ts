import { db } from "@/lib/db";
import type { Senders } from "./execute";
import { safe } from "./template";

/** Tells the owner a run failed, in the app they chose. Never throws, so it can't fail a run. */
export async function alertFailure(runId: string, send: Senders) {
  try {
    const run = await db.run.findUnique({
      where: { id: runId },
      include: { workflow: true, steps: { where: { status: "failed" }, orderBy: { position: "asc" } } },
    });
    const app = run?.workflow.alertApp;
    if (!run || !app) return;

    const text = [
      `Runner: "${safe(run.workflow.name, app)}" failed for ${safe(run.fileName, app)}`,
      ...run.steps.map((s) => `${s.type}: ${safe(s.detail ?? "Failed", app)}`),
    ].join("\n");

    if (app === "Discord") {
      const hook = await db.discordWebhook.findFirst({ where: { userId: run.userId } });
      if (hook) await send.sendDiscord(hook.url, text);
    } else if (app === "Slack") {
      const slack = await db.slack.findFirst({ where: { userId: run.userId } });
      const channels = run.workflow.slackChannels;
      if (slack && channels.length) await send.sendSlack(slack.slackAccessToken, channels, text);
    }
  } catch (error) {
    console.error("Failure alert not sent", error instanceof Error ? error.message : error);
  }
}
