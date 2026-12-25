import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export const PROVIDERS = {
  discord: () => process.env.NEXT_PUBLIC_DISCORD_REDIRECT,
  notion: () => process.env.NEXT_PUBLIC_NOTION_AUTH_URL,
  slack: () => process.env.NEXT_PUBLIC_SLACK_REDIRECT,
};
export type Provider = keyof typeof PROVIDERS;

export const stateCookie = (provider: Provider) => `oauth_state_${provider}`;
export const callbackUrl = (req: NextRequest, provider: Provider) =>
  `${req.nextUrl.origin}/api/auth/callback/${provider}`;

/** Shared callback flow: signed in, state matches, save, then a clean redirect. */
export async function handleCallback(
  req: NextRequest,
  provider: Provider,
  save: (userId: string, code: string, redirectUri: string) => Promise<void>,
) {
  const { userId } = await auth();
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const back = new URL("/connections", req.nextUrl.origin);

  if (!userId || !code || !state || state !== req.cookies.get(stateCookie(provider))?.value) {
    back.searchParams.set("error", provider);
  } else {
    try {
      await save(userId, code, callbackUrl(req, provider));
    } catch (error) {
      console.error(`${provider} connection failed`, error instanceof Error ? error.message : error);
      back.searchParams.set("error", provider);
    }
  }
  const response = NextResponse.redirect(back);
  response.cookies.delete(stateCookie(provider));
  return response;
}
