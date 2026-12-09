import { NextRequest, NextResponse } from "next/server";

/**
 * Safely parses a JSON request body into a plain record; returns a 400 NextResponse on malformed JSON.
 */
export async function readJsonBody(
  req: NextRequest
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; response: NextResponse }> {
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Payload phải là JSON object" }, { status: 400 }),
      };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 }),
    };
  }
}

export function nonNegInt(val: unknown, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n));
}
