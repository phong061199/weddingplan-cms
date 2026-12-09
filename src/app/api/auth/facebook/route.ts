import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE_NAME,
  getRequestOrigin,
  isFacebookOAuthConfigured,
  sanitizeNextPath,
  signPayload,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const nextPath = sanitizeNextPath(req.nextUrl.searchParams.get("next"), "/user/management/projects");
  const origin = getRequestOrigin(req);

  if (!isFacebookOAuthConfigured()) {
    const loginBase = nextPath.startsWith("/admin") ? "/admin/login" : "/login";
    return NextResponse.redirect(`${origin}${loginBase}?error=facebook_not_configured`);
  }

  const statePayload = {
    nonce: crypto.randomBytes(16).toString("hex"),
    next: nextPath,
    exp: Date.now() + 10 * 60 * 1000,
  };
  const signedState = signPayload(statePayload);
  const redirectUri = `${origin}/api/auth/facebook/callback`;

  const params = new URLSearchParams({
    client_id: process.env.FACEBOOK_CLIENT_ID!.trim(),
    redirect_uri: redirectUri,
    state: signedState,
    scope: process.env.FACEBOOK_SCOPE?.trim() || "public_profile",
    response_type: "code",
  });

  const res = NextResponse.redirect(`https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`);
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, signedState, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: origin.startsWith("https://"),
    maxAge: 600,
  });
  return res;
}
