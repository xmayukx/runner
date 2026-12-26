"use server";

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/session";
import { deleteWorkflow, duplicateWorkflow, renameWorkflow } from "@/lib/workflows";

const done = (ok: boolean) => {
  revalidatePath("/workflows");
  return ok;
};

export async function onRenameWorkflow(id: string, name: string, description: string) {
  return done(await renameWorkflow(await requireUserId(), id, name, description));
}
export async function onDuplicateWorkflow(id: string) {
  return done(await duplicateWorkflow(await requireUserId(), id));
}
export async function onDeleteWorkflow(id: string) {
  return done(await deleteWorkflow(await requireUserId(), id));
}
