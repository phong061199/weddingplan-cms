"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, Heart, Copy, Sparkles } from "lucide-react";
import type { TemplateItem } from "@/lib/types";

export function TemplateCard({
  item,
  onLike,
  ledRatio,
}: {
  item: TemplateItem;
  onLike?: (id: string) => void;
  ledRatio?: "16:9" | "21:9" | "9:16";
}) {
  const [likes, setLikes] = useState(item.like_count);
  const [liked, setLiked] = useState(false);

  const handleHeart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (liked) return;
    setLiked(true);
    setLikes((c) => c + 1);
    onLike?.(item.id);
    try {
      await fetch(`/api/templates/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "like" }),
      });
    } catch {
      // keep optimistic
    }
  };

  const isStageMedia = item.product === "slide" || item.product === "led";
  const isHorizontal = item.orientation === "ngang" || isStageMedia;
  const aspectClass =
    item.product === "led" && ledRatio === "21:9"
      ? "aspect-[21/9]"
      : item.product === "led" && ledRatio === "9:16"
      ? "aspect-[9/16]"
      : isStageMedia
      ? "aspect-video"
      : isHorizontal
      ? "aspect-[16/10]"
      : "aspect-[3/4]";

  const baseHref = `/p/template/${item.slug || item.id}`;
  const href = item.product === "led" && ledRatio ? `${baseHref}?ratio=${encodeURIComponent(ledRatio)}` : baseHref;

  const badgeLabel =
    item.product === "slide"
      ? "Slide 16:9"
      : item.product === "led"
      ? `LED ${ledRatio || "16:9"}`
      : item.orientation === "ngang"
      ? "Lật trang"
      : "Cuộn dọc";

  return (
    <div className="group rounded-xl bg-white border border-[#E5E7EB] overflow-hidden shadow-2xs hover:shadow-md hover:border-[#D1D5DB] transition-all duration-300 flex flex-col">
      <Link
        href={href}
        className={`relative block overflow-hidden bg-[#F6F6F6] animate-thumb-pan ${aspectClass}`}
      >
        <img
          src={item.thumbnail_url}
          alt={item.name}
          loading="lazy"
          onError={(e) => {
            if (!e.currentTarget.dataset.fallback) {
              e.currentTarget.dataset.fallback = "1";
              e.currentTarget.src = "/assets/templates/6a6b45736ff64ef8a34612fd/thumb.jpg";
            }
          }}
          className="w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-0"
        />
        <img
          src={item.preview_url || item.thumbnail_url}
          alt={`${item.name} preview`}
          loading="lazy"
          onError={(e) => {
            if (!e.currentTarget.dataset.fallback) {
              e.currentTarget.dataset.fallback = "1";
              e.currentTarget.src = item.thumbnail_url || "/assets/templates/6a6b45736ff64ef8a34612fd/thumb.jpg";
            }
          }}
          className="pan-preview absolute inset-0 w-full h-full object-cover object-top opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        />
        {item.featured && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur px-2.5 py-1 text-[10px] font-semibold text-[#5C1429] border border-[#E5E7EB] shadow-xs">
            <Sparkles className="w-3 h-3 text-[#5C1429]" />
            Nổi bật
          </span>
        )}
        <span className="absolute top-2.5 right-2.5 sm:hidden rounded-full bg-[#F6F6F6]/95 backdrop-blur px-2 py-0.5 text-[9.5px] font-medium text-[#4B5563] border border-[#E5E7EB]">
          {badgeLabel}
        </span>
        <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/95 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-[#1F1A1C] border border-[#E5E7EB] opacity-0 group-hover:opacity-100 transition-opacity shadow-xs">
          Xem thử mẫu →
        </span>
      </Link>

      <div className="p-3.5 flex flex-col gap-2.5 flex-1 justify-between">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={href}
            className="template-card-title font-heading font-semibold text-[17px] sm:text-[18px] text-[#1F1A1C] hover:text-[#5C1429] line-clamp-2 sm:line-clamp-1 leading-snug"
          >
            {item.name}
          </Link>
          <span className="hidden sm:inline-block shrink-0 rounded-full bg-[#F6F6F6] border border-[#E5E7EB] px-2.5 py-0.5 text-[11px] font-medium text-[#6B7280]">
            {badgeLabel}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-[#6B7280] pt-2 border-t border-[#E5E7EB]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1" title="Lượt xem">
              <Eye className="w-3.5 h-3.5 text-[#6B7280]" />
              {item.view_count.toLocaleString("vi-VN")}
            </span>
            <span className="inline-flex items-center gap-1" title="Lượt dùng mẫu">
              <Copy className="w-3.5 h-3.5 text-[#5C1429]" />
              {item.reuse_count.toLocaleString("vi-VN")}
            </span>
          </div>
          <button
            type="button"
            onClick={handleHeart}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition-colors cursor-pointer ${
              liked
                ? "bg-[#5C1429]/10 text-[#5C1429] font-semibold"
                : "hover:bg-[#F6F6F6] text-[#6B7280]"
            }`}
            aria-label="Thích mẫu"
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? "fill-current" : ""}`} />
            <span>{likes}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
