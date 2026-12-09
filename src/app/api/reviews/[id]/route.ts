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
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const db = getDb();
  const existing = db.prepare("SELECT * FROM reviews WHERE id = ?").get(id) as
    | { is_featured: number; status: string; content: string; rating: number }
    | undefined;
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const nextRating =
    body.rating !== undefined && Number.isFinite(Number(body.rating))
      ? Math.min(5, Math.max(1, Math.round(Number(body.rating))))
      : existing.rating;

  db.prepare("UPDATE reviews SET is_featured = ?, status = ?, content = ?, rating = ? WHERE id = ?").run(
    body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : existing.is_featured,
    body.status === "hidden" || body.status === "published" ? body.status : existing.status,
    body.content !== undefined ? String(body.content) : existing.content,
    nextRating,
    id
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  const { id } = await context.params;
  const db = getDb();
  const info = db.prepare("DELETE FROM reviews WHERE id = ?").run(id);
  if (!info.changes) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
