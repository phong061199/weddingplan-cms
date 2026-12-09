import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE_NAME,
  getRequestOrigin,
  isAllowedAdminEmail,
  isGoogleOAuthConfigured,
  sanitizeNextPath,
  setSessionCookie,
  verifyPayload,
} from "@/lib/auth";
import { getDb } from "@/lib/db";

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
    return NextResponse.redirect(`${origin}${loginBase}?error=google_cancelled`);
  }

  if (!code || !stateParam || !stateCookie || stateParam !== stateCookie || !parsedState) {
    return NextResponse.redirect(`${origin}${loginBase}?error=invalid_state`);
  }

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${origin}${loginBase}?error=google_not_configured`);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}${loginBase}?error=token_exchange_failed`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${origin}${loginBase}?error=token_exchange_failed`);
    }

    const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(`${origin}${loginBase}?error=userinfo_failed`);
    }

    const profile = (await userRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
      email_verified?: boolean;
    };

    const email = (profile.email || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.redirect(`${origin}${loginBase}?error=missing_email`);
    }

    const role: "admin" | "user" = isAllowedAdminEmail(email) ? "admin" : "user";
    const displayName = (profile.name || email.split("@")[0]).trim();

    if (nextPath.startsWith("/admin") && role !== "admin") {
      return NextResponse.redirect(
        `${origin}/admin/login?error=unauthorized_admin&email=${encodeURIComponent(email)}`
      );
    }

    const db = getDb();
    const userId = `usr-g-${crypto.createHash("sha256").update(email).digest("hex").slice(0, 12)}`;
    db.prepare(
      `INSERT INTO users (id, name, email, phone, role, plan, created_at)
       VALUES (?, ?, ?, '', ?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET name = excluded.name, role = excluded.role`
    ).run(userId, displayName, email, role, role === "admin" ? "pro" : "trial", new Date().toISOString());

    const res = NextResponse.redirect(`${origin}${nextPath}`);
    res.cookies.set(OAUTH_STATE_COOKIE_NAME, "", { path: "/", maxAge: 0 });
    setSessionCookie(
      res,
      {
        id: userId,
        email,
        name: displayName,
        avatar: profile.picture,
        role,
        provider: "google",
      },
      origin.startsWith("https://")
    );
    return res;
  } catch (err) {
    console.error("[Google OAuth callback error]", err);
    return NextResponse.redirect(`${origin}${loginBase}?error=oauth_error`);
  }
}
