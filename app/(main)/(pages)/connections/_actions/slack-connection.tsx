"use server";

import { Option } from "@/components/ui/multiple-selector";
import { db } from "@/lib/db";
import { sendSlack } from "@/lib/integrations";
import { requireUserId } from "@/lib/session";
import axios from "axios";

export const getSlackConnection = async () => {
  const userId = await requireUserId();
  const slack = await db.slack.findFirst({
    where: { userId },
    select: { teamId: true, teamName: true, userId: true },
  });
  return slack && { ...slack, slackAccessToken: "stored-on-server" };
};

export async function listBotChannels(): Promise<Option[]> {
  const userId = await requireUserId();
  const slack = await db.slack.findFirst({ where: { userId } });
  if (!slack) return [];

  const { data } = await axios.get(
    `https://slack.com/api/conversations.list?${new URLSearchParams({
      types: "public_channel,private_channel",
      limit: "200",
    })}`,
    { headers: { Authorization: `Bearer ${slack.slackAccessToken}` } },
  );
  if (!data.ok) throw new Error(data.error);

  return (data.channels ?? [])
    .filter((ch: { is_member: boolean }) => ch.is_member)
    .map((ch: { name: string; id: string }) => ({ label: ch.name, value: ch.id }));
}

export const testSlackMessage = async (channels: Option[], content: string) => {
  const userId = await requireUserId();
  const slack = await db.slack.findFirst({ where: { userId } });
  if (!slack || !content || !channels?.length) return { message: "Not sent" };
  try {
    await sendSlack(slack.slackAccessToken, channels.map((c) => c.value), content);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return { message: "Not sent" };
  }
  return { message: "Success" };
};
