import React from "react";
import Link from "next/link";
import { listBlogs } from "@/lib/queries";

export function BlogsIndexView({ activeCategory = "all" }: { activeCategory?: string }) {
  const blogs = listBlogs({ category: activeCategory });

  return (
    <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-10 space-y-8">
      <div className="space-y-3">
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--pastel-ink)]">
          {activeCategory === "huong-dan"
            ? "Hướng dẫn làm thiệp cưới online từng bước"
            : activeCategory === "bai-viet"
            ? "Bài viết kinh nghiệm cưới hỏi"
            : "Kinh nghiệm & hướng dẫn thiệp cưới online"}
        </h1>
        <p className="text-sm sm:text-base text-[var(--pastel-muted)] max-w-3xl">
          Tổng hợp {blogs.length} bài viết hướng dẫn thêm QR mừng cưới, xác nhận tham dự RSVP, gửi link Zalo có tên từng khách và kinh nghiệm chuẩn bị đám cưới.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { href: "/blogs", key: "all", label: "Tất cả" },
          { href: "/blogs/huong-dan", key: "huong-dan", label: "Hướng dẫn" },
          { href: "/blogs/bai-viet", key: "bai-viet", label: "Bài viết" },
        ].map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`rounded-full px-5 py-2 text-sm font-bold transition-colors ${
              activeCategory === t.key
                ? "bg-pastel-duo-strong text-white shadow-xs"
                : "bg-white border border-[var(--pastel-border)] text-[var(--pastel-ink)] hover:bg-[var(--pastel-mint-soft)]"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {blogs.map((b) => (
          <Link
            key={b.slug}
            href={`/blogs/${b.category}/${b.slug}`}
            className="group rounded-3xl bg-white border border-[var(--pastel-border)] overflow-hidden shadow-xs hover:shadow-xl transition-all flex flex-col"
          >
            <div className="aspect-[16/9] bg-pastel-duo overflow-hidden">
              <img
                src={b.cover_image}
                alt={b.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-[var(--pastel-mint-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--pastel-mint-deep)] mb-2">
                  {b.category === "huong-dan" ? "Hướng dẫn" : "Bài viết"}
                </span>
                <h2 className="font-bold text-base text-[var(--pastel-ink)] group-hover:text-[var(--pastel-pink-deep)] line-clamp-2">
                  {b.title}
                </h2>
              </div>
              <p className="text-xs text-[var(--pastel-muted)] line-clamp-3">{b.excerpt}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
