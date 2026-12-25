"use server";

import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";

export const onCreateNodeEdges = async (
  flowId: string,
  nodes: string,
  edges: string,
  flowPath: string,
) => {
  const userId = await requireUserId();
  const { count } = await db.workflows.updateMany({
    where: { id: flowId, userId },
    data: { nodes, edges, flowPath },
  });
  if (count) return { message: "Flow saved" };
};

export const onFlowPublish = async (workflowId: string, state: boolean) => {
  const userId = await requireUserId();
  const { count } = await db.workflows.updateMany({
    where: { id: workflowId, userId },
    data: { publish: state },
  });
  return { message: count && state ? "true" : "false" };
};
