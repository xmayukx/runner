import { db } from "@/lib/db";
import { buildTemplate, TEMPLATES } from "@/lib/templates";

// every query carries the owner, so another user's workflow id does nothing

export async function renameWorkflow(userId: string, id: string, name: string, description: string) {
  const trimmed = name.trim().slice(0, 80);
  if (!trimmed) return false;
  const { count } = await db.workflows.updateMany({
    where: { id, userId },
    data: { name: trimmed, description: description.trim().slice(0, 200) },
  });
  return count === 1;
}

/** A new, switched-off workflow from a ready-made one. Returns its id. */
export async function createFromTemplate(userId: string, templateId: string, offset: number) {
  const template = TEMPLATES.find((t) => t.id === templateId);
  // the offset comes from the browser; real ones are within a day
  if (!template || !Number.isInteger(offset) || Math.abs(offset) > 1440) return null;
  const { id } = await db.workflows.create({ data: { userId, ...buildTemplate(template, offset) } });
  return id;
}

/** A copy that starts switched off. */
export async function duplicateWorkflow(userId: string, id: string) {
  const flow = await db.workflows.findFirst({ where: { id, userId } });
  if (!flow) return false;
  const { id: _, publish: __, name, nodes, ...rest } = flow;
  await db.workflows.create({ data: { ...rest, nodes: nodes && withoutHookKey(nodes), name: `${name} (copy)`.slice(0, 80), publish: false } });
  return true;
}

function withoutHookKey(nodes: string) {
  try {
    const list = JSON.parse(nodes);
    for (const node of list) delete node.data?.metadata?.hookKey;
    return JSON.stringify(list);
  } catch {
    return nodes;
  }
}

/** Also removes its run history. */
export async function deleteWorkflow(userId: string, id: string) {
  const { count } = await db.workflows.deleteMany({ where: { id, userId } });
  return count === 1;
}
