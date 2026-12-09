import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const db = getDb();
  const row = db.prepare("SELECT * FROM wishes WHERE id = ?").get(numId) as
    | { reply: string; is_approved: number }
    | undefined;
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  db.prepare("UPDATE wishes SET reply = ?, is_approved = ? WHERE id = ?").run(
    body.reply !== undefined ? String(body.reply).trim() : row.reply,
    body.is_approved !== undefined ? (body.is_approved ? 1 : 0) : row.is_approved,
    numId
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const db = getDb();
  const existing = db.prepare("SELECT project_id FROM wishes WHERE id = ?").get(numId) as
    | { project_id: string }
    | undefined;
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  db.prepare("DELETE FROM wishes WHERE id = ?").run(numId);
  db.prepare("UPDATE projects SET comment_count = MAX(0, comment_count - 1) WHERE id = ?").run(
    existing.project_id
  );
  return NextResponse.json({ ok: true });
}
