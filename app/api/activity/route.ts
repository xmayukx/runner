import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ message: "Not signed in" }, { status: 401 });

  const [user, published, runs] = await Promise.all([
    db.user.findUnique({ where: { clerkId: userId }, select: { driveWatchExpires: true } }),
    db.workflows.count({ where: { userId, publish: true } }),
    db.run.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        workflowId: true,
        triggerKey: true,
        fileName: true,
        fileUrl: true,
        status: true,
        createdAt: true,
        workflow: { select: { name: true } },
        steps: {
          orderBy: { position: "asc" },
          select: { nodeId: true, type: true, status: true, detail: true },
        },
      },
    }),
  ]);

  return NextResponse.json({
    published,
    listening: published > 0 && !!user?.driveWatchExpires && user.driveWatchExpires > new Date(),
    runs,
  });
}
