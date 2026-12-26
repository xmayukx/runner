import { headers } from "next/headers";
import { db } from "@/lib/db";
import { startDriveWatch } from "@/lib/drive";

// renew early enough that the daily job is never the only safety net
const FRESH_MS = 48 * 60 * 60 * 1000;

async function notificationAddress() {
  const h = await headers();
  // a tunnel is only needed in development; in production use our own origin
  const origin =
    (process.env.NODE_ENV !== "production" && process.env.NGROK_URI) ||
    `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  return `${origin}/api/drive-activity/notification`;
}

/** Makes sure Google is notifying us about this user's Drive. Call from a server action. */
export async function ensureListening(clerkId: string) {
  const user = await db.user.findUnique({
    where: { clerkId },
    select: { driveWatchExpires: true, driveWatchAddress: true },
  });
  const address = await notificationAddress();
  const fresh =
    user?.driveWatchAddress === address &&
    !!user.driveWatchExpires &&
    user.driveWatchExpires.getTime() > Date.now() + FRESH_MS;
  if (!fresh) await startDriveWatch(clerkId, address);
}
