import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ message: "Not signed in" }, { status: 401 });

  // the editor asks for one workflow's runs
  const workflowId = new URL(request.url).searchParams.get("workflow") ?? undefined;

  const [user, published, runs] = await Promise.all([
    db.user.findUnique({ where: { clerkId: userId }, select: { driveWatchExpires: true } }),
    db.workflows.count({ where: { userId, publish: true } }),
    db.run.findMany({
      where: { userId, workflowId },
      orderBy: { createdAt: "desc" },
      take: 50,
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
          select: { nodeId: true, type: true, status: true, detail: true, durationMs: true },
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
