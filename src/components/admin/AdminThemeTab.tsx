"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Palette, Save, Sparkles, Plus, Trash2, RotateCcw } from "lucide-react";
import { DEFAULT_THEME_CONFIG, type PastelThemeConfig } from "@/lib/theme";

const PRESETS: Array<{ label: string; patch: Partial<PastelThemeConfig> }> = [
  {
    label: "Modern Classic Sang Trọng (Mặc định)",
    patch: {
      primaryPink: "#5C1429",
      primaryPinkHover: "#7A1C34",
      primaryMint: "#5C1429",
      primaryMintHover: "#7A1C34",
      softPinkBg: "#F6F6F6",
      softMintBg: "#F6F6F6",
      inkColor: "#1F1A1C",
    },
  },
  {
    label: "Trắng Sứ & Đỏ Vang Thanh Lịch",
    patch: {
      primaryPink: "#7A1C34",
      primaryPinkHover: "#5C1429",
      primaryMint: "#6B7280",
      primaryMintHover: "#4B5563",
      softPinkBg: "#F9FAFB",
      softMintBg: "#F3F4F6",
      inkColor: "#1F1A1C",
    },
  },
  {
    label: "Cổ Điển Tối Giản (Than & Rượu Vang)",
    patch: {
      primaryPink: "#4A1021",
      primaryPinkHover: "#66172E",
      primaryMint: "#4B5563",
      primaryMintHover: "#1F1A1C",
      softPinkBg: "#F6F6F6",
      softMintBg: "#F3F4F6",
      inkColor: "#1F1A1C",
    },
  },
];

export function AdminThemeTab({
  initialTheme,
  initialAnnouncement,
  initialFaqs,
}: {
  initialTheme: PastelThemeConfig;
  initialAnnouncement: { enabled: boolean; text: string; link: string };
  initialFaqs: Array<{ id: string; question: string; answer: string }>;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState(initialTheme);
  const [ann, setAnn] = useState(initialAnnouncement);
  const [faqs, setFaqs] = useState(initialFaqs);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const saveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme, announcement: ann, faqs }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setSaveError(d.error || "Lưu cấu hình thất bại.");
        return;
      }
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setSaveError("Lỗi kết nối máy chủ khi lưu cấu hình.");
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = () => {
    setTheme({ ...theme, ...DEFAULT_THEME_CONFIG });
  };

  const addFaq = () => {
    setFaqs([
      ...faqs,
      { id: `faq-${Date.now().toString(36)}`, question: "Câu hỏi mới...", answer: "" },
    ]);
  };

  return (
    <form onSubmit={saveAll} className="space-y-6">
      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)] flex items-center gap-2">
            <Palette className="w-5 h-5 text-[var(--pastel-pink-deep)]" />
            Bảng màu Modern Classic toàn hệ thống
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pastel-border)] bg-white px-4 py-2 text-xs font-bold text-[var(--pastel-muted)] hover:text-[var(--pastel-pink-deep)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Mặc định
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-pastel-duo-strong px-6 py-2.5 text-sm font-bold text-white shadow-md cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? "Đang lưu..." : "Lưu & Áp dụng ngay"}
            </button>
          </div>
        </div>

        {saved && (
          <div className="rounded-2xl bg-[var(--pastel-mint-soft)] border border-[var(--pastel-mint)] px-4 py-2.5 text-xs font-bold text-[var(--pastel-mint-deep)]">
            Đã cập nhật bảng màu &amp; cấu hình trang chủ vào SQLite!
          </div>
        )}
        {saveError && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700">
            {saveError}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setTheme({ ...theme, ...p.patch })}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--pastel-border)] bg-pastel-duo/40 px-4 py-2 text-xs font-semibold hover:border-[var(--pastel-pink-deep)] cursor-pointer"
            >
              <span
                className="h-3.5 w-3.5 rounded-full"
                style={{ background: `linear-gradient(135deg, ${p.patch.primaryMint}, ${p.patch.primaryPink})` }}
              />
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            { key: "primaryPink", label: "Màu chủ đạo / CTA" },
            { key: "primaryMint", label: "Màu nhấn / Tag (Mauve)" },
            { key: "softPinkBg", label: "Nền phụ / Section" },
            { key: "softMintBg", label: "Nền thẻ & Tag nhạt" },
          ].map((c) => (
            <label
              key={c.key}
              className="rounded-2xl border border-[var(--pastel-border)] p-3 flex items-center justify-between gap-2"
            >
              <span className="font-semibold text-[var(--pastel-ink)]">{c.label}</span>
              <input
                type="color"
                value={String(theme[c.key as keyof PastelThemeConfig])}
                onChange={(e) => {
                  const val = e.target.value;
                  if (c.key === "primaryPink") {
                    setTheme({ ...theme, primaryPink: val, primaryPinkHover: val });
                  } else if (c.key === "primaryMint") {
                    setTheme({ ...theme, primaryMint: val, primaryMintHover: val });
                  } else {
                    setTheme({ ...theme, [c.key]: val });
                  }
                }}
                className="h-8 w-12 rounded cursor-pointer border-0"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Hero Copy, Contact & Pricing */}
      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 space-y-4">
        <h3 className="font-heading font-bold text-base text-[var(--pastel-ink)] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--pastel-mint-deep)]" />
          Nội dung Trang chủ, Thanh thông báo &amp; Đơn giá
        </h3>

        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-bold mb-1">Tiêu đề Hero dòng 1</label>
            <input
              value={theme.heroTitleTop}
              onChange={(e) => setTheme({ ...theme, heroTitleTop: e.target.value })}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Tiêu đề Hero dòng 2</label>
            <input
              value={theme.heroTitleBottom}
              onChange={(e) => setTheme({ ...theme, heroTitleBottom: e.target.value })}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">Mô tả Hero</label>
            <input
              value={theme.heroSubtitle}
              onChange={(e) => setTheme({ ...theme, heroSubtitle: e.target.value })}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Giá gói Vĩnh viễn (VNĐ)</label>
            <input
              type="number"
              min={0}
              value={theme.proPrice}
              onChange={(e) => setTheme({ ...theme, proPrice: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Phí làm thiệp hộ 24h (VNĐ)</label>
            <input
              type="number"
              min={0}
              value={theme.conciergePrice}
              onChange={(e) => setTheme({ ...theme, conciergePrice: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Hotline hỗ trợ</label>
            <input
              value={theme.contactPhone}
              onChange={(e) => setTheme({ ...theme, contactPhone: e.target.value })}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Email liên hệ</label>
            <input
              value={theme.contactEmail}
              onChange={(e) => setTheme({ ...theme, contactEmail: e.target.value })}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--pastel-border)] space-y-2">
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={ann.enabled}
              onChange={(e) => setAnn({ ...ann, enabled: e.target.checked })}
              className="accent-[var(--pastel-mint-deep)]"
            />
            Hiển thị thanh thông báo đầu trang
          </label>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              value={ann.text}
              onChange={(e) => setAnn({ ...ann, text: e.target.value })}
              placeholder="Nội dung thông báo..."
              className="sm:col-span-2 rounded-xl border border-[var(--pastel-border)] px-3.5 py-2 text-sm"
            />
            <input
              value={ann.link}
              onChange={(e) => setAnn({ ...ann, link: e.target.value })}
              placeholder="/mau-thiep"
              className="rounded-xl border border-[var(--pastel-border)] px-3.5 py-2 text-sm font-mono"
            />
          </div>
        </div>
      </div>

      {/* Home FAQs Manager */}
      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-heading font-bold text-base text-[var(--pastel-ink)]">
            Câu hỏi thường gặp trang chủ ({faqs.length})
          </h3>
          <button
            type="button"
            onClick={addFaq}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--pastel-pink-soft)] px-3.5 py-1.5 text-xs font-bold text-[var(--pastel-pink-deep)] hover:bg-[var(--pastel-pink)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm FAQ
          </button>
        </div>

        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {faqs.map((f, idx) => (
            <div key={f.id} className="rounded-2xl border border-[var(--pastel-border)] p-3.5 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  value={f.question}
                  onChange={(e) =>
                    setFaqs(faqs.map((item, i) => (i === idx ? { ...item, question: e.target.value } : item)))
                  }
                  placeholder="Câu hỏi..."
                  className="flex-1 rounded-lg border border-[var(--pastel-border)] px-3 py-1.5 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={() => setFaqs(faqs.filter((_, i) => i !== idx))}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                  title="Xóa câu hỏi"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={f.answer}
                onChange={(e) =>
                  setFaqs(faqs.map((item, i) => (i === idx ? { ...item, answer: e.target.value } : item)))
                }
                placeholder="Câu trả lời..."
                className="w-full rounded-lg border border-[var(--pastel-border)] px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
