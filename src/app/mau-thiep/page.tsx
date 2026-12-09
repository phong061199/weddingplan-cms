import React from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { listProjects, listReviews, listTemplates } from "@/lib/queries";
import { CatalogBrowser } from "@/components/CatalogBrowser";

export const dynamic = "force-dynamic";

export default function MauThiepPage() {
  const templates = listTemplates({ product: "thiep" });
  const community = listProjects({ communityOnly: true });
  const reviews = listReviews();
  const avg = reviews.length
    ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
    : 4.9;

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-white border-b border-[#E5E7EB] py-12 md:py-16">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-block text-xs font-semibold uppercase tracking-[0.2em] text-[#5C1429]">
              BỘ SƯU TẬP 2026
            </span>
            <h1 className="font-heading text-3xl sm:text-5xl font-bold leading-tight text-[#1F1A1C]">
              Kho mẫu thiệp cưới online đẹp nhất
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563] max-w-2xl leading-relaxed">
              Khám phá {templates.length} mẫu thiệp thiết kế sẵn và {community.length} thiệp thật từ các cặp đôi Wedding. Dùng thử miễn phí toàn bộ tính năng chỉnh sửa, nhạc nền, RSVP và QR mừng cưới.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/editor/new"
                className="rounded-full bg-[#5C1429] hover:bg-[#7A1C34] transition-colors px-7 py-3 text-sm font-semibold text-white shadow-sm"
              >
                Tạo thiệp mới ngay
              </Link>
              <Link
                href="/pricing"
                className="rounded-full bg-white border border-[#1F1A1C] hover:bg-[#F6F6F6] transition-colors px-7 py-3 text-sm font-semibold text-[#1F1A1C]"
              >
                Xem bảng giá
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center gap-3.5">
            {templates.slice(0, 3).map((t, idx) => (
              <Link
                key={t.id}
                href={`/p/template/${t.slug}`}
                className={`w-28 sm:w-36 aspect-[3/4] rounded-xl overflow-hidden border border-[#E5E7EB] bg-white shadow-lg shadow-black/10 transition-transform hover:scale-105 ${
                  idx === 0 ? "-rotate-6 translate-y-2" : idx === 1 ? "z-10 -translate-y-2" : "rotate-6 translate-y-2"
                }`}
              >
                <img src={t.thumbnail_url} alt={t.name} className="w-full h-full object-cover" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CatalogBrowser
        templates={templates}
        community={community}
        initialTab="templates"
        product="thiep"
        reviewStats={{ total: reviews.length, avg }}
      />
    </div>
  );
}
