import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { nonNegInt, readJsonBody } from "@/lib/api-utils";
import { listPromoCodes } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code")?.trim().toUpperCase();
  if (code) {
    ensureSeeded();
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    const row = db
      .prepare("SELECT * FROM promo_codes WHERE code = ? AND active = 1")
      .get(code) as
      | { code: string; kind: string; discount_amount: number; partner_name: string; max_uses: number; used_count: number; expires_at?: string }
      | undefined;
    const expired = row?.expires_at && row.expires_at < today;
    if (!row || row.used_count >= row.max_uses || expired) {
      return NextResponse.json(
        { valid: false, message: "Mã ưu đãi không hợp lệ, đã hết lượt hoặc đã hết hạn." },
        { status: 404 }
      );
    }
    return NextResponse.json({ valid: true, promo: row });
  }
  return NextResponse.json({ data: listPromoCodes() });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const db = getDb();
  const code = String(body.code || "").trim().toUpperCase();
  if (!code) return NextResponse.json({ error: "Thiếu mã code" }, { status: 400 });

  if (body.action === "toggle") {
    const info = db
      .prepare("UPDATE promo_codes SET active = CASE WHEN active = 1 THEN 0 ELSE 1 END WHERE code = ?")
      .run(code);
    if (!info.changes) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "delete") {
    const info = db.prepare("DELETE FROM promo_codes WHERE code = ?").run(code);
    if (!info.changes) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  db.prepare(
    "INSERT OR REPLACE INTO promo_codes (code, kind, discount_amount, partner_name, max_uses, used_count, active, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    code,
    body.kind === "activation" ? "activation" : "discount",
    nonNegInt(body.discount_amount, 50000),
    String(body.partner_name || "Admin Wedding").trim(),
    Math.max(1, nonNegInt(body.max_uses, 100)),
    nonNegInt(body.used_count, 0),
    1,
    String(body.expires_at || "2027-12-31").trim()
  );
  return NextResponse.json({ ok: true, code }, { status: 201 });
}
