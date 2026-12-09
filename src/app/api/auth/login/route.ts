import { NextRequest, NextResponse } from "next/server";
import { getRequestOrigin, isAllowedAdminEmail, setSessionCookie } from "@/lib/auth";
import { readJsonBody } from "@/lib/api-utils";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const isHttps = getRequestOrigin(req).startsWith("https://");
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const { email, password, scope } = parsed.data as {
    email?: string;
    password?: string;
    scope?: "admin" | "user";
  };

  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPass = String(password || "");
  if (!cleanEmail || cleanPass.length < 4) {
    return NextResponse.json({ error: "Vui lòng nhập đầy đủ email và mật khẩu." }, { status: 400 });
  }

  if (scope === "admin") {
    const expectedAdminPass = process.env.ADMIN_PASSWORD || "wedding123456";
    if (!isAllowedAdminEmail(cleanEmail) || cleanPass !== expectedAdminPass) {
      return NextResponse.json(
        { error: "Email không có quyền quản trị hoặc mật khẩu không đúng." },
        { status: 401 }
      );
    }
    const res = NextResponse.json({
      ok: true,
      user: { email: cleanEmail, name: "Quản trị viên Wedding", role: "admin" },
    });
    setSessionCookie(
      res,
      {
        id: "usr-admin",
        email: cleanEmail,
        name: "Quản trị viên Wedding",
        role: "admin",
        provider: "credentials",
      },
      isHttps
    );
    return res;
  }

  let displayName = cleanEmail.includes("@") ? cleanEmail.split("@")[0] : cleanEmail;
  let userId = `usr-${cleanEmail}`;
  try {
    const db = getDb();
    const row = db
      .prepare("SELECT id, name FROM users WHERE LOWER(email) = ? LIMIT 1")
      .get(cleanEmail) as { id?: string; name?: string } | undefined;
    if (row?.id) userId = row.id;
    if (row?.name) displayName = row.name;
  } catch {
    // Fall back to derived name if DB lookup fails.
  }

  const res = NextResponse.json({
    ok: true,
    user: { email: cleanEmail, name: displayName, role: "user" },
  });
  setSessionCookie(
    res,
    {
      id: userId,
      email: cleanEmail,
      name: displayName,
      role: "user",
      provider: "credentials",
    },
    isHttps
  );
  return res;
}
