import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";
import { getServerSession } from "@/lib/auth";
import { getTemplateBySlugOrId } from "@/lib/queries";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const tpl = getTemplateBySlugOrId(id);
  if (!tpl) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ data: tpl });
}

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
  const existing = getTemplateBySlugOrId(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.action === "like") {
    db.prepare("UPDATE templates SET like_count = like_count + 1 WHERE id = ?").run(existing.id);
    return NextResponse.json({ ok: true, like_count: existing.like_count + 1 });
  }
  if (body.action === "view") {
    db.prepare("UPDATE templates SET view_count = view_count + 1 WHERE id = ?").run(existing.id);
    return NextResponse.json({ ok: true });
  }

  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE templates SET
      name = ?, product = ?, kind = ?, orientation = ?, colors_json = ?, category = ?,
      featured = ?, thumbnail_url = ?, preview_url = ?, description = ?,
      canvas_html = ?, fonts_css = ?, status = ?, sort_order = ?, updated_at = ?
    WHERE id = ?
  `).run(
    String(body.name ?? existing.name),
    String(body.product ?? existing.product),
    String(body.kind ?? existing.kind),
    String(body.orientation ?? existing.orientation),
    Array.isArray(body.colors) ? JSON.stringify(body.colors) : JSON.stringify(existing.colors),
    String(body.category ?? existing.category),
    body.featured !== undefined ? (body.featured ? 1 : 0) : existing.featured ? 1 : 0,
    String(body.thumbnail_url ?? existing.thumbnail_url),
    String(body.preview_url ?? existing.preview_url),
    String(body.description ?? existing.description),
    body.canvas_html !== undefined ? String(body.canvas_html) : existing.canvas_html,
    body.fonts_css !== undefined ? String(body.fonts_css) : existing.fonts_css,
    String(body.status ?? existing.status),
    body.sort_order !== undefined ? Number(body.sort_order) || 0 : existing.sort_order,
    now,
    existing.id
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensureSeeded();
  const { id } = await context.params;
  const db = getDb();
  const info = db.prepare("DELETE FROM templates WHERE id = ? OR slug = ?").run(id, id);
  if (!info.changes) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
