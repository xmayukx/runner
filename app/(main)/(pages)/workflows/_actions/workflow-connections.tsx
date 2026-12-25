"use server";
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
  if (count) return `${type} template saved`;
};

export const onGetWorkflows = async () => {
  const user = await currentUser();

  if (user) {
    const workflows = await db.workflows.findMany({
      where: {
        userId: user.id,
      },
    });

    if (workflows) return workflows;
  }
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

    if (workflow) return { message: "workflow created" };
    return { message: "workflow not created" };
  }
};

export const onGetNodesEdges = async (flowId: string) => {
  const userId = await requireUserId();
  const nodesEdges = await db.workflows.findFirst({
    where: { id: flowId, userId },
    select: { nodes: true, edges: true },
  });
  if (nodesEdges?.nodes && nodesEdges?.edges) return nodesEdges;
};
