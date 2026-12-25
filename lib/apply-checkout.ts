import { db } from "@/lib/db";
import Stripe from "stripe";

const CREDITS: Record<string, string> = { Unlimited: "Unlimited", Pro: "100" };

/** Upgrades only for a paid checkout that belongs to this user, and only once. */
export async function applyCheckout(
  stripe: Pick<Stripe, "checkout">,
  sessionId: string,
  userId: string,
) {
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items"],
  });
  const paid =
    session.status === "complete" &&
    (session.payment_status === "paid" || session.payment_status === "no_payment_required");
  const plan = session.line_items?.data[0]?.description;
  if (!paid || !plan || session.client_reference_id !== userId) return false;

  try {
    await db.$transaction([
      db.processedCheckout.create({ data: { sessionId, userId } }),
      db.user.update({
        where: { clerkId: userId },
        data: { tier: plan, credits: CREDITS[plan] ?? "10", creditBalance: null },
      }),
    ]);
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return false; // already applied
    throw error;
  }
  return true;
}
