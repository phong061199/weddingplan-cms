import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { nonNegInt, readJsonBody } from "@/lib/api-utils";
import { listWishes } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get("project_id") || undefined;
  const includeAll = req.nextUrl.searchParams.get("all") === "1";
  return NextResponse.json({ data: listWishes(projectId, includeAll) });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const authorName = String(body.author_name || "").trim();
  const message = String(body.message || "").trim();
  if (!authorName || !message) {
    return NextResponse.json({ error: "Vui lòng nhập tên và lời chúc" }, { status: 400 });
  }
  const db = getDb();
  const now = new Date().toISOString();
  const projectId = String(body.project_id || "6a6b45736ff64ef8a34612fd").trim();
  const giftAmount = nonNegInt(body.gift_amount, 0);
  const info = db
    .prepare(
      "INSERT INTO wishes (project_id, author_name, message, signature_data, gift_amount, reply, is_approved, created_at) VALUES (?, ?, ?, ?, ?, '', 1, ?)"
    )
    .run(
      projectId,
      authorName,
      message,
      String(body.signature_data || ""),
      giftAmount,
      now
    );
  db.prepare("UPDATE projects SET comment_count = comment_count + 1 WHERE id = ?").run(projectId);
  return NextResponse.json({ ok: true, id: Number(info.lastInsertRowid) }, { status: 201 });
}
