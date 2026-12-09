import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";
import { getServerSession } from "@/lib/auth";
import { getTemplateBySlugOrId, listTemplates } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const product = sp.get("product") || undefined;
  const orientation = sp.get("orientation") || "";
  const color = sp.get("color") || "";
  const sort = (sp.get("sort") as "popular" | "views" | "likes" | "newest") || "popular";
  const q = (sp.get("q") || "").trim().toLowerCase();
  const includeAll = sp.get("all") === "1";
  const includeCanvas = sp.get("include_canvas") === "1";

  let items = listTemplates({ product, includeAll, includeCanvas, sort });
  if (orientation) {
    items = items.filter((t) => t.orientation === orientation);
  }
  if (color) {
    items = items.filter((t) => t.colors.includes(color));
  }
  if (q) {
    items = items.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q)
    );
  }
  return NextResponse.json({ data: items, total: items.length });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const name = String(body.name || "").trim();
  if (!name) {
    return NextResponse.json({ error: "Tên mẫu là bắt buộc" }, { status: 400 });
  }

  const product = (["thiep", "slide", "led"].includes(String(body.product))
    ? String(body.product)
    : "thiep") as "thiep" | "slide" | "led";

  const cloneFromId = String(body.clone_from_id || "").trim();
  const sourceTpl = cloneFromId ? getTemplateBySlugOrId(cloneFromId) : null;

  const defaultKind =
    product === "slide" ? "slide-16-9" : product === "led" ? "led-16-9" : "thiep-doc";
  const defaultCategory =
    product === "slide"
      ? "Slide dạm ngõ"
      : product === "led"
        ? "Màn LED sao rơi"
        : "Thiệp cưới Pastel";
  const defaultOrientation =
    product === "slide" || product === "led" ? "ngang" : "doc";

  const db = getDb();
  const id = String(body.id || `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`);
  const baseSlug =
    String(body.slug || "").trim() ||
    `${name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "mau-thiep"}-${id.slice(-4)}`;
  const existingSlug = db.prepare("SELECT 1 FROM templates WHERE slug = ?").get(baseSlug);
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;
  const now = new Date().toISOString();

  const thumbUrl =
    String(body.thumbnail_url || "").trim() ||
    sourceTpl?.thumbnail_url ||
    "/assets/templates/6a6b45736ff64ef8a34612fd/thumb.jpg";
  const previewUrl =
    String(body.preview_url || "").trim() ||
    thumbUrl ||
    sourceTpl?.preview_url ||
    "/assets/templates/6a6b45736ff64ef8a34612fd/preview.webp";

  const colors = Array.isArray(body.colors)
    ? body.colors
    : sourceTpl?.colors?.length
      ? sourceTpl.colors
      : ["hong", "trang", "kem"];

  const features = Array.isArray(body.features)
    ? body.features
    : sourceTpl?.features?.length
      ? sourceTpl.features
      : ["Lịch cưới", "Đếm ngược", "Bản đồ", "Sổ ký tên", "QR mừng cưới"];

  db.prepare(`
    INSERT INTO templates (
      id, slug, name, product, kind, orientation, colors_json, category, featured,
      thumbnail_url, preview_url, view_count, reuse_count, like_count,
      description, features_json, fonts_css, canvas_html, meta_json, music_json, nav_json, qr_accounts_json,
      status, sort_order, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    slug,
    name,
    product,
    String(body.kind || sourceTpl?.kind || defaultKind),
    String(body.orientation || sourceTpl?.orientation || defaultOrientation),
    JSON.stringify(colors),
    String(body.category || sourceTpl?.category || defaultCategory),
    body.featured !== undefined ? (body.featured ? 1 : 0) : 1,
    thumbUrl,
    previewUrl,
    0,
    0,
    0,
    String(body.description || "").trim(),
    JSON.stringify(features),
    String(body.fonts_css ?? sourceTpl?.fonts_css ?? ""),
    String(body.canvas_html ?? sourceTpl?.canvas_html ?? ""),
    JSON.stringify(body.meta ?? sourceTpl?.meta ?? {}),
    JSON.stringify(body.music ?? sourceTpl?.music ?? null),
    JSON.stringify(body.nav ?? sourceTpl?.nav ?? {}),
    JSON.stringify(body.qr_accounts ?? sourceTpl?.qr_accounts ?? []),
    String(body.status || "published"),
    Number(body.sort_order ?? 0) || 0,
    now
  );

  return NextResponse.json({ ok: true, id, slug }, { status: 201 });
}
