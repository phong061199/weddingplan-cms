"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Star, SlidersHorizontal, Sparkles } from "lucide-react";
import type { ProjectItem, TemplateItem } from "@/lib/types";
import { TemplateCard } from "./TemplateCard";
import { CommunityCard } from "./CommunityCard";

const COLOR_LABELS: Record<string, { label: string; hex: string }> = {
  trang: { label: "Trắng", hex: "#FFFFFF" },
  "trang-xam": { label: "Trắng xám", hex: "#E5E7EB" },
  do: { label: "Đỏ", hex: "#E11D48" },
  hong: { label: "Hồng pastel", hex: "#F472B6" },
  "xanh-la": { label: "Xanh lá", hex: "#86EFAC" },
  "xanh-duong": { label: "Xanh dương", hex: "#7CA7D9" },
  xanh: { label: "Xanh dương", hex: "#7CA7D9" },
  den: { label: "Đen", hex: "#1F2937" },
  "den-xam": { label: "Đen xám", hex: "#4B5563" },
  xam: { label: "Xám", hex: "#9CA3AF" },
  kem: { label: "Kem", hex: "#FEF3C7" },
  vang: { label: "Vàng gold", hex: "#F59E0B" },
  cam: { label: "Cam đào", hex: "#FB923C" },
  "nau-ca-phe": { label: "Nâu cà phê", hex: "#92400E" },
  nau: { label: "Nâu", hex: "#92400E" },
  tim: { label: "Tím", hex: "#A855F7" },
};

export function CatalogBrowser({
  templates,
  community,
  initialTab = "templates",
  product = "thiep",
  reviewStats,
}: {
  templates: TemplateItem[];
  community?: ProjectItem[];
  initialTab?: "templates" | "community";
  product?: "thiep" | "slide" | "led";
  reviewStats: { total: number; avg: number };
}) {
  const [tab, setTab] = useState<"templates" | "community">(initialTab);
  const [query, setQuery] = useState("");
  const [orientation, setOrientation] = useState<string>("all");
  const [color, setColor] = useState<string>("all");
  const [sort, setSort] = useState<"popular" | "views" | "likes" | "newest">("popular");
  const [limit, setLimit] = useState(24);
  const [ledRatio, setLedRatio] = useState<"16:9" | "21:9" | "9:16">("16:9");

  const colorCounts = useMemo(() => {
    const map: Record<string, number> = {};
    templates.forEach((t) => {
      t.colors.forEach((c) => {
        map[c] = (map[c] || 0) + 1;
      });
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    const arr = templates.filter((t) => {
      if (orientation !== "all" && t.orientation !== orientation) return false;
      if (color !== "all" && !t.colors.includes(color)) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    arr.sort((a, b) => {
      if (sort === "views") return b.view_count - a.view_count;
      if (sort === "likes") return b.like_count - a.like_count;
      if (sort === "newest") return b.updated_at.localeCompare(a.updated_at);
      return b.reuse_count - a.reuse_count;
    });
    return arr;
  }, [templates, query, orientation, color, sort]);

  const filteredCommunity = useMemo(() => {
    const arr = [...(community || [])].filter((c) =>
      query.trim() ? c.name.toLowerCase().includes(query.trim().toLowerCase()) : true
    );
    arr.sort((a, b) => {
      if (sort === "views") return b.view_count - a.view_count;
      if (sort === "likes") return b.like_count - a.like_count;
      if (sort === "popular") return b.reuse_count - a.reuse_count;
      return b.updated_at.localeCompare(a.updated_at);
    });
    return arr;
  }, [community, query, sort]);

  return (
    <div className="container mx-auto max-w-7xl px-4 lg:px-8 py-8 sm:py-12">
      {/* Product Switcher + Review Pill */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/mau-thiep"
            className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
              product === "thiep"
                ? "bg-[#5C1429] text-white font-semibold shadow-xs"
                : "bg-white border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F6F6F6]"
            }`}
          >
            Thiệp cưới
          </Link>
          <Link
            href="/slide-cuoi"
            className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
              product === "slide"
                ? "bg-[#5C1429] text-white font-semibold shadow-xs"
                : "bg-white border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F6F6F6]"
            }`}
          >
            Slide dạm ngõ
          </Link>
          <Link
            href="/man-led-dam-cuoi"
            className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
              product === "led"
                ? "bg-[#5C1429] text-white font-semibold shadow-xs"
                : "bg-white border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F6F6F6]"
            }`}
          >
            Màn LED sao rơi
          </Link>
        </div>

        <Link
          href="/danh-gia"
          className="inline-flex items-center gap-2 rounded-full bg-white border border-[var(--pastel-border)] px-4 py-2 text-xs sm:text-sm hover:border-[var(--pastel-pink-deep)] transition-colors"
        >
          <span className="flex items-center gap-0.5 text-amber-400">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="w-3.5 h-3.5 fill-current" />
            ))}
          </span>
          <span className="font-bold text-[var(--pastel-ink)]">{reviewStats.avg}</span>
          <span className="text-[var(--pastel-muted)]">({reviewStats.total} đánh giá)</span>
        </Link>
      </div>

      {/* Source Tabs if community exists */}
      {community && community.length > 0 && (
        <div className="flex items-center gap-2 border-b border-[var(--pastel-border)] mb-6">
          <button
            type="button"
            onClick={() => {
              setTab("templates");
              setLimit(24);
            }}
            className={`px-5 py-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
              tab === "templates"
                ? "border-[var(--pastel-pink-deep)] text-[var(--pastel-pink-deep)]"
                : "border-transparent text-[var(--pastel-muted)] hover:text-[var(--pastel-ink)]"
            }`}
          >
            Mẫu có sẵn ({templates.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("community");
              setLimit(24);
            }}
            className={`px-5 py-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
              tab === "community"
                ? "border-[var(--pastel-mint-deep)] text-[var(--pastel-mint-deep)]"
                : "border-transparent text-[var(--pastel-muted)] hover:text-[var(--pastel-ink)]"
            }`}
          >
            Mẫu từ cộng đồng ({community.length})
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 sm:p-5 mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên mẫu thiệp, cặp đôi, phong cách..."
              className="w-full rounded-full border border-[#E5E7EB] bg-white pl-10 pr-4 py-2 text-sm text-[#1F1A1C] placeholder:text-[#6B7280] focus:outline-none focus:border-[#5C1429] focus:ring-2 focus:ring-[#5C1429]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#6B7280] mr-1" />
            {tab === "templates" && product === "thiep" && (
              <>
                {[
                  { val: "all", label: `Tất cả (${templates.length})` },
                  {
                    val: "doc",
                    label: `Cuộn dọc (${templates.filter((t) => t.orientation === "doc").length})`,
                  },
                  {
                    val: "ngang",
                    label: `Lật trang (${templates.filter((t) => t.orientation === "ngang").length})`,
                  },
                ].map((o) => (
                  <button
                    key={o.val}
                    type="button"
                    onClick={() => setOrientation(o.val)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      orientation === o.val
                        ? "border border-[#5C1429] bg-[#5C1429] text-white"
                        : "border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F6F6F6]"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </>
            )}

            {tab === "templates" && product === "led" && (
              <>
                {[
                  { val: "16:9" as const, label: "16:9 Ngang" },
                  { val: "21:9" as const, label: "21:9 Rộng" },
                  { val: "9:16" as const, label: "9:16 Standee" },
                ].map((rOpt) => (
                  <button
                    key={rOpt.val}
                    type="button"
                    onClick={() => setLedRatio(rOpt.val)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      ledRatio === rOpt.val
                        ? "border border-[#5C1429] bg-[#5C1429] text-white"
                        : "border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F6F6F6]"
                    }`}
                  >
                    {rOpt.label}
                  </button>
                ))}
              </>
            )}

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              aria-label="Sắp xếp"
              className="rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1F1A1C] focus:outline-none focus:border-[#5C1429] cursor-pointer"
            >
              <option value="popular">Sắp xếp: Dùng nhiều nhất</option>
              <option value="views">Xem nhiều nhất</option>
              <option value="likes">Yêu thích nhất</option>
              <option value="newest">Mới nhất</option>
            </select>
          </div>
        </div>

        {tab === "templates" && colorCounts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E5E7EB]">
            <span className="text-xs font-medium text-[#6B7280] mr-1">Màu sắc:</span>
            <button
              type="button"
              onClick={() => setColor("all")}
              className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                color === "all"
                  ? "border border-[#5C1429] bg-[#5C1429] text-white"
                  : "border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F6F6F6]"
              }`}
            >
              Tất cả
            </button>
            {colorCounts.slice(0, 14).map(([cKey, cnt]) => {
              const info = COLOR_LABELS[cKey] || { label: cKey, hex: "#E5E7EB" };
              return (
                <button
                  key={cKey}
                  type="button"
                  onClick={() => setColor(cKey)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border cursor-pointer transition-colors ${
                    color === cKey
                      ? "border-[#5C1429] bg-[#5C1429]/5 text-[#5C1429] font-semibold"
                      : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F6F6F6]"
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: info.hex }}
                  />
                  <span>
                    {info.label} ({cnt})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Grid */}
      {tab === "templates" ? (
        <>
          {filteredTemplates.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-12 text-center">
              <Sparkles className="w-8 h-8 mx-auto text-[var(--pastel-pink-deep)] mb-2" />
              <p className="font-semibold text-[var(--pastel-ink)]">Không tìm thấy mẫu phù hợp</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setOrientation("all");
                  setColor("all");
                }}
                className="mt-3 rounded-full bg-[var(--pastel-pink-deep)] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredTemplates.slice(0, limit).map((t) => (
                <TemplateCard
                  key={t.id}
                  item={t}
                  ledRatio={product === "led" ? ledRatio : undefined}
                />
              ))}
            </div>
          )}

          {limit < filteredTemplates.length && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setLimit((l) => l + 24)}
                className="rounded-full bg-[#5C1429] hover:bg-[#7A1C34] transition-colors px-8 py-3 text-sm font-semibold text-white shadow-sm cursor-pointer"
              >
                Xem thêm ({filteredTemplates.length - limit} mẫu còn lại)
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {filteredCommunity.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-12 text-center">
              <Sparkles className="w-8 h-8 mx-auto text-[var(--pastel-pink-deep)] mb-2" />
              <p className="font-semibold text-[var(--pastel-ink)]">Không tìm thấy thiệp cộng đồng phù hợp</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-3 rounded-full bg-[var(--pastel-pink-deep)] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Xóa tìm kiếm
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredCommunity.slice(0, limit).map((c) => (
                <CommunityCard key={c.id} item={c} />
              ))}
            </div>
          )}
          {limit < filteredCommunity.length && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setLimit((l) => l + 24)}
                className="rounded-full bg-pastel-duo-strong px-8 py-3 text-sm font-bold text-white shadow-md hover:opacity-95 cursor-pointer"
              >
                Xem thêm ({filteredCommunity.length - limit} thiệp còn lại)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
