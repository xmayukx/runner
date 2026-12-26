"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { Option } from "@/store/store";
import { auth, currentUser } from "@clerk/nextjs/server";

export const getGoogleListener = async () => {
  const { userId } = await auth();

  if (userId) {
    const listener = await db.user.findUnique({
      where: {
        clerkId: userId,
      },
      select: {
        googleResourceId: true,
      },
    });
    if (listener) return listener;
  }
};

export const onCreateNodeTemplate = async (
  content: string,
  type: string,
  workflowId: string,
  channels?: Option[],
) => {
  const userId = await requireUserId();
  const data =
    type === "Discord"
      ? { discordTemplate: content }
      : type === "Slack"
        ? { slackTemplate: content, slackChannels: Array.from(new Set((channels ?? []).map((c) => c.value))) }
        : type === "Notion"
          ? { notionTemplate: JSON.stringify(content) }
          : null;
  if (!data) return;

  // scoped by owner: someone else's workflow id updates nothing
  const { count } = await db.workflows.updateMany({ where: { id: workflowId, userId }, data });
  revalidatePath("/", "layout");
  if (count) return `${type} template saved`;
};

export const onGetWorkflows = async () => {
  const userId = await requireUserId();
  return db.workflows.findMany({ where: { userId } });
};

export const onCreateWorkflow = async (name: string, description: string) => {
  const user = await currentUser();

  if (user) {
    const workflow = await db.workflows.create({
      data: {
        userId: user.id,
        name,
        description,
      },
    });

    revalidatePath("/", "layout");
    if (workflow) return { message: "workflow created" };
    return { message: "workflow not created" };
  }
};

export const onGetNodesEdges = async (flowId: string) => {
  const userId = await requireUserId();
  const nodesEdges = await db.workflows.findFirst({
    where: { id: flowId, userId },
    select: {
      name: true,
      publish: true,
      nodes: true,
      edges: true,
      discordTemplate: true,
      slackTemplate: true,
      notionTemplate: true,
    },
  });
  if (nodesEdges) return nodesEdges;
};
