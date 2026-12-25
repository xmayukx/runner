import { db } from "@/lib/db";
import { isValidChannelToken } from "@/lib/drive-channel";
import { runPublishedWorkflows } from "@/lib/run-workflows";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const resourceId = req.headers.get("x-goog-resource-id");
  if (!resourceId) {
    return NextResponse.json({ message: "Missing resource id" }, { status: 400 });
  }

  const user = await db.user.findFirst({
    where: { googleResourceId: resourceId },
    select: { clerkId: true },
  });
  if (!user || !isValidChannelToken(req.headers.get("x-goog-channel-token"), user.clerkId)) {
    return NextResponse.json({ message: "Unknown channel" }, { status: 403 });
  }

  // Google's first message only confirms the watch was created
  if (req.headers.get("x-goog-resource-state") !== "sync") {
    await runPublishedWorkflows(user.clerkId);
  }
  return NextResponse.json({ message: "ok" });
}
