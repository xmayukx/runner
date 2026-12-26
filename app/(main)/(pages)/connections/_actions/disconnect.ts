"use server";

import { revalidatePath } from "next/cache";
import { disconnect } from "@/lib/connections";
import { requireUserId } from "@/lib/session";

export async function onDisconnect(app: string) {
  const userId = await requireUserId();
  // the argument comes from the browser, so only known names are accepted
  if (app !== "Discord" && app !== "Slack" && app !== "Notion") return false;
  await disconnect(userId, app);
  revalidatePath("/connections");
  return true;
}
