import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { creditsLabel } from "@/lib/engine/credits";

export const dynamic = "force-dynamic";

/** What the navigation shows: credits, counts, and workflows for search. */
export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ message: "Not signed in" }, { status: 401 });

  const [user, workflows, runs, connections] = await Promise.all([
    db.user.findUnique({ where: { clerkId: userId }, select: { tier: true, credits: true, creditBalance: true } }),
    db.workflows.findMany({ where: { userId }, select: { id: true, name: true } }),
    db.run.count({ where: { userId, NOT: { triggerKey: { startsWith: "test-" } } } }),
    db.connections.findMany({ where: { userId }, select: { type: true } }),
  ]);
  return NextResponse.json({
    tier: user?.tier ?? null,
    credits: user ? creditsLabel(user) : null,
    workflows,
    runs,
    // Google Drive comes with sign-in
    connections: new Set(["Google Drive", ...connections.map((c) => c.type)]).size,
  });
}
