import React from "react";
import Link from "next/link";
import { Tv, Sparkles } from "lucide-react";
import { listReviews, listTemplates } from "@/lib/queries";
import { CatalogBrowser } from "@/components/CatalogBrowser";

export const dynamic = "force-dynamic";

export default function SlideCuoiPage() {
  const slides = listTemplates({ product: "slide" });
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
              <Tv className="w-3.5 h-3.5 text-[#5C1429]" />
              Slide trình chiếu 16:9
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl font-bold leading-tight text-[#1F1A1C]">
              Slide cưới &amp; Slide dạm ngõ trình chiếu TV
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              {slides.length} mẫu slide khổ 16:9 chiếu lên tivi và màn hình tiệc dạm ngõ, gia tiên. Điền tên cô dâu chú rể, ngày giờ, địa điểm một lần là cập nhật tự động toàn bộ slide — hỗ trợ tải video MP4 2K.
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
                src="/videos/slide-dam-ngo.mp4"
                poster="/videos/slide-dam-ngo.webp"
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
        templates={slides}
        product="slide"
        reviewStats={{ total: reviews.length, avg }}
      />
    </div>
  );
}
