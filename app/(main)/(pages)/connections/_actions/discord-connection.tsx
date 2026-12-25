"use server";

import { db } from "@/lib/db";
import { sendDiscord } from "@/lib/integrations";
import { requireUserId } from "@/lib/session";

export const getDiscordConnectionUrl = async () => {
  const userId = await requireUserId();
  const webhook = await db.discordWebhook.findFirst({
    where: { userId },
    select: { name: true, guildName: true },
  });
  // the webhook URL is a secret, so the browser only learns that one exists
  return webhook && { ...webhook, url: "stored-on-server" };
};

export const testDiscordMessage = async (content: string) => {
  const userId = await requireUserId();
  const hook = await db.discordWebhook.findFirst({ where: { userId } });
  if (!hook || !content) return { message: "failed request" };
  await sendDiscord(hook.url, content);
  return { message: "success" };
};
