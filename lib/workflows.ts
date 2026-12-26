import { db } from "@/lib/db";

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
