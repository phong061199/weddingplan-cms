"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Star, Plus, X } from "lucide-react";
import type { ReviewItem } from "@/lib/types";

export function DanhGiaClient({ initialReviews }: { initialReviews: ReviewItem[] }) {
  const [reviews, setReviews] = useState(initialReviews);
  const [starFilter, setStarFilter] = useState<number>(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: "", rating: 5, content: "" });
  const [submitError, setSubmitError] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = reviews.length;
    const avg = total
      ? Number((reviews.reduce((s, r) => s + r.rating, 0) / total).toFixed(1))
      : 4.9;
    const dist = [5, 4, 3, 2, 1].map((s) => {
      const cnt = reviews.filter((r) => r.rating === s).length;
      return { star: s, count: cnt, pct: total ? Math.round((cnt / total) * 100) : 0 };
    });
    return { total, avg, dist };
  }, [reviews]);

  const filtered = useMemo(
    () => (starFilter ? reviews.filter((r) => r.rating === starFilter) : reviews),
    [reviews, starFilter]
  );

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.content.trim()) return;
    setSubmitError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubmitError(data.error || "Không thể gửi đánh giá.");
        return;
      }
      setReviews([
        {
          id: data.id,
          name: form.name.trim(),
          picture: "",
          rating: form.rating,
          content: form.content.trim(),
          is_featured: true,
          status: "published",
          created_at: new Date().toISOString(),
        },
        ...reviews,
      ]);
      setForm({ name: "", rating: 5, content: "" });
      setModalOpen(false);
    } catch {
      setSubmitError("Lỗi kết nối máy chủ.");
    }
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-10 space-y-8">
      <nav className="text-xs text-[var(--pastel-muted)] flex items-center gap-2">
        <Link href="/" className="hover:text-[var(--pastel-pink-deep)]">Trang chủ</Link>
        <span>›</span>
        <span className="text-[var(--pastel-ink)] font-medium">Đánh giá</span>
      </nav>

      <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--pastel-ink)]">
        Đánh giá về Wedding
      </h1>

      {/* Rating Summary Card */}
      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 sm:p-8 shadow-xs grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-4 lg:border-r lg:border-[var(--pastel-border)] lg:pr-8">
          <div className="flex items-end gap-4">
            <span className="text-5xl sm:text-6xl font-extrabold text-[var(--pastel-ink)]">
              {stats.avg}
            </span>
            <div className="pb-1 space-y-1">
              <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-5 h-5 fill-current" />
                ))}
              </div>
              <p className="text-xs text-[var(--pastel-muted)]">{stats.total} đánh giá thật</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-2">
          {stats.dist.map((d) => (
            <div key={d.star} className="flex items-center gap-3 text-xs">
              <span className="w-9 text-right font-semibold text-[var(--pastel-muted)]">
                {d.star} ★
              </span>
              <div className="flex-1 h-2.5 rounded-full bg-[var(--pastel-mint-soft)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{ width: `${d.pct}%` }}
                />
              </div>
              <span className="w-8 text-[var(--pastel-muted)]">{d.count}</span>
            </div>
          ))}
        </div>

        <div className="lg:col-span-3 flex flex-col gap-3">
          <p className="text-sm text-[var(--pastel-muted)]">Bạn đã tạo thiệp trên Wedding?</p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-pastel-duo-strong px-5 py-3 text-sm font-bold text-white shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Viết đánh giá
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[0, 5, 4, 3].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStarFilter(s)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
              starFilter === s
                ? "bg-[var(--pastel-pink-deep)] text-white"
                : "bg-white border border-[var(--pastel-border)] text-[var(--pastel-ink)] hover:bg-[var(--pastel-mint-soft)]"
            }`}
          >
            {s === 0 ? `Tất cả (${reviews.length})` : `${s} Sao (${reviews.filter((r) => r.rating === s).length})`}
          </button>
        ))}
      </div>

      {/* Review Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((rev) => (
          <div
            key={rev.id}
            className="rounded-2xl bg-white border border-[var(--pastel-border)] p-5 shadow-2xs flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-0.5 text-amber-400 mb-2">
                {Array.from({ length: rev.rating }).map((_, idx) => (
                  <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                ))}
              </div>
              <p className="text-sm text-[var(--pastel-ink)] leading-relaxed">“{rev.content}”</p>
            </div>
            <div className="flex items-center gap-3 pt-3 border-t border-[var(--pastel-border)]/50">
                  <div className="h-9 w-9 rounded-full bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)] font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                {rev.picture && !rev.picture.includes("fbsbx.com") ? (
                  <img
                    src={rev.picture}
                    alt={rev.name}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  rev.name.slice(0, 2).toUpperCase()
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--pastel-ink)]">{rev.name}</p>
                <p className="text-[11px] text-[var(--pastel-muted)]">
                  {new Date(rev.created_at).toLocaleString("vi-VN")}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Review Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[var(--pastel-border)] shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">
                Gửi đánh giá Wedding
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={submitReview} className="space-y-3">
              {submitError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                  {submitError}
                </div>
              )}
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Tên của bạn *"
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--pastel-muted)]">Đánh giá:</span>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setForm({ ...form, rating: s })}
                    className="cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        s <= form.rating ? "fill-amber-400 text-amber-400" : "text-stone-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={4}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Chia sẻ trải nghiệm làm thiệp của bạn..."
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-pastel-duo-strong py-3 text-sm font-bold text-white cursor-pointer"
              >
                Đăng đánh giá
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
