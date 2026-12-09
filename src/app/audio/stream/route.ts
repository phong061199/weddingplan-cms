import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

/**
 * Proxies and caches Wedding background music audio streams locally under public/audio-cache/.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const videoId = sp.get("v") || "";
  if (!/^[a-zA-Z0-9_-]{4,32}$/.test(videoId)) {
    return new NextResponse("Invalid audio id", { status: 400 });
  }

  const cacheDir = path.resolve(process.cwd(), "public", "audio-cache");
  const audioPath = path.join(cacheDir, `${videoId}.audio`);
  const metaPath = path.join(cacheDir, `${videoId}.ct`);

  let buf: Buffer | null = null;
  let contentType = "audio/aac";

  if (fs.existsSync(audioPath) && fs.statSync(audioPath).isFile()) {
    buf = fs.readFileSync(audioPath);
    if (fs.existsSync(metaPath)) {
      contentType = fs.readFileSync(metaPath, "utf8").trim() || contentType;
    }
  } else {
    try {
      const upstreamUrl = `https://miwedi.vn/audio/stream?${sp.toString()}`;
      const upstream = await fetch(upstreamUrl, {
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      if (!upstream.ok) {
        return new NextResponse("Audio not found", { status: upstream.status });
      }
      buf = Buffer.from(await upstream.arrayBuffer());
      contentType = upstream.headers.get("content-type") || "audio/aac";
      fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(audioPath, buf);
      fs.writeFileSync(metaPath, contentType);
    } catch {
      return new NextResponse("Audio upstream error", { status: 502 });
    }
  }

  const total = buf.length;
  const rangeHeader = req.headers.get("range");
  if (rangeHeader) {
    const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
      if (start >= 0 && start <= end && end < total) {
        const chunk = buf.subarray(start, end + 1);
        return new NextResponse(new Uint8Array(chunk), {
          status: 206,
          headers: {
            "Content-Type": contentType,
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Accept-Ranges": "bytes",
            "Content-Length": String(chunk.length),
            "Cache-Control": "public, max-age=86400",
          },
        });
      }
    }
  }

  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(total),
      "Cache-Control": "public, max-age=86400",
    },
  });
}
