import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "./db";

export const SESSION_COOKIE_NAME = "wedding_session";
export const OAUTH_STATE_COOKIE_NAME = "wedding_oauth_state";

export type AuthProvider = "google" | "facebook" | "zalo" | "credentials";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: "admin" | "user";
  provider: AuthProvider;
  exp: number;
}

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    "wedding-plan-default-hmac-secret-change-in-prod"
  );
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function isFacebookOAuthConfigured(): boolean {
  return Boolean(process.env.FACEBOOK_CLIENT_ID?.trim() && process.env.FACEBOOK_CLIENT_SECRET?.trim());
}

export function isZaloOAuthConfigured(): boolean {
  return Boolean(process.env.ZALO_APP_ID?.trim() && process.env.ZALO_APP_SECRET?.trim());
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function signPayload(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getAuthSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyPayload<T>(token: string | undefined | null): T | null {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = crypto.createHmac("sha256", getAuthSecret()).update(data).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as T & { exp?: number };
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifyPayload<SessionUser>(raw);
}

export function setSessionCookie(
  res: NextResponse,
  user: Omit<SessionUser, "exp">,
  isHttps = false
): void {
  const full: SessionUser = {
    ...user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  res.cookies.set(SESSION_COOKIE_NAME, signPayload(full), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function getRequestOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const fwdHost = req.headers.get("x-forwarded-host");
  const fwdProto = req.headers.get("x-forwarded-proto") || "https";
  if (fwdHost) return `${fwdProto}://${fwdHost}`;
  return req.nextUrl.origin;
}

export function sanitizeNextPath(nextParam: string | null, fallback = "/"): string {
  if (!nextParam) return fallback;
  if (!nextParam.startsWith("/") || nextParam.startsWith("//")) return fallback;
  if (nextParam.startsWith("/admin")) return "/user/management/projects";
  return nextParam;
}

/** Check whether an email is permitted to access /admin. */
export function isAllowedAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  const envList = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (envList.length > 0) {
    return envList.includes(normalized);
  }

  try {
    const db = getDb();
    const row = db
      .prepare("SELECT role FROM users WHERE LOWER(email) = ? LIMIT 1")
      .get(normalized) as { role?: string } | undefined;
    if (row?.role === "admin") return true;
  } catch {
    // Ignore DB lookup issues and fall through.
  }

  return normalized === "admin@weddingplan.dpdns.org";
}

export function isAllowedAdminZaloId(zaloId: string | undefined): boolean {
  const id = (zaloId || "").trim();
  if (!id) return false;
  const list = (process.env.ADMIN_ZALO_IDS || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  return list.includes(id);
}

/** Finalize an OAuth login: check admin permission, upsert user in SQLite, set session cookie and redirect. */
export function completeOAuthLogin(opts: {
  origin: string;
  nextPath: string;
  provider: Exclude<AuthProvider, "credentials">;
  externalId: string;
  email: string;
  name: string;
  avatar?: string;
  zaloId?: string;
}): NextResponse {
  const cleanEmail = opts.email.trim().toLowerCase();
  const displayName = opts.name.trim() || cleanEmail.split("@")[0];
  const isAdmin =
    isAllowedAdminEmail(cleanEmail) || (opts.provider === "zalo" && isAllowedAdminZaloId(opts.zaloId));
  const role: "admin" | "user" = isAdmin ? "admin" : "user";

  if (opts.nextPath.startsWith("/admin") && role !== "admin") {
    const label = opts.provider === "zalo" && opts.zaloId ? `zalo:${opts.zaloId}` : cleanEmail;
    return NextResponse.redirect(
      `${opts.origin}/admin/login?error=unauthorized_admin&email=${encodeURIComponent(label)}`
    );
  }

  const db = getDb();
  const userId = `usr-${opts.provider.slice(0, 2)}-${crypto
    .createHash("sha256")
    .update(`${opts.provider}:${opts.externalId || cleanEmail}`)
    .digest("hex")
    .slice(0, 12)}`;

  db.prepare(
    `INSERT INTO users (id, name, email, phone, role, plan, created_at)
     VALUES (?, ?, ?, '', ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET name = excluded.name, role = excluded.role`
  ).run(userId, displayName, cleanEmail, role, role === "admin" ? "pro" : "trial", new Date().toISOString());

  const res = NextResponse.redirect(`${opts.origin}${opts.nextPath}`);
  res.cookies.set(OAUTH_STATE_COOKIE_NAME, "", { path: "/", maxAge: 0 });
  setSessionCookie(
    res,
    {
      id: userId,
      email: cleanEmail,
      name: displayName,
      avatar: opts.avatar,
      role,
      provider: opts.provider,
    },
    opts.origin.startsWith("https://")
  );
  return res;
}
