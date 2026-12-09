import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";
import { getBlogBySlug } from "@/lib/queries";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const blog = getBlogBySlug(slug);
  if (!blog) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ data: blog });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  ensureSeeded();
  const { slug } = await context.params;
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const existing = getBlogBySlug(slug);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = getDb();
  db.prepare(
    "UPDATE blogs SET category = ?, title = ?, excerpt = ?, cover_image = ?, content_html = ?, status = ? WHERE slug = ?"
  ).run(
    body.category === "huong-dan" || body.category === "bai-viet" ? body.category : existing.category,
    String(body.title ?? existing.title),
    String(body.excerpt ?? existing.excerpt),
    String(body.cover_image ?? existing.cover_image),
    String(body.content_html ?? existing.content_html),
    body.status === "hidden" || body.status === "published" ? body.status : existing.status,
    slug
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  ensureSeeded();
  const { slug } = await context.params;
  const db = getDb();
  const info = db.prepare("DELETE FROM blogs WHERE slug = ?").run(slug);
  if (!info.changes) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
