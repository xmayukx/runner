"use server";

import { db } from "@/lib/db";
import { creditsLabel } from "@/lib/engine/credits";
import { currentUser } from "@clerk/nextjs/server";

export const onPaymentDetails = async () => {
  const user = await currentUser();

  if (user) {
    const connection = await db.user.findFirst({
      where: {
        clerkId: user.id,
      },
      select: {
        tier: true,
        credits: true,
        creditBalance: true,
      },
    });
    if (connection) {
      return { tier: connection.tier, credits: creditsLabel(connection) };
    }
  }
};
