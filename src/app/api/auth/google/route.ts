import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE_NAME,
  getRequestOrigin,
  isGoogleOAuthConfigured,
  sanitizeNextPath,
  signPayload,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const nextPath = sanitizeNextPath(req.nextUrl.searchParams.get("next"), "/user/management/projects");
  const origin = getRequestOrigin(req);

  if (!isGoogleOAuthConfigured()) {
    const loginBase = nextPath.startsWith("/admin") ? "/admin/login" : "/login";
    return NextResponse.redirect(`${origin}${loginBase}?error=google_not_configured`);
  }

  const statePayload = {
    nonce: crypto.randomBytes(16).toString("hex"),
    next: nextPath,
    exp: Date.now() + 10 * 60 * 1000,
  };
  const signedState = signPayload(statePayload);
  const redirectUri = `${origin}/api/auth/google/callback`;

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state: signedState,
  });

  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, signedState, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: origin.startsWith("https://"),
    maxAge: 600,
  });
  return res;
}
