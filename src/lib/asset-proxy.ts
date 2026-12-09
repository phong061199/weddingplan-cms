import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

const MIME_MAP: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".otf": "font/otf",
  ".ttf": "font/ttf",
  ".mp4": "video/mp4",
};

/**
 * Safely proxies & caches Miwedi static assets under public/<folder> while blocking path traversal.
 */
export async function serveCachedMiwediAsset(
  req: NextRequest,
  segs: string[],
  folder: "a" | "anh-the" | "fonts" | "presets" | "crop-shapes",
  defaultMime = "application/octet-stream"
): Promise<NextResponse> {
  if (!segs || segs.length === 0 || segs.some((s) => !s || s === "." || s === ".." || s.includes("\\"))) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const baseDir = path.resolve(process.cwd(), "public", folder);
  const localPath = path.resolve(baseDir, ...segs);
  if (!localPath.startsWith(baseDir + path.sep)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const rel = segs.join("/");
  const ext = path.extname(rel).toLowerCase();
  const mime = MIME_MAP[ext] || defaultMime;

  if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
    return new NextResponse(fs.readFileSync(localPath), {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  try {
    const qs = req.nextUrl.search || "";
    const upstreamUrl = `https://miwedi.vn/${folder}/${segs.map(encodeURIComponent).join("/")}${qs}`;
    const upstream = await fetch(upstreamUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!upstream.ok) {
      return new NextResponse("Not Found", { status: upstream.status });
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    fs.mkdirSync(path.dirname(localPath), { recursive: true });
    fs.writeFileSync(localPath, buf);
    const ct = upstream.headers.get("content-type") || mime;
    return new NextResponse(buf, {
      headers: {
        "Content-Type": ct,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Upstream error", { status: 502 });
  }
}
