import { clerkClient } from "@clerk/nextjs/server";
import { google } from "googleapis";
import { v4 as uuidv4 } from "uuid";
import { db } from "@/lib/db";
import { channelToken } from "@/lib/drive-channel";
import type { ChangePage } from "@/lib/engine/changes";

// Google allows at most seven days for a changes watch
const WATCH_MS = 7 * 24 * 60 * 60 * 1000 - 60_000;

export async function driveFor(clerkId: string) {
  const clerk = await clerkClient();
  const { data } = await clerk.users.getUserOauthAccessToken(clerkId, "oauth_google");
  const token = data?.[0]?.token;
  if (!token) throw new Error("Google is not connected for this account");
  const oauth = new google.auth.OAuth2();
  oauth.setCredentials({ access_token: token });
  return google.drive({ version: "v3", auth: oauth });
}

export async function listDriveChanges(clerkId: string) {
  const drive = await driveFor(clerkId);
  return async (pageToken: string): Promise<ChangePage> => {
    const { data } = await drive.changes.list({
      pageToken,
      fields:
        "nextPageToken,newStartPageToken,changes(fileId,removed,file(name,mimeType,createdTime,trashed,webViewLink,parents))",
    });
    return data;
  };
}

/** Starts, or renews, the watch on a user's Drive. */
export async function startDriveWatch(clerkId: string, address: string) {
  const user = await db.user.findUnique({ where: { clerkId } });
  if (!user) throw new Error("Unknown user");
  const drive = await driveFor(clerkId);

  // keep our place while the old watch is alive; after a lapse, don't replay the backlog
  const alive = !!user.driveWatchExpires && user.driveWatchExpires > new Date();
  let pageToken = alive ? user.drivePageToken : null;
  const started = pageToken && user.driveWatchStarted ? user.driveWatchStarted : new Date();
  pageToken ||= (await drive.changes.getStartPageToken({})).data.startPageToken ?? null;
  if (!pageToken) throw new Error("Drive returned no start page token");

  const channelId = uuidv4();
  const { data } = await drive.changes.watch({
    pageToken,
    requestBody: {
      id: channelId,
      type: "web_hook",
      token: channelToken(clerkId),
      address,
      expiration: String(Date.now() + WATCH_MS),
    },
  });

  await db.user.update({
    where: { clerkId },
    data: {
      googleResourceId: data.resourceId,
      googleChannelId: channelId,
      drivePageToken: pageToken,
      driveWatchAddress: address,
      driveWatchStarted: started,
      driveWatchExpires: new Date(Number(data.expiration ?? Date.now() + WATCH_MS)),
    },
  });

  // otherwise the old watch keeps notifying until it expires
  if (user.googleChannelId && user.googleResourceId) {
    await drive.channels
      .stop({ requestBody: { id: user.googleChannelId, resourceId: user.googleResourceId } })
      .catch(() => {});
  }
}
