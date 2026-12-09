import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getServerSession,
  isFacebookOAuthConfigured,
  isGoogleOAuthConfigured,
  isZaloOAuthConfigured,
} from "@/lib/auth";

export async function GET() {
  const user = await getServerSession();
  return NextResponse.json({
    user,
    googleConfigured: isGoogleOAuthConfigured(),
    facebookConfigured: isFacebookOAuthConfigured(),
    zaloConfigured: isZaloOAuthConfigured(),
  });
}

export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
