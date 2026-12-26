import { callbackUrl, Provider, PROVIDERS, stateCookie } from "@/lib/oauth";
import { auth } from "@clerk/nextjs/server";
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const provider = (await params).provider as Provider;
  const { userId } = await auth();
  const authorize = Object.hasOwn(PROVIDERS, provider) && PROVIDERS[provider]();
  if (!userId || !authorize) {
    return NextResponse.redirect(new URL("/connections?error=setup", req.nextUrl.origin));
  }

  const state = randomUUID();
  const url = new URL(authorize);
  url.searchParams.set("state", state);
  url.searchParams.set("redirect_uri", callbackUrl(req, provider));

  const response = NextResponse.redirect(url);
  response.cookies.set(stateCookie(provider), state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/api/auth/callback",
  });
  return response;
}
