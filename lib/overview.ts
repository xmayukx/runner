import { db } from "@/lib/db";
import { routeTypes } from "@/lib/route";

const DAY = 24 * 60 * 60 * 1000;
const CONTROL = ["Condition", "Wait", "Daily Digest"];
const real = { NOT: { triggerKey: { startsWith: "test-" } } };

/** Everything the dashboard shows, for one user. */
export async function overview(userId: string, now = Date.now()) {
  const today = new Date(new Date(now).toISOString().slice(0, 10)).getTime();
  const [user, flows, week, recent, everRan, connections] = await Promise.all([
    db.user.findUnique({ where: { clerkId: userId }, select: { tier: true, credits: true, creditBalance: true, driveWatchExpires: true } }),
    db.workflows.findMany({ where: { userId }, select: { id: true, name: true, publish: true, nodes: true, edges: true } }),
    db.run.findMany({
      where: { userId, createdAt: { gte: new Date(today - 6 * DAY) }, ...real },
      orderBy: { createdAt: "desc" },
      select: { workflowId: true, createdAt: true, status: true, triggerKey: true, fileName: true, steps: { select: { type: true, status: true, detail: true } } },
    }),
    db.run.findMany({
      where: { userId, ...real },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, fileName: true, status: true, createdAt: true, triggerKey: true, workflow: { select: { name: true } } },
    }),
    db.run.count({ where: { userId, status: "succeeded", ...real }, take: 1 }),
    db.connections.count({ where: { userId } }),
  ]);

  const days = Array.from({ length: 7 }, (_, i) => new Date(today - (6 - i) * DAY));
  const sameDay = (a: Date, b: Date) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
  const perDay = (failed: boolean) => days.map((day) => week.filter((r) => sameDay(r.createdAt, day) && (r.status === "failed") === failed).length);

  const steps = week.flatMap((r) => r.steps).filter((s) => !CONTROL.includes(s.type));
  const count = (status: string) => steps.filter((s) => s.status === status).length;
  const sent = count("succeeded");
  const failed = count("failed");

  const live = flows
    .filter((f) => f.publish)
    .map((f) => {
      const runs = week.filter((r) => r.workflowId === f.id);
      return { id: f.id, name: f.name, types: routeTypes(f.nodes, f.edges), runs: runs.length, last: runs[0]?.createdAt ?? null };
    });

  // one line per thing the user can act on
  const problems: { title: string; text: string; href: string; action: string }[] = [];
  if (live.length && !(user?.driveWatchExpires && user.driveWatchExpires.getTime() > now))
    problems.push({ title: "Runner is not listening to your Drive", text: "Turn a workflow off and on again.", href: "/workflows", action: "Open workflows" });
  const balance = user?.creditBalance ?? Number(user?.credits);
  if (user?.credits !== "Unlimited" && Number.isFinite(balance) && balance <= 0)
    problems.push({ title: "You are out of credits", text: "Nothing can be sent until you have more.", href: "/billing", action: "See plans" });
  const seen = new Set<string>();
  for (const run of week) {
    if (run.status !== "failed" || seen.has(run.workflowId) || seen.size === 3) continue;
    seen.add(run.workflowId);
    const step = run.steps.find((s) => s.status === "failed");
    problems.push({
      title: `${run.fileName} did not get through`,
      text: step ? `${step.type}: ${step.detail ?? "failed"}` : "The run failed.",
      href: `/workflows/editor/${run.workflowId}`,
      action: "Open workflow",
    });
  }

  const setup = [
    { label: "Connect Discord, Slack or Notion", done: connections > 0, href: "/connections" },
    { label: "Create a workflow", done: flows.length > 0, href: "/templates" },
    { label: "Turn it on", done: live.length > 0, href: "/workflows" },
    { label: "Get a first file delivered", done: everRan > 0, href: "/logs" },
  ];

  return {
    live,
    recent,
    problems,
    setup: everRan > 0 ? null : setup,
    days,
    completed: perDay(false),
    failedPerDay: perDay(true),
    outcomes: { sent, failed, skipped: count("skipped") },
    stats: {
      files: new Set(week.map((r) => r.triggerKey)).size,
      sent,
      rate: sent + failed ? Math.round((sent / (sent + failed)) * 100) : null,
      on: live.length,
    },
  };
}
