import { db } from "@/lib/db";

// Called only by the OAuth callbacks, after the state check.
type Kind = "Discord" | "Notion" | "Slack";
type Link = { discordWebhookId?: string; notionId?: string; slackId?: string };

async function link(userId: string, type: Kind, ids: Link) {
  await db.connections.upsert({
    where: { userId_type: { userId, type } },
    create: { userId, type, ...ids },
    update: ids,
  });
}

export async function saveDiscord(
  userId: string,
  data: { webhookId: string; url: string; name: string; guildName: string; guildId: string; channelId: string },
) {
  const hook = await db.discordWebhook.upsert({
    where: { userId_channelId: { userId, channelId: data.channelId } },
    create: { userId, ...data },
    update: data,
  });
  await link(userId, "Discord", { discordWebhookId: hook.id });
}

export async function saveNotion(
  userId: string,
  data: { accessToken: string; workspaceId: string; databaseId: string; workspaceName: string; workspaceIcon: string },
) {
  const notion = await db.notion.upsert({
    where: { userId_workspaceId: { userId, workspaceId: data.workspaceId } },
    create: { userId, ...data },
    update: data,
  });
  await link(userId, "Notion", { notionId: notion.id });
}

export async function saveSlack(
  userId: string,
  data: { appId: string; authedUserId: string; authedUserToken: string; slackAccessToken: string; botUserId: string; teamId: string; teamName: string },
) {
  const slack = await db.slack.upsert({
    where: { userId_teamId: { userId, teamId: data.teamId } },
    create: { userId, ...data },
    update: data,
  });
  await link(userId, "Slack", { slackId: slack.id });
}

/** Forgets the stored credentials. Access granted inside the app is managed there. */
export async function disconnect(userId: string, type: Kind) {
  await db.$transaction([
    db.connections.deleteMany({ where: { userId, type } }),
    type === "Discord"
      ? db.discordWebhook.deleteMany({ where: { userId } })
      : type === "Slack"
        ? db.slack.deleteMany({ where: { userId } })
        : db.notion.deleteMany({ where: { userId } }),
  ]);
}
