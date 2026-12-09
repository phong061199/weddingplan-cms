import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";
import { getProjectById, getTemplateBySlugOrId } from "@/lib/queries";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const proj = getProjectById(id);
  if (!proj) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ data: proj });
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
  const existing = getProjectById(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = getDb();

  if (body.action === "like") {
    db.prepare("UPDATE projects SET like_count = like_count + 1 WHERE id = ?").run(id);
    return NextResponse.json({ ok: true, like_count: existing.like_count + 1 });
  }
  if (body.action === "view") {
    db.prepare("UPDATE projects SET view_count = view_count + 1 WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  }

  let nextTemplateId = existing.template_id;
  let nextThumb = existing.thumbnail_url;
  let nextPreview = existing.preview_url;
  let nextFonts = existing.fonts_css;
  let nextCanvas = existing.canvas_html;

  if (body.template_id && String(body.template_id) !== existing.template_id) {
    const newTpl = getTemplateBySlugOrId(String(body.template_id));
    if (newTpl) {
      nextTemplateId = newTpl.id;
      nextThumb = newTpl.thumbnail_url;
      nextPreview = newTpl.preview_url;
      nextFonts = newTpl.fonts_css;
      nextCanvas = newTpl.canvas_html;
    }
  }

  if (typeof body.thumbnail_url === "string" && body.thumbnail_url.trim()) {
    nextThumb = body.thumbnail_url.trim();
  }
  if (typeof body.canvas_html === "string" && body.canvas_html.trim()) {
    nextCanvas = body.canvas_html;
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE projects SET
      template_id = ?, name = ?, groom_name = ?, bride_name = ?, wedding_date = ?, venue = ?,
      plan = ?, is_community = ?, thumbnail_url = ?, preview_url = ?, fonts_css = ?, canvas_html = ?,
      custom_data_json = ?, qr_accounts_json = ?, music_json = ?, status = ?, updated_at = ?
    WHERE id = ?
  `).run(
    nextTemplateId,
    String(body.name ?? existing.name),
    String(body.groom_name ?? existing.groom_name),
    String(body.bride_name ?? existing.bride_name),
    String(body.wedding_date ?? existing.wedding_date),
    String(body.venue ?? existing.venue),
    String(body.plan ?? existing.plan),
    body.is_community !== undefined ? (body.is_community ? 1 : 0) : existing.is_community ? 1 : 0,
    nextThumb,
    nextPreview,
    nextFonts,
    nextCanvas,
    body.custom_data ? JSON.stringify(body.custom_data) : JSON.stringify(existing.custom_data),
    body.qr_accounts ? JSON.stringify(body.qr_accounts) : JSON.stringify(existing.qr_accounts),
    body.music !== undefined ? JSON.stringify(body.music) : JSON.stringify(existing.music),
    String(body.status ?? existing.status),
    now,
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
  const info = db.prepare("DELETE FROM projects WHERE id = ?").run(id);
  if (!info.changes) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
