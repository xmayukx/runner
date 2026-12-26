"use server";

import { driveFor } from "@/lib/drive";
import { folderPaths } from "@/lib/folders";
import { requireUserId } from "@/lib/session";

/** The signed-in user's Drive folders, named with their parents. */
export async function listFolders() {
  const drive = await driveFor(await requireUserId());
  const folders: { id?: string | null; name?: string | null; parents?: string[] | null }[] = [];
  let pageToken: string | undefined;
  // a cap so a huge Drive cannot hold the request open
  for (let page = 0; page < 5; page++) {
    const { data } = await drive.files.list({
      q: "mimeType='application/vnd.google-apps.folder' and trashed=false",
      fields: "nextPageToken,files(id,name,parents)",
      pageSize: 1000,
      pageToken,
    });
    folders.push(...(data.files ?? []));
    pageToken = data.nextPageToken ?? undefined;
    if (!pageToken) break;
  }
  return folderPaths(folders);
}
