"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, Heart, Copy, MessageSquare } from "lucide-react";
import type { ProjectItem } from "@/lib/types";

export function CommunityCard({ item }: { item: ProjectItem }) {
  const [likes, setLikes] = useState(item.like_count);
  const [liked, setLiked] = useState(false);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (liked) return;
    setLiked(true);
    setLikes((n) => n + 1);
    try {
      await fetch(`/api/projects/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "like" }),
      });
    } catch {
      // optimistic
    }
  };

  return (
    <div className="group rounded-xl bg-white border border-[#E5E7EB] overflow-hidden shadow-2xs hover:shadow-md hover:border-[#D1D5DB] transition-all duration-300 flex flex-col">
      <Link
        href={`/p/project/${item.id}`}
        className="relative block aspect-[3/4] overflow-hidden bg-[#F6F6F6] animate-thumb-pan"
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
        <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/95 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-[#1F1A1C] border border-[#E5E7EB] opacity-0 group-hover:opacity-100 transition-opacity shadow-xs">
          Mở thiệp →
        </span>
      </Link>

      <div className="p-3.5 flex flex-col gap-2.5 flex-1 justify-between">
        <Link
          href={`/p/project/${item.id}`}
          className="template-card-title font-heading font-semibold text-[17px] sm:text-[18px] text-[#1F1A1C] hover:text-[#5C1429] line-clamp-1"
        >
          {item.name}
        </Link>
        <div className="flex items-center justify-between text-xs text-[#6B7280] pt-2 border-t border-[#E5E7EB]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1" title="Lượt xem">
              <Eye className="w-3.5 h-3.5 text-[#6B7280]" />
              {item.view_count.toLocaleString("vi-VN")}
            </span>
            <span className="inline-flex items-center gap-1" title="Lượt dùng lại">
              <Copy className="w-3.5 h-3.5 text-[#5C1429]" />
              {item.reuse_count}
            </span>
            <span className="inline-flex items-center gap-1" title="Lời chúc">
              <MessageSquare className="w-3.5 h-3.5" />
              {item.comment_count}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLike}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 cursor-pointer ${
              liked
                ? "bg-[#5C1429]/10 text-[#5C1429] font-semibold"
                : "hover:bg-[#F6F6F6]"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? "fill-current" : ""}`} />
            <span>{likes}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
