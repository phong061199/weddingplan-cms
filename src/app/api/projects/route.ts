import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";
import { getServerSession } from "@/lib/auth";
import { getTemplateBySlugOrId, listProjects } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const communityOnly = sp.get("community") === "1";
  const includeAll = sp.get("all") === "1";
  const includeCanvas = sp.get("include_canvas") === "1";
  const mineOnly = sp.get("mine") === "1";
  const sort = (sp.get("sort") as "newest" | "views" | "likes" | "popular") || "newest";
  const q = (sp.get("q") || "").trim().toLowerCase();

  let ownerEmail: string | undefined;
  if (mineOnly) {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ data: [], total: 0 });
    }
    ownerEmail = session.email;
  }

  let items = listProjects({ communityOnly, includeAll, includeCanvas, ownerEmail, sort });
  if (q) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.groom_name.toLowerCase().includes(q) ||
        p.bride_name.toLowerCase().includes(q)
    );
  }
  return NextResponse.json({ data: items, total: items.length });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const session = await getServerSession();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const db = getDb();
  const now = new Date().toISOString();
  const id = String(body.id || `pr-${Math.random().toString(36).slice(2, 10)}`);
  const tpl = body.template_id ? getTemplateBySlugOrId(String(body.template_id)) : null;

  const groom = String(body.groom_name || "Minh Khang").trim() || "Minh Khang";
  const bride = String(body.bride_name || "Bảo Ngọc").trim() || "Bảo Ngọc";
  const name = String(body.name || "").trim() || `Thiệp cưới ${groom} & ${bride}`;

  if (tpl) {
    db.prepare("UPDATE templates SET reuse_count = reuse_count + 1 WHERE id = ?").run(tpl.id);
  }

  db.prepare(`
    INSERT INTO projects (
      id, template_id, name, groom_name, bride_name, wedding_date, venue,
      owner_name, owner_email, plan, is_community, thumbnail_url, preview_url,
      view_count, like_count, reuse_count, comment_count,
      fonts_css, canvas_html, custom_data_json, music_json, nav_json, qr_accounts_json,
      status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    tpl?.id || String(body.template_id || ""),
    name,
    groom,
    bride,
    String(body.wedding_date || "2026-12-27"),
    String(body.venue || "Trung tâm Tiệc cưới Pastel Garden, Hà Nội"),
    String(body.owner_name || session?.name || `${groom} & ${bride}`),
    String(session?.email || body.owner_email || ""),
    String(body.plan || "trial"),
    body.is_community ? 1 : 0,
    String(body.thumbnail_url || tpl?.thumbnail_url || "/assets/templates/6a6b45736ff64ef8a34612fd/thumb.jpg"),
    String(body.preview_url || tpl?.preview_url || "/assets/templates/6a6b45736ff64ef8a34612fd/preview.webp"),
    1,
    0,
    0,
    0,
    String(body.fonts_css ?? tpl?.fonts_css ?? ""),
    String(body.canvas_html ?? tpl?.canvas_html ?? ""),
    JSON.stringify(
      body.custom_data || {
        ceremonyTime: "11:00 - Chủ Nhật, 27/12/2026",
        story: "Trân trọng kính mời bạn đến chung vui cùng hai gia đình chúng tôi.",
        themeTone: "pastel",
        groomFather: "Ông Nguyễn Văn An",
        groomMother: "Bà Trần Thị Bình",
        brideFather: "Ông Lê Hoàng Minh",
        brideMother: "Bà Phạm Thu Hương",
      }
    ),
    JSON.stringify(tpl?.music || null),
    JSON.stringify(tpl?.nav || {}),
    JSON.stringify(
      body.qr_accounts ||
        tpl?.qr_accounts || [
          {
            id: "qr-groom",
            bank: "Vietcombank",
            name: groom.toUpperCase(),
            accountNumber: "9988668899",
            displayName: "Chú rể",
            qrCode: "/qr-presets/qr-mau.png",
          },
          {
            id: "qr-bride",
            bank: "Techcombank",
            name: bride.toUpperCase(),
            accountNumber: "190388886666",
            displayName: "Cô dâu",
            qrCode: "/qr-presets/qr-mau.png",
          },
        ]
    ),
    "active",
    now,
    now
  );

  return NextResponse.json({ ok: true, id }, { status: 201 });
}
