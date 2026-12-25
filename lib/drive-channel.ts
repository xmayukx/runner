import { createHmac, timingSafeEqual } from "crypto";

// Google echoes this back on every notification, which proves we created the watch.
export const channelToken = (clerkId: string) =>
  createHmac("sha256", process.env.CLERK_SECRET_KEY!).update(`drive:${clerkId}`).digest("hex");

export function isValidChannelToken(token: string | null, clerkId: string) {
  const expected = Buffer.from(channelToken(clerkId));
  const given = Buffer.from(token ?? "");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
