"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import { ensureListening } from "@/lib/listening";
import { readiness } from "@/lib/engine/readiness";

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
  revalidatePath("/", "layout");
  if (count) return { message: "Flow saved" };
};

export const onFlowPublish = async (workflowId: string, state: boolean) => {
  const userId = await requireUserId();
  const flow = await db.workflows.findFirst({ where: { id: workflowId, userId } });
  if (!flow) return { ok: false, message: "Workflow not found" };

  if (!state) {
    await db.workflows.update({ where: { id: flow.id }, data: { publish: false } });
    revalidatePath("/", "layout");
    return { ok: true, message: "New files are ignored" };
  }

  const { ready, missing } = await readiness(userId, flow);
  if (!ready) return { ok: false, message: missing.join(". ") };
  try {
    await ensureListening(userId);
  } catch (error) {
    console.error("Could not watch Drive", error instanceof Error ? error.message : error);
    return { ok: false, message: "Could not listen to your Drive. Sign out, sign in with Google and try again." };
  }
  await db.workflows.update({ where: { id: flow.id }, data: { publish: true } });
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: missing.length ? `Listening. Still to set up: ${missing.join(". ")}` : "Listening to your Drive",
  };
};

/** Restarts a lapsed listener when the app is opened. */
export const onEnsureListening = async () => {
  const userId = await requireUserId();
  if (!(await db.workflows.count({ where: { userId, publish: true } }))) return;
  await ensureListening(userId).catch((error) =>
    console.error("Could not watch Drive", error instanceof Error ? error.message : error),
  );
};
