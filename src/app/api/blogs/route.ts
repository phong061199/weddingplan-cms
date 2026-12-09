import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";
import { listBlogs } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") || "all";
  const includeAll = req.nextUrl.searchParams.get("all") === "1";
  const includeContent = req.nextUrl.searchParams.get("include_content") === "1";
  return NextResponse.json({ data: listBlogs({ category, includeAll, includeContent }) });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const title = String(body.title || "").trim();
  if (!title) {
    return NextResponse.json({ error: "Tiêu đề bài viết là bắt buộc" }, { status: 400 });
  }
  const db = getDb();
  const baseSlug =
    String(body.slug || "").trim() ||
    `${title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "bai-viet"}-${Date.now().toString(36).slice(-4)}`;
  const exists = db.prepare("SELECT 1 FROM blogs WHERE slug = ?").get(baseSlug);
  const slug = exists ? `${baseSlug}-${Math.random().toString(36).slice(2, 5)}` : baseSlug;
  const category = body.category === "huong-dan" ? "huong-dan" : "bai-viet";
  const excerpt = String(body.excerpt || "").trim();
  const now = new Date().toISOString();

  db.prepare(
    "INSERT INTO blogs (slug, category, title, excerpt, cover_image, content_html, status, views, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    slug,
    category,
    title,
    excerpt,
    String(body.cover_image || "/assets/templates/6a6b45736ff64ef8a34612fd/thumb.jpg"),
    String(body.content_html || `<p>${excerpt || title}</p>`),
    body.status === "hidden" ? "hidden" : "published",
    0,
    now
  );
  return NextResponse.json({ ok: true, slug }, { status: 201 });
}
