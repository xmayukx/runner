import { saveNotion } from "@/lib/connections";
import { handleCallback } from "@/lib/oauth";
import { Client } from "@notionhq/client";
import axios from "axios";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  return handleCallback(req, "notion", async (userId, code, redirectUri) => {
    const basic = Buffer.from(
      `${process.env.NOTION_CLIENT_ID}:${process.env.NOTION_API_SECRET}`,
    ).toString("base64");
    const { data } = await axios.post(
      "https://api.notion.com/v1/oauth/token",
      { grant_type: "authorization_code", code, redirect_uri: redirectUri },
      { headers: { Authorization: `Basic ${basic}`, "Notion-Version": "2022-06-28" } },
    );
    const found = await new Client({ auth: data.access_token }).search({
      filter: { value: "database", property: "object" },
      sort: { direction: "ascending", timestamp: "last_edited_time" },
    });
    if (!found.results.length) throw new Error("No database was shared with Runner");
    await saveNotion(userId, {
      accessToken: data.access_token,
      workspaceId: data.workspace_id,
      workspaceName: data.workspace_name ?? "",
      workspaceIcon: data.workspace_icon ?? "",
      databaseId: found.results[0].id,
    });
  });
}
