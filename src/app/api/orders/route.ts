import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";
import { getThemeConfig, listOrders } from "@/lib/queries";

export async function GET() {
  return NextResponse.json({ data: listOrders() });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;

  const customerName = String(body.customer_name || "").trim();
  const customerPhone = String(body.customer_phone || "").trim();
  if (!customerName || !customerPhone) {
    return NextResponse.json({ error: "Vui lòng nhập tên và số điện thoại" }, { status: 400 });
  }

  const db = getDb();
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const id = `ORD-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

  const planCode = String(body.plan_code || "thiep_pro").trim();
  const planRow = db
    .prepare("SELECT price, sale_price FROM pricing_plans WHERE code = ? AND active = 1 LIMIT 1")
    .get(planCode) as { price?: number; sale_price?: number } | undefined;

  const theme = getThemeConfig();
  let amount =
    planRow && (planRow.sale_price || planRow.price) !== undefined
      ? Number(planRow.sale_price || planRow.price || 0)
      : planCode === "slide_pro"
      ? 30000
      : planCode === "led_pro"
      ? 50000
      : theme.proPrice || 250000;

  let promoApplied = "";
  const promoCode = String(body.promo_code || "").trim().toUpperCase();
  if (promoCode) {
    const promo = db
      .prepare("SELECT * FROM promo_codes WHERE code = ? AND active = 1")
      .get(promoCode) as
      | { discount_amount: number; max_uses: number; used_count: number; kind: string; expires_at?: string }
      | undefined;
    const notExpired = !promo?.expires_at || promo.expires_at >= today;
    if (promo && promo.used_count < promo.max_uses && notExpired) {
      if (promo.kind === "activation") {
        amount = 0;
      } else {
        amount = Math.max(0, amount - Math.max(0, Number(promo.discount_amount || 0)));
      }
      promoApplied = promoCode;
      db.prepare("UPDATE promo_codes SET used_count = used_count + 1 WHERE code = ?").run(promoCode);
    } else {
      return NextResponse.json({ error: "Mã ưu đãi không hợp lệ, đã hết lượt hoặc hết hạn" }, { status: 400 });
    }
  }

  const hasConcierge = Boolean(body.concierge_addon);
  if (hasConcierge) {
    amount += Math.max(0, Number(theme.conciergePrice || 50000));
  }

  const isFreeActivated = amount === 0;
  const projectId = String(body.project_id || "").trim();

  db.prepare(`
    INSERT INTO orders (
      id, customer_name, customer_phone, customer_email, project_id, plan_code,
      amount, promo_code, concierge_addon, payment_status, fulfillment_status, note, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    customerName,
    customerPhone,
    String(body.customer_email || "").trim(),
    projectId,
    planCode,
    amount,
    promoApplied,
    hasConcierge ? 1 : 0,
    isFreeActivated ? "paid" : "pending",
    hasConcierge ? "new" : isFreeActivated ? "completed" : "new",
    String(body.note || "").trim(),
    now
  );

  if (isFreeActivated && projectId) {
    db.prepare("UPDATE projects SET plan = 'pro' WHERE id = ?").run(projectId);
  }

  return NextResponse.json({ ok: true, id, amount }, { status: 201 });
}
