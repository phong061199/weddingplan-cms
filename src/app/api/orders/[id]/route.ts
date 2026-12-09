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
  const existing = db.prepare("SELECT * FROM orders WHERE id = ?").get(id) as
    | { payment_status: string; fulfillment_status: string; note: string; project_id: string }
    | undefined;
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const nextPay = String(body.payment_status ?? existing.payment_status);
  const nextFulfill = String(body.fulfillment_status ?? existing.fulfillment_status);
  db.prepare(
    "UPDATE orders SET payment_status = ?, fulfillment_status = ?, note = ? WHERE id = ?"
  ).run(nextPay, nextFulfill, String(body.note ?? existing.note), id);

  if (nextPay === "paid" && existing.project_id) {
    db.prepare("UPDATE projects SET plan = 'pro' WHERE id = ?").run(existing.project_id);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  ensureSeeded();
  const { id } = await context.params;
  const db = getDb();
  const res = db.prepare("DELETE FROM orders WHERE id = ?").run(id);
  if (!res.changes) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
