import { NextRequest } from "next/server";
import { serveCachedMiwediAsset } from "@/lib/asset-proxy";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segs } = await context.params;
  return serveCachedMiwediAsset(req, segs, "crop-shapes", "image/png");
}
