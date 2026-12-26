// Server-side senders. Deliberately not "use server": a server action is a public
// endpoint, and these accept arbitrary URLs and tokens.
import { Client } from "@notionhq/client";
import axios from "axios";
import { safePost } from "./safe-post";

export async function sendDiscord(webhookUrl: string, content: string) {
  await axios.post(webhookUrl, { content });
}

export async function sendSlack(token: string, channels: string[], content: string) {
  await Promise.all(
    channels.map(async (channel) => {
      const { data } = await axios.post(
        "https://slack.com/api/chat.postMessage",
        { channel, text: content },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json;charset=utf-8",
          },
        },
      );
      // Slack answers 200 even when it rejects a message
      if (!data.ok) throw new Error(`Slack: ${data.error}`);
    }),
  );
}

export const postWebhook = safePost;

export async function createNotionPage(databaseId: string, token: string, content: string) {
  const notion = new Client({ auth: token });
  const database = await notion.databases.retrieve({ database_id: databaseId });
  const title = Object.entries(database.properties).find(([, p]) => p.type === "title");
  if (!title) throw new Error("Notion database has no title property");
  await notion.pages.create({
    parent: { type: "database_id", database_id: databaseId },
    properties: { [title[0]]: { title: [{ text: { content } }] } },
  });
}
