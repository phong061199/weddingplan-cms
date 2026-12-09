import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { nonNegInt, readJsonBody } from "@/lib/api-utils";
import { getServerSession } from "@/lib/auth";
import { getAdminStats, getAnnouncement, getHomeFaqs, getThemeConfig, listPricingPlans } from "@/lib/queries";

export async function GET() {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    theme: getThemeConfig(),
    announcement: getAnnouncement(),
    faqs: getHomeFaqs(),
    plans: listPricingPlans(true),
    stats: getAdminStats(),
  });
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Vui lòng đăng nhập quyền quản trị để lưu cấu hình." }, { status: 401 });
  }

  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const db = getDb();
  const now = new Date().toISOString();
  const upsert = db.prepare(
    "INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)"
  );

  if (body.theme && typeof body.theme === "object") {
    const t = body.theme as Record<string, unknown>;
    const current = getThemeConfig();
    const nextTheme = {
      ...current,
      ...t,
      trialDays: nonNegInt(t.trialDays, current.trialDays),
      storageDays: nonNegInt(t.storageDays, current.storageDays),
      proPrice: nonNegInt(t.proPrice, current.proPrice),
      conciergePrice: nonNegInt(t.conciergePrice, current.conciergePrice),
    };
    upsert.run("theme_config", JSON.stringify(nextTheme), now);
  }
  if (body.announcement && typeof body.announcement === "object") {
    upsert.run("announcement", JSON.stringify(body.announcement), now);
  }
  if (Array.isArray(body.faqs)) {
    upsert.run("home_faqs", JSON.stringify(body.faqs), now);
  }
  if (body.plan && typeof body.plan === "object") {
    const p = body.plan as Record<string, unknown>;
    const planId = Number(p.id);
    if (!Number.isInteger(planId) || planId <= 0) {
      return NextResponse.json({ error: "ID gói cước không hợp lệ" }, { status: 400 });
    }
    db.prepare(
      "UPDATE pricing_plans SET name = ?, badge = ?, description = ?, price = ?, sale_price = ?, duration = ?, active = ? WHERE id = ?"
    ).run(
      String(p.name || ""),
      String(p.badge || ""),
      String(p.description || ""),
      nonNegInt(p.price, 0),
      nonNegInt(p.sale_price, 0),
      String(p.duration || ""),
      p.active ? 1 : 0,
      planId
    );
  }

  return NextResponse.json({ ok: true });
}
