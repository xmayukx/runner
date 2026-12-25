import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { startDriveWatch } from "@/lib/drive";

export async function GET(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ message: "Not signed in" }, { status: 401 });

  // a tunnel is only needed in development; in production use our own origin
  const origin =
    (process.env.NODE_ENV !== "production" && process.env.NGROK_URI) || new URL(req.url).origin;

  try {
    await startDriveWatch(userId, `${origin}/api/drive-activity/notification`);
    return new NextResponse("Listening for new files in your Drive");
  } catch (error) {
    console.error("Could not watch Drive", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "Could not start listening to Drive" }, { status: 500 });
  }
}
