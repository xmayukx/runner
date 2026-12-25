import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

const colour: Record<string, string> = {
  succeeded: "text-green-500",
  failed: "text-red-500",
  retrying: "text-amber-500",
};

export default async function RunsPage() {
  const userId = await requireUserId();
  const runs = await db.run.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { workflow: { select: { name: true } }, steps: { orderBy: { position: "asc" } } },
  });

  return (
    <div className="flex flex-col">
      <h1 className="border-b p-6 text-4xl">Runs</h1>
      {runs.length === 0 ? (
        <p className="p-6 text-muted-foreground">
          No runs yet. Publish a workflow, create a listener, then add a new file to your Drive.
        </p>
      ) : (
        <ul className="flex flex-col gap-3 p-6">
          {runs.map((run) => (
            <li key={run.id} className="rounded-lg border p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">
                  {run.workflow.name}: {run.fileName}
                </p>
                <p className={colour[run.status] ?? "text-muted-foreground"}>{run.status}</p>
              </div>
              <p className="text-sm text-muted-foreground">
                <time dateTime={run.createdAt.toISOString()}>
                  {run.createdAt.toLocaleString("en-GB", { timeZone: "UTC" })} UTC
                </time>
              </p>
              <ol className="mt-3 flex flex-col gap-1 text-sm">
                {run.steps.map((step) => (
                  <li key={step.id}>
                    {step.type}: <span className={colour[step.status] ?? "text-muted-foreground"}>{step.status}</span>
                    {step.detail && <span className="text-muted-foreground"> ({step.detail})</span>}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
