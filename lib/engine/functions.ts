import { db } from "@/lib/db";
import { listDriveChanges, startDriveWatch } from "@/lib/drive";
import { inngest } from "@/lib/inngest";
import { queueRunsForChanges } from "./changes";
import { abandonRun, executeRun } from "./execute";

const RETRIES = 3;

export const driveChanged = inngest.createFunction(
  // one at a time per user, so two notifications can't read the same page at once
  { id: "drive-changed", retries: RETRIES, concurrency: { key: "event.data.userId", limit: 1 } },
  { event: "drive/changed" },
  async ({ event, step }) => {
    const { userId } = event.data;
    const runIds = await step.run("queue-runs", async () =>
      queueRunsForChanges(userId, await listDriveChanges(userId)),
    );
    if (runIds.length) {
      await step.sendEvent(
        "start-runs",
        // the event id stops the same run being started twice
        runIds.map((runId) => ({ id: runId, name: "run/requested", data: { runId, userId } })),
      );
    }
    return { queued: runIds.length };
  },
);

export const runWorkflow = inngest.createFunction(
  {
    id: "run-workflow",
    retries: RETRIES,
    onFailure: async ({ event }) => abandonRun(event.data.event.data.runId),
  },
  { event: "run/requested" },
  async ({ event, step, attempt }) =>
    step.run("execute", () => executeRun(event.data.runId, attempt >= RETRIES)),
);

export const renewWatches = inngest.createFunction(
  { id: "renew-drive-watches" },
  { cron: "0 3 * * *" },
  async ({ step }) => {
    const due = await step.run("find-expiring", () =>
      db.user.findMany({
        where: {
          driveWatchAddress: { not: null },
          driveWatchExpires: { gt: new Date(), lt: new Date(Date.now() + 48 * 60 * 60 * 1000) },
        },
        select: { clerkId: true, driveWatchAddress: true },
      }),
    );
    for (const user of due) {
      await step.run(`renew-${user.clerkId}`, async () => {
        try {
          await startDriveWatch(user.clerkId, user.driveWatchAddress!);
          return "renewed";
        } catch (error) {
          // one revoked account must not stop the others
          console.error("Watch renewal failed", error instanceof Error ? error.message : error);
          return "failed";
        }
      });
    }
  },
);

export const functions = [driveChanged, runWorkflow, renewWatches];
