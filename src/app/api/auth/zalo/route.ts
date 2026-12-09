import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE_NAME,
  createPkcePair,
  getRequestOrigin,
  isZaloOAuthConfigured,
  sanitizeNextPath,
  signPayload,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const nextPath = sanitizeNextPath(req.nextUrl.searchParams.get("next"), "/user/management/projects");
  const origin = getRequestOrigin(req);

  if (!isZaloOAuthConfigured()) {
    const loginBase = nextPath.startsWith("/admin") ? "/admin/login" : "/login";
    return NextResponse.redirect(`${origin}${loginBase}?error=zalo_not_configured`);
  }

  const { verifier, challenge } = createPkcePair();
  const statePayload = {
    nonce: crypto.randomBytes(16).toString("hex"),
    next: nextPath,
    verifier,
    exp: Date.now() + 10 * 60 * 1000,
  };
  const signedState = signPayload(statePayload);
  const redirectUri = `${origin}/api/auth/zalo/callback`;

  const params = new URLSearchParams({
    app_id: process.env.ZALO_APP_ID!.trim(),
    redirect_uri: redirectUri,
    code_challenge: challenge,
    state: signedState,
  });

  const res = NextResponse.redirect(`https://oauth.zaloapp.com/v4/permission?${params.toString()}`);
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, signedState, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: origin.startsWith("https://"),
    maxAge: 600,
  });
  return res;
}
