"use server";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";

export const getUserData = async () => {
  const clerkId = await requireUserId();
  return db.user.findUnique({ where: { clerkId }, include: { connections: true } });
};
