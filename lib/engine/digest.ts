import { db } from "@/lib/db";
import { planSteps } from "./graph";

const SLOT = 30; // minutes; the job that sends digests runs this often
const MAX_LIST = 1500; // Discord rejects messages over 2000 characters

const slotOf = (minutes: number) => (Math.floor((((minutes % 1440) + 1440) % 1440) / SLOT) * SLOT) % 1440;

function fileList(files: { fileName: string; fileUrl: string | null }[]) {
  const lines: string[] = [];
  let length = 0;
  for (const f of files) {
    const line = f.fileUrl ? `${f.fileName} ${f.fileUrl}` : f.fileName;
    if (length + line.length > MAX_LIST) break;
    lines.push(line);
    length += line.length + 1;
  }
  const more = files.length - lines.length;
  return [...lines, ...(more ? [`and ${more} more`] : [])].join("\n");
}

/**
 * Turns the files held by each digest block that is due into one run.
 * Returns every digest run still waiting to start. Safe to repeat.
 */
export async function queueDigests(now = new Date()) {
  const minute = slotOf(now.getUTCHours() * 60 + now.getUTCMinutes());
  const slot = `${now.toISOString().slice(0, 10)}T${minute}`;
  const flows = await db.workflows.findMany({ where: { publish: true, nodes: { contains: "Daily Digest" } } });

  for (const flow of flows) {
    for (const node of planSteps(flow.nodes, flow.edges)) {
      if (node.type !== "Daily Digest" || node.at === undefined || slotOf(node.at) !== minute) continue;
      await db.$transaction(async (tx) => {
        const triggerKey = `digest:${node.id}:${slot}`;
        if (await tx.run.findUnique({ where: { workflowId_triggerKey: { workflowId: flow.id, triggerKey } } })) return;
        const held = await tx.runStep.findMany({
          where: { nodeId: node.id, status: "held", run: { workflowId: flow.id } },
          include: { run: true },
          orderBy: { run: { createdAt: "asc" } },
        });
        if (!held.length) return;
        await tx.run.create({
          data: { workflowId: flow.id, userId: flow.userId, triggerKey, fileName: fileList(held.map((h) => h.run)) },
        });
        await tx.runStep.updateMany({
          where: { id: { in: held.map((h) => h.id) } },
          data: { status: "succeeded", detail: "Included in the digest" },
        });
      });
    }
  }

  return db.run.findMany({
    where: { status: "queued", triggerKey: { startsWith: "digest:" } },
    select: { id: true, userId: true },
  });
}
