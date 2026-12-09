import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE_NAME,
  completeOAuthLogin,
  getRequestOrigin,
  isZaloOAuthConfigured,
  sanitizeNextPath,
  verifyPayload,
} from "@/lib/auth";

interface ZaloOAuthState {
  nonce: string;
  next: string;
  verifier: string;
  exp: number;
}

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const code = req.nextUrl.searchParams.get("code");
  const stateParam = req.nextUrl.searchParams.get("state");
  const oauthErr = req.nextUrl.searchParams.get("error");
  const stateCookie = req.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;

  const parsedState = verifyPayload<ZaloOAuthState>(stateParam);
  const nextPath = sanitizeNextPath(parsedState?.next || null, "/user/management/projects");
  const loginBase = nextPath.startsWith("/admin") ? "/admin/login" : "/login";

  if (oauthErr) {
    return NextResponse.redirect(`${origin}${loginBase}?error=zalo_cancelled`);
  }

  if (!code || !stateParam || !stateCookie || stateParam !== stateCookie || !parsedState?.verifier) {
    return NextResponse.redirect(`${origin}${loginBase}?error=invalid_state`);
  }

  if (!isZaloOAuthConfigured()) {
    return NextResponse.redirect(`${origin}${loginBase}?error=zalo_not_configured`);
  }

  try {
    const tokenRes = await fetch("https://oauth.zaloapp.com/v4/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        secret_key: process.env.ZALO_APP_SECRET!.trim(),
      },
      body: new URLSearchParams({
        code,
        app_id: process.env.ZALO_APP_ID!.trim(),
        grant_type: "authorization_code",
        code_verifier: parsedState.verifier,
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}${loginBase}?error=token_exchange_failed`);
    }

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      error?: number | string;
      error_name?: string;
      error_description?: string;
    };
    if (!tokenData.access_token) {
      console.error("[Zalo token missing]", tokenRes.status, tokenData);
      return NextResponse.redirect(`${origin}${loginBase}?error=token_exchange_failed`);
    }

    const appSecret = process.env.ZALO_APP_SECRET!.trim();
    const appsecretProof = crypto
      .createHmac("sha256", appSecret)
      .update(tokenData.access_token)
      .digest("hex");

    let userRes = await fetch("https://graph.zaloapp.com/v2.0/me?fields=id,name,picture", {
      headers: {
        access_token: tokenData.access_token,
        appsecret_proof: appsecretProof,
      },
    });
    let profile = (await userRes.json().catch(() => ({}))) as {
      id?: string;
      name?: string;
      error?: number | string;
      message?: string;
      picture?: { data?: { url?: string } };
    };

    if (!userRes.ok || !profile.id) {
      console.error("[Zalo userinfo attempt 1 failed]", userRes.status, profile);
      userRes = await fetch("https://graph.zaloapp.com/v2.0/me?fields=id,name", {
        headers: {
          access_token: tokenData.access_token,
          appsecret_proof: appsecretProof,
        },
      });
      profile = (await userRes.json().catch(() => ({}))) as typeof profile;
    }

    if (!userRes.ok || !profile.id) {
      console.error("[Zalo userinfo attempt 2 failed]", userRes.status, profile);
      return NextResponse.redirect(`${origin}${loginBase}?error=userinfo_failed`);
    }

    return completeOAuthLogin({
      origin,
      nextPath,
      provider: "zalo",
      externalId: profile.id,
      zaloId: profile.id,
      email: `zalo_${profile.id}@zalo.local`,
      name: profile.name || "Zalo User",
      avatar: profile.picture?.data?.url,
    });
  } catch (err) {
    console.error("[Zalo OAuth callback error]", err);
    return NextResponse.redirect(`${origin}${loginBase}?error=oauth_error`);
  }
}
