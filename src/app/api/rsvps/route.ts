import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { nonNegInt, readJsonBody } from "@/lib/api-utils";
import { listRsvps } from "@/lib/queries";

const VALID_ATTENDANCE = new Set(["attending", "maybe", "declined"]);

export async function GET(req: NextRequest) {
  const projectId = req.nextUrl.searchParams.get("project_id") || undefined;
  return NextResponse.json({ data: listRsvps(projectId) });
}

export async function POST(req: NextRequest) {
  ensureSeeded();
  const parsed = await readJsonBody(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const guestName = String(body.guest_name || "").trim();
  const projectId = String(body.project_id || "").trim();
  if (!guestName || !projectId) {
    return NextResponse.json({ error: "Thiếu tên khách mời hoặc mã thiệp" }, { status: 400 });
  }
  const attendance = VALID_ATTENDANCE.has(String(body.attendance))
    ? String(body.attendance)
    : "attending";
  const guestCount =
    attendance === "declined" ? 0 : Math.min(20, Math.max(1, nonNegInt(body.guest_count, 1)));

  const db = getDb();
  const now = new Date().toISOString();
  const info = db
    .prepare(
      "INSERT INTO rsvps (project_id, guest_name, phone, side, attendance, guest_count, session_label, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .run(
      projectId,
      guestName,
      String(body.phone || "").trim(),
      String(body.side || "Nhà chung").trim(),
      attendance,
      guestCount,
      String(body.session_label || "Tiệc chính").trim(),
      String(body.note || "").trim(),
      now
    );

  return NextResponse.json({ ok: true, id: Number(info.lastInsertRowid) }, { status: 201 });
}
