"use client";

import React, { useState } from "react";
import { Download, Trash2, Check, EyeOff, Star, Send, Search } from "lucide-react";
import type { ReviewItem, RsvpItem, WishItem } from "@/lib/types";

function csvCell(v: unknown): string {
  const s = String(v ?? "").replace(/\r?\n/g, " ");
  return `"${s.replace(/"/g, '""')}"`;
}

export function AdminRsvpsTab({
  rsvps,
  onRefresh,
}: {
  rsvps: RsvpItem[];
  onRefresh: () => void;
}) {
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const exportCsv = () => {
    const header = "MaThiep,KhachMoi,SDT,Ben,TrangThai,SoNguoi,Buoi,GhiChu,ThoiGian\n";
    const rows = rsvps
      .map((r) =>
        [
          r.project_id,
          r.guest_name,
          r.phone,
          r.side,
          r.attendance,
          r.guest_count,
          r.session_label,
          r.note,
          r.created_at,
        ]
          .map(csvCell)
          .join(",")
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "miwedi-rsvp-guests.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const del = async (id: number) => {
    const res = await fetch(`/api/rsvps/${id}`, { method: "DELETE" });
    setConfirmId(null);
    if (res.ok) onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[var(--pastel-muted)]">
          Tổng <strong>{rsvps.length}</strong> phản hồi RSVP ·{" "}
          <strong className="text-[var(--pastel-mint-deep)]">
            {rsvps.filter((r) => r.attendance === "attending").reduce((s, r) => s + r.guest_count, 0)}
          </strong>{" "}
          khách sẽ tham dự
        </p>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-mint-deep)] px-4 py-2 text-xs font-bold text-white cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Xuất Excel / CSV
        </button>
      </div>

      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--pastel-mint-soft)]/50 text-xs uppercase text-[var(--pastel-muted)]">
              <tr>
                <th className="py-3 px-4 text-left">Khách mời</th>
                <th className="py-3 px-4 text-left">Mã thiệp</th>
                <th className="py-3 px-4 text-left">Bên</th>
                <th className="py-3 px-4 text-left">Trạng thái</th>
                <th className="py-3 px-4 text-right">Số khách</th>
                <th className="py-3 px-4 text-left">Ghi chú</th>
                <th className="py-3 px-4 text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pastel-border)]/60">
              {rsvps.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4">
                    <p className="font-bold text-[var(--pastel-ink)]">{r.guest_name}</p>
                    <p className="text-[11px] text-[var(--pastel-muted)]">{r.phone}</p>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs">{r.project_id}</td>
                  <td className="py-3 px-4 text-xs">{r.side}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        r.attendance === "attending"
                          ? "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]"
                          : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {r.attendance === "attending" ? "Tham dự" : r.attendance === "maybe" ? "Có thể" : "Bận"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-bold">{r.guest_count}</td>
                  <td className="py-3 px-4 text-xs text-[var(--pastel-muted)]">{r.note}</td>
                  <td className="py-3 px-4 text-right">
                    {confirmId === r.id ? (
                      <button
                        type="button"
                        onClick={() => del(r.id)}
                        onBlur={() => setConfirmId(null)}
                        className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Xác nhận
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(r.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminWishesTab({
  wishes,
  onRefresh,
}: {
  wishes: WishItem[];
  onRefresh: () => void;
}) {
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [savedWishId, setSavedWishId] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const sendReply = async (w: WishItem) => {
    const reply = replyDrafts[w.id] ?? w.reply;
    const res = await fetch(`/api/wishes/${w.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reply }),
    });
    if (res.ok) {
      setSavedWishId(w.id);
      setTimeout(() => setSavedWishId(null), 2500);
      onRefresh();
    }
  };

  const toggleApprove = async (w: WishItem) => {
    const res = await fetch(`/api/wishes/${w.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_approved: !w.is_approved }),
    });
    if (res.ok) onRefresh();
  };

  const del = async (id: number) => {
    const res = await fetch(`/api/wishes/${id}`, { method: "DELETE" });
    setConfirmId(null);
    if (res.ok) onRefresh();
  };

  return (
    <div className="space-y-4">
      {wishes.map((w) => (
        <div
          key={w.id}
          className="rounded-3xl bg-white border border-[var(--pastel-border)] p-5 space-y-3 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-sm text-[var(--pastel-ink)]">{w.author_name}</span>
              <span className="text-xs text-[var(--pastel-muted)]"> · Thiệp {w.project_id}</span>
              {w.gift_amount > 0 && (
                <span className="ml-2 rounded-full bg-[var(--pastel-pink-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--pastel-pink-deep)]">
                  Mừng {w.gift_amount.toLocaleString("vi-VN")}đ
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleApprove(w)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                  w.is_approved
                    ? "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]"
                    : "bg-stone-100 text-stone-500"
                }`}
              >
                {w.is_approved ? <Check className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {w.is_approved ? "Đã duyệt" : "Đang ẩn"}
              </button>
              {confirmId === w.id ? (
                <button
                  type="button"
                  onClick={() => del(w.id)}
                  onBlur={() => setConfirmId(null)}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                >
                  Xác nhận xóa
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmId(w.id)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-[var(--pastel-ink)]">“{w.message}”</p>

          <div className="flex flex-wrap gap-2 items-center">
            <input
              value={replyDrafts[w.id] ?? w.reply}
              onChange={(e) => setReplyDrafts({ ...replyDrafts, [w.id]: e.target.value })}
              placeholder="Phản hồi lời chúc..."
              className="flex-1 min-w-[200px] rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => sendReply(w)}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--pastel-mint-deep)] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Lưu phản hồi
            </button>
            {savedWishId === w.id && (
              <span className="text-xs font-bold text-[var(--pastel-pink-deep)]">Đã lưu!</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminReviewsTab({
  reviews,
  onRefresh,
}: {
  reviews: ReviewItem[];
  onRefresh: () => void;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(45);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const filtered = reviews.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return r.name.toLowerCase().includes(q) || r.content.toLowerCase().includes(q);
  });

  const toggleFeatured = async (r: ReviewItem) => {
    const res = await fetch(`/api/reviews/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_featured: !r.is_featured }),
    });
    if (res.ok) onRefresh();
  };

  const toggleStatus = async (r: ReviewItem) => {
    const res = await fetch(`/api/reviews/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: r.status === "published" ? "hidden" : "published" }),
    });
    if (res.ok) onRefresh();
  };

  const del = async (id: string) => {
    const res = await fetch(`/api/reviews/${id}`, { method: "DELETE" });
    setConfirmId(null);
    if (res.ok) onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[var(--pastel-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên khách hoặc nội dung..."
            className="w-full rounded-full border border-[var(--pastel-border)] bg-white pl-9 pr-4 py-2 text-sm"
          />
        </div>
        <span className="text-xs text-[var(--pastel-muted)]">
          Hiển thị <strong>{Math.min(limit, filtered.length)}</strong> / {filtered.length} đánh giá
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.slice(0, limit).map((r) => (
          <div
            key={r.id}
            className="rounded-2xl bg-white border border-[var(--pastel-border)] p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-sm text-[var(--pastel-ink)]">{r.name}</span>
                <span className="text-xs font-bold text-amber-500">{r.rating} ★</span>
              </div>
              <p className="text-xs text-[var(--pastel-muted)] leading-relaxed">{r.content}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--pastel-border)]/50 text-xs">
              <button
                type="button"
                onClick={() => toggleFeatured(r)}
                className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                  r.is_featured ? "text-amber-500" : "text-stone-400"
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${r.is_featured ? "fill-current" : ""}`} />
                Trang chủ
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleStatus(r)}
                  className={`rounded-full px-2.5 py-0.5 font-bold cursor-pointer ${
                    r.status === "published"
                      ? "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]"
                      : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {r.status === "published" ? "Hiển thị" : "Đã ẩn"}
                </button>
                {confirmId === r.id ? (
                  <button
                    type="button"
                    onClick={() => del(r.id)}
                    onBlur={() => setConfirmId(null)}
                    className="rounded-lg bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                  >
                    Xác nhận
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(r.id)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                    title="Xóa đánh giá"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {limit < filtered.length && (
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => setLimit((l) => l + 45)}
            className="rounded-full border border-[var(--pastel-border)] bg-white px-5 py-2 text-xs font-bold text-[var(--pastel-pink-deep)] hover:bg-[var(--pastel-pink-soft)] cursor-pointer"
          >
            Xem thêm ({filtered.length - limit} đánh giá)
          </button>
        </div>
      )}
    </div>
  );
}
