import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

type Client = Prisma.TransactionClient;

/** Takes one credit. A single conditional update, so parallel runs can't overspend. */
export async function takeCredit(clerkId: string, client: Client = db): Promise<boolean> {
  const user = await client.user.findUnique({
    where: { clerkId },
    select: { credits: true, creditBalance: true },
  });
  if (!user) return false;
  if (user.credits === "Unlimited") return true;

  if (user.creditBalance === null) {
    // first use since the numeric column was added, or since a checkout reset it
    await client.user.updateMany({
      where: { clerkId, creditBalance: null },
      data: { creditBalance: parseInt(user.credits ?? "0", 10) || 0 },
    });
  }
  const { count } = await client.user.updateMany({
    where: { clerkId, creditBalance: { gt: 0 } },
    data: { creditBalance: { decrement: 1 } },
  });
  return count === 1;
}

export async function returnCredit(clerkId: string, client: Client = db) {
  await client.user.updateMany({
    where: { clerkId, creditBalance: { not: null }, NOT: { credits: "Unlimited" } },
    data: { creditBalance: { increment: 1 } },
  });
}

/** What to show the user. */
export const creditsLabel = (user: { credits: string | null; creditBalance: number | null }) =>
  user.credits === "Unlimited" ? "Unlimited" : String(user.creditBalance ?? user.credits ?? "0");
