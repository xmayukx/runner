"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";

export async function getAlertSettings(workflowId: string) {
  const userId = await requireUserId();
  const [flow, discord, slack] = await Promise.all([
    db.workflows.findFirst({ where: { id: workflowId, userId }, select: { alertApp: true, slackChannels: true } }),
    db.discordWebhook.count({ where: { userId } }),
    db.slack.count({ where: { userId } }),
  ]);
  if (!flow) return null;
  return { app: flow.alertApp ?? "", discord: discord > 0, slack: slack > 0 && flow.slackChannels.length > 0 };
}

export async function setAlertApp(workflowId: string, app: string) {
  const userId = await requireUserId();
  if (app !== "" && app !== "Discord" && app !== "Slack") return false;
  const { count } = await db.workflows.updateMany({
    where: { id: workflowId, userId },
    data: { alertApp: app || null },
  });
  revalidatePath("/", "layout");
  return count === 1;
}
