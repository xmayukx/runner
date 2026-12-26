import { db } from "@/lib/db";
import { planSteps, watchedFolder } from "./graph";

export type Change = {
  fileId?: string | null;
  removed?: boolean | null;
  file?: {
    name?: string | null;
    mimeType?: string | null;
    createdTime?: string | null;
    trashed?: boolean | null;
    webViewLink?: string | null;
    parents?: string[] | null;
  } | null;
};
export type ChangePage = {
  changes?: Change[] | null;
  nextPageToken?: string | null;
  newStartPageToken?: string | null;
};

const FOLDER = "application/vnd.google-apps.folder";

/**
 * Reads what changed since last time and queues one run per new file per
 * published workflow. Returns the runs still waiting to start. Safe to repeat.
 */
export async function queueRunsForChanges(
  userId: string,
  listChanges: (pageToken: string) => Promise<ChangePage>,
): Promise<string[]> {
  const user = await db.user.findUnique({ where: { clerkId: userId } });
  if (!user?.drivePageToken || !user.driveWatchStarted) return [];

  const files = new Map<string, { name: string; url: string | null; mimeType: string | null; parents: string[] }>();
  let token = user.drivePageToken;
  let next = token;
  for (;;) {
    const page = await listChanges(token);
    for (const { fileId, removed, file } of page.changes ?? []) {
      if (!fileId || removed || !file || file.trashed || file.mimeType === FOLDER) continue;
      // edits to older files don't count
      if (!file.createdTime || new Date(file.createdTime) < user.driveWatchStarted) continue;
      files.set(fileId, { name: file.name ?? "Untitled", url: file.webViewLink ?? null, mimeType: file.mimeType ?? null, parents: file.parents ?? [] });
    }
    if (page.nextPageToken) token = page.nextPageToken;
    else {
      next = page.newStartPageToken ?? token;
      break;
    }
  }

  let waiting: string[] = [];
  if (files.size) {
    const published = await db.workflows.findMany({
      where: { userId, publish: true },
      select: { id: true, nodes: true, edges: true },
    });
    // a workflow with nothing after its trigger has nothing to run
    const flows = published.filter((f) => planSteps(f.nodes, f.edges).length > 0);
    await db.run.createMany({
      data: flows.flatMap((flow) => {
        const folder = watchedFolder(flow.nodes);
        return [...files]
          .filter(([, f]) => !folder || f.parents.includes(folder))
          .map(([fileId, f]) => ({
            workflowId: flow.id,
            userId,
            triggerKey: fileId,
            fileName: f.name,
            fileUrl: f.url,
            mimeType: f.mimeType,
          }));
      }),
      skipDuplicates: true,
    });
    const queued = await db.run.findMany({
      where: { userId, status: "queued", triggerKey: { in: [...files.keys()] } },
      select: { id: true },
    });
    waiting = queued.map((r) => r.id);
  }

  // moved on only after the runs exist, so a crash re-reads rather than loses
  await db.user.update({ where: { clerkId: userId }, data: { drivePageToken: next } });
  return waiting;
}
