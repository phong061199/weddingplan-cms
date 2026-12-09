import React from "react";
import Link from "next/link";
import { MonitorPlay } from "lucide-react";
import { listReviews, listTemplates } from "@/lib/queries";
import { CatalogBrowser } from "@/components/CatalogBrowser";

export const dynamic = "force-dynamic";

export default function ManLedDamCuoiPage() {
  const leds = listTemplates({ product: "led" });
  const reviews = listReviews();
  const avg = reviews.length
    ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
    : 4.9;

  return (
    <div>
      <section className="bg-white border-b border-[#E5E7EB] py-12 md:py-16">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#5C1429]">
              <MonitorPlay className="w-3.5 h-3.5 text-[#5C1429]" />
              Màn LED sân khấu 16:9 · 21:9 · 9:16
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl font-bold leading-tight text-[#1F1A1C]">
              Màn LED đám cưới chuyển động tự sửa online
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Nền chuyển động sao rơi, sao băng, ngân hà, lụa bay chạy mượt dưới tên cô dâu chú rể. Chọn đúng tỉ lệ màn hình nhà hàng và mở link trình chiếu ngay trên máy tính.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/pricing"
                className="rounded-full bg-[#5C1429] hover:bg-[#7A1C34] transition-colors px-6 py-2.5 text-sm font-semibold text-white"
              >
                Chỉ 30.000đ khi mua kèm thiệp
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-video rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-lg shadow-black/10">
              <video
                src="/videos/led-sao-bang.mp4"
                poster="/videos/led-sao-bang.webp"
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <CatalogBrowser
        templates={leds}
        product="led"
        reviewStats={{ total: reviews.length, avg }}
      />

      {/* Info & FAQ */}
      <section className="container mx-auto max-w-5xl px-4 py-12 space-y-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { t: "1. Chọn mẫu nền", d: "Sao rơi, sao băng, ngân hà, trời sao hoặc lụa bay." },
            { t: "2. Điền thông tin", d: "Tên cặp đôi, ngày âm/dương và địa điểm đổi trên mọi trang." },
            { t: "3. Chọn tỉ lệ màn", d: "Hỗ trợ 16:9, 21:9 sân khấu rộng và 9:16 standee dọc." },
            { t: "4. Chiếu qua HDMI", d: "Mở link toàn màn hình trên laptop nối màn LED nhà hàng." },
          ].map((s) => (
            <div key={s.t} className="rounded-2xl bg-white border border-[var(--pastel-border)] p-5">
              <p className="font-bold text-sm text-[var(--pastel-ink)]">{s.t}</p>
              <p className="text-xs text-[var(--pastel-muted)] mt-1.5 leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
