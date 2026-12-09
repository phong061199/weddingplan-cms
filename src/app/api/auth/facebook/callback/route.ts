import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE_NAME,
  completeOAuthLogin,
  getRequestOrigin,
  isFacebookOAuthConfigured,
  sanitizeNextPath,
  verifyPayload,
} from "@/lib/auth";

interface OAuthState {
  nonce: string;
  next: string;
  exp: number;
}

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const code = req.nextUrl.searchParams.get("code");
  const stateParam = req.nextUrl.searchParams.get("state");
  const oauthErr = req.nextUrl.searchParams.get("error");
  const stateCookie = req.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;

  const parsedState = verifyPayload<OAuthState>(stateParam);
  const nextPath = sanitizeNextPath(parsedState?.next || null, "/user/management/projects");
  const loginBase = nextPath.startsWith("/admin") ? "/admin/login" : "/login";

  if (oauthErr) {
    return NextResponse.redirect(`${origin}${loginBase}?error=facebook_cancelled`);
  }

  if (!code || !stateParam || !stateCookie || stateParam !== stateCookie || !parsedState) {
    return NextResponse.redirect(`${origin}${loginBase}?error=invalid_state`);
  }

  if (!isFacebookOAuthConfigured()) {
    return NextResponse.redirect(`${origin}${loginBase}?error=facebook_not_configured`);
  }

  try {
    const redirectUri = `${origin}/api/auth/facebook/callback`;
    const tokenParams = new URLSearchParams({
      client_id: process.env.FACEBOOK_CLIENT_ID!.trim(),
      client_secret: process.env.FACEBOOK_CLIENT_SECRET!.trim(),
      redirect_uri: redirectUri,
      code,
    });
    const tokenRes = await fetch(
      `https://graph.facebook.com/v19.0/oauth/access_token?${tokenParams.toString()}`
    );
    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}${loginBase}?error=token_exchange_failed`);
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${origin}${loginBase}?error=token_exchange_failed`);
    }

    const fbProof = crypto
      .createHmac("sha256", process.env.FACEBOOK_CLIENT_SECRET!.trim())
      .update(tokenData.access_token)
      .digest("hex");
    const userRes = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${encodeURIComponent(
        tokenData.access_token
      )}&appsecret_proof=${fbProof}`
    );
    if (!userRes.ok) {
      console.error("[Facebook userinfo failed]", userRes.status, await userRes.text().catch(() => ""));
      return NextResponse.redirect(`${origin}${loginBase}?error=userinfo_failed`);
    }

    const profile = (await userRes.json()) as {
      id?: string;
      name?: string;
      email?: string;
      picture?: { data?: { url?: string } };
    };

    if (!profile.id) {
      console.error("[Facebook profile missing id]", profile);
      return NextResponse.redirect(`${origin}${loginBase}?error=userinfo_failed`);
    }

    const email = (profile.email || `fb_${profile.id}@facebook.local`).trim().toLowerCase();
    return completeOAuthLogin({
      origin,
      nextPath,
      provider: "facebook",
      externalId: profile.id,
      email,
      name: profile.name || "Facebook User",
      avatar: profile.picture?.data?.url,
    });
  } catch (err) {
    console.error("[Facebook OAuth callback error]", err);
    return NextResponse.redirect(`${origin}${loginBase}?error=oauth_error`);
  }
}
