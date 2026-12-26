// Incoming webhooks: another app starts a workflow.
import { createHash, randomUUID, timingSafeEqual } from "crypto";
import { db } from "@/lib/db";

const PER_HOUR = 60;

const digest = (value: string) => createHash("sha256").update(value).digest();

export function hookKey(nodesJson: string | null): string | null {
  try {
    const trigger = JSON.parse(nodesJson || "[]").find((n: any) => n.type === "Google Drive");
    return trigger?.data?.metadata?.hookKey || null;
  } catch {
    return null;
  }
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

type Result = { status: number; message: string; run?: { id: string; userId: string } };

export async function queueHookRun(workflowId: string, key: string, body: unknown): Promise<Result> {
  const flow = await db.workflows.findUnique({ where: { id: workflowId } });
  const expected = flow && hookKey(flow.nodes);
  // the same answer for a wrong id and a wrong key, so ids can't be probed
  if (!flow || !expected || !timingSafeEqual(digest(key), digest(expected))) return { status: 404, message: "Not found" };
  if (!flow.publish) return { status: 409, message: "This workflow is turned off" };

  const recent = await db.run.count({
    where: { workflowId, triggerKey: { startsWith: "hook:" }, createdAt: { gt: new Date(Date.now() - 3_600_000) } },
  });
  if (recent >= PER_HOUR) return { status: 429, message: `Limit of ${PER_HOUR} an hour reached` };

  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const url = text(input.url, 500);
  const triggerKey = `hook:${text(input.id, 100) || randomUUID()}`;
  const { count } = await db.run.createMany({
    data: [
      {
        workflowId,
        userId: flow.userId,
        triggerKey,
        fileName: text(input.name, 200) || "Webhook call",
        fileUrl: /^https?:\/\/\S+$/.test(url) ? url : null,
      },
    ],
    skipDuplicates: true,
  });
  const run = await db.run.findUniqueOrThrow({ where: { workflowId_triggerKey: { workflowId, triggerKey } } });
  if (!count && run.status !== "queued") return { status: 200, message: "Already received" };
  return { status: 202, message: "Started", run: { id: run.id, userId: run.userId } };
}
