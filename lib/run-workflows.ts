import { db } from "@/lib/db";
import { createNotionPage, sendDiscord, sendSlack } from "@/lib/integrations";

export const senders = { sendDiscord, sendSlack, createNotionPage };

async function getCredits(clerkId: string) {
  const user = await db.user.findUnique({ where: { clerkId }, select: { credits: true } });
  return user?.credits ?? "0";
}

/** Takes one credit. Compare-and-set, so parallel runs can't spend the same one. */
export async function spendCredit(clerkId: string): Promise<boolean> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const credits = await getCredits(clerkId);
    if (credits === "Unlimited") return true;
    const left = parseInt(credits, 10);
    if (!(left > 0)) return false;
    const { count } = await db.user.updateMany({
      where: { clerkId, credits },
      data: { credits: `${left - 1}` },
    });
    if (count) return true;
  }
  return false;
}

export async function runPublishedWorkflows(clerkId: string, send = senders) {
  const workflows = await db.workflows.findMany({ where: { userId: clerkId, publish: true } });

  for (const flow of workflows) {
    let steps: string[];
    try {
      steps = JSON.parse(flow.flowPath || "[]");
    } catch {
      console.error(`Workflow ${flow.id}: unreadable flow path`);
      continue;
    }

    for (const step of steps) {
      let action: (() => Promise<void>) | undefined;

      if (step === "Discord" && flow.discordTemplate) {
        const hook = await db.discordWebhook.findFirst({ where: { userId: clerkId } });
        if (hook) action = () => send.sendDiscord(hook.url, flow.discordTemplate!);
      } else if (step === "Slack" && flow.slackTemplate && flow.slackChannels.length) {
        const slack = await db.slack.findFirst({ where: { userId: clerkId } });
        if (slack)
          action = () =>
            send.sendSlack(slack.slackAccessToken, flow.slackChannels, flow.slackTemplate!);
      } else if (step === "Notion" && flow.notionTemplate) {
        const notion = await db.notion.findFirst({ where: { userId: clerkId } });
        if (notion)
          action = () =>
            send.createNotionPage(
              notion.databaseId,
              notion.accessToken,
              readTemplate(flow.notionTemplate!),
            );
      }
      if (!action) continue;

      // charged before sending, so a user with no credits sends nothing
      if (!(await spendCredit(clerkId))) return;
      try {
        await action();
      } catch (error) {
        console.error(`Workflow ${flow.id}: ${step} failed`, error instanceof Error ? error.message : error);
        await refundCredit(clerkId);
      }
    }
  }
}

async function refundCredit(clerkId: string) {
  const credits = await getCredits(clerkId);
  if (credits === "Unlimited") return;
  await db.user.updateMany({
    where: { clerkId, credits },
    data: { credits: `${parseInt(credits, 10) + 1}` },
  });
}

// templates are stored either as plain text or as a JSON string
function readTemplate(template: string): string {
  try {
    const value = JSON.parse(template);
    return typeof value === "string" ? value : JSON.stringify(value);
  } catch {
    return template;
  }
}
