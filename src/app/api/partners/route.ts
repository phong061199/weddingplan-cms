import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { readJsonBody } from "@/lib/api-utils";
import { listPartnerLeads } from "@/lib/queries";

export async function GET() {
  return NextResponse.json({ data: listPartnerLeads() });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const studioName = String(body.studio_name || "").trim();
  const phone = String(body.phone || "").trim();
  if (!studioName || !phone) {
    return NextResponse.json({ error: "Vui lòng nhập tên đơn vị và số điện thoại" }, { status: 400 });
  }
  const db = getDb();
  const now = new Date().toISOString();
  const slug = studioName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 18);
  const info = db
    .prepare(
      "INSERT INTO partner_leads (studio_name, phone, email, business_type, subdomain, status, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .run(
      studioName,
      phone,
      String(body.email || "").trim(),
      String(body.business_type || "Studio ảnh cưới"),
      `${slug || "studio"}.weddingplan.dpdns.org`,
      "pending",
      String(body.note || "").trim(),
      now
    );
  return NextResponse.json({ ok: true, id: Number(info.lastInsertRowid) }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const leadId = Number(body.id);
  if (!Number.isInteger(leadId) || leadId <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const db = getDb();
  const res = db
    .prepare("UPDATE partner_leads SET status = ?, note = COALESCE(?, note) WHERE id = ?")
    .run(
      String(body.status || "contacted"),
      body.note !== undefined ? String(body.note) : null,
      leadId
    );
  if (!res.changes) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
