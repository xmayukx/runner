import { saveSlack } from "@/lib/connections";
import { handleCallback } from "@/lib/oauth";
import axios from "axios";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  return handleCallback(req, "slack", async (userId, code, redirectUri) => {
    const { data } = await axios.post(
      "https://slack.com/api/oauth.v2.access",
      new URLSearchParams({
        code,
        client_id: process.env.SLACK_CLIENT_ID!,
        client_secret: process.env.SLACK_CLIENT_SECRET!,
        redirect_uri: redirectUri,
      }),
    );
    if (!data.ok) throw new Error(data.error);
    await saveSlack(userId, {
      appId: data.app_id,
      authedUserId: data.authed_user.id,
      // only present when user scopes were requested
      authedUserToken: data.authed_user.access_token ?? `${data.team.id}:${userId}`,
      slackAccessToken: data.access_token,
      botUserId: data.bot_user_id,
      teamId: data.team.id,
      teamName: data.team.name,
    });
  });
}
