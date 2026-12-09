import { NextResponse } from "next/server";
import { getAdminStats, getThemeConfig } from "@/lib/queries";

export async function GET() {
  const stats = getAdminStats();
  const theme = getThemeConfig();
  return NextResponse.json({ ok: true, stats, siteName: theme.siteName });
}
