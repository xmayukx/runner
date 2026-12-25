"use server";
import { db } from "@/lib/db";
import { createNotionPage } from "@/lib/integrations";
import { requireUserId } from "@/lib/session";

export const getNotionConnection = async () => {
  const userId = await requireUserId();
  const connection = await db.notion.findFirst({
    where: { userId },
    select: { databaseId: true, workspaceName: true },
  });
  return connection && { ...connection, accessToken: "stored-on-server" };
};

export const testNotionPage = async (content: string) => {
  const userId = await requireUserId();
  const notion = await db.notion.findFirst({ where: { userId } });
  if (!notion || !content) return { message: "failed request" };
  await createNotionPage(notion.databaseId, notion.accessToken, content);
  return { message: "success" };
};
