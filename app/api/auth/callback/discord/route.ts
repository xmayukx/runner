import { saveDiscord } from "@/lib/connections";
import { handleCallback } from "@/lib/oauth";
import axios from "axios";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  return handleCallback(req, "discord", async (userId, code, redirectUri) => {
    const { data } = await axios.post(
      "https://discord.com/api/oauth2/token",
      new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID!,
        client_secret: process.env.DISCORD_CLIENT_SECRET!,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
        code,
      }),
    );
    const guilds = await axios.get("https://discord.com/api/users/@me/guilds", {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    const { webhook } = data;
    await saveDiscord(userId, {
      webhookId: webhook.id,
      url: webhook.url,
      name: webhook.name,
      channelId: webhook.channel_id,
      guildId: webhook.guild_id,
      guildName: guilds.data.find((g: { id: string }) => g.id === webhook.guild_id)?.name ?? "",
    });
  });
}
