import React from "react";
import Link from "next/link";
import { listProjects, listReviews, listTemplates } from "@/lib/queries";
import { CatalogBrowser } from "@/components/CatalogBrowser";

export const dynamic = "force-dynamic";

export default function ThiepDaTaoPage() {
  const templates = listTemplates({ product: "thiep" });
  const community = listProjects({ communityOnly: true });
  const reviews = listReviews();
  const avg = reviews.length
    ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
    : 4.9;

  return (
    <div>
      <section className="bg-pastel-duo border-b border-[var(--pastel-border)] py-10">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--pastel-mint-deep)]">
              Mẫu thật do cặp đôi chia sẻ
            </p>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--pastel-ink)] mt-1">
              Thiệp cưới khách hàng đã tạo ({community.length})
            </h1>
            <p className="mt-2 text-sm text-[var(--pastel-muted)] max-w-2xl">
              Xem thiệp thật mà các cô dâu chú rể đã tự thiết kế trên Wedding, sau đó chọn mẫu để tạo phiên bản của riêng bạn trong 2 phút.
            </p>
          </div>
          <Link
            href="/mau-thiep"
            className="shrink-0 rounded-full bg-pastel-duo-strong px-6 py-3 text-sm font-bold text-white shadow-md text-center"
          >
            Chọn mẫu &amp; Tạo ngay →
          </Link>
        </div>
      </section>

      <CatalogBrowser
        templates={templates}
        community={community}
        initialTab="community"
        product="thiep"
        reviewStats={{ total: reviews.length, avg }}
      />
    </div>
  );
}
