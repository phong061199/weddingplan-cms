import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";
import { listReviews } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const includeAll = req.nextUrl.searchParams.get("all") === "1";
  return NextResponse.json({ data: listReviews({ includeAll }) });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const name = String(body.name || "").trim();
  const content = String(body.content || "").trim();
  if (!name || !content) {
    return NextResponse.json({ error: "Vui lòng nhập tên và nội dung đánh giá" }, { status: 400 });
  }
  const rawRating = Number(body.rating);
  const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(1, Math.round(rawRating))) : 5;
  const db = getDb();
  const id = `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO reviews (id, name, picture, rating, content, is_featured, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    id,
    name,
    String(body.picture || ""),
    rating,
    content,
    body.is_featured ? 1 : 0,
    "published",
    now
  );
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
