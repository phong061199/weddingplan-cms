"use client";

import React from "react";
import Link from "next/link";
import {
  LayoutTemplate,
  HeartHandshake,
  Users,
  Wallet,
  Star,
  BookOpen,
  ShoppingBag,
  MessageSquareHeart,
  TrendingUp,
} from "lucide-react";
import type { OrderItem, RsvpItem, TemplateItem } from "@/lib/types";

export interface AdminStats {
  templates: number;
  projects: number;
  reviews: number;
  avgRating: number;
  blogs: number;
  rsvps: number;
  attendingGuests: number;
  wishes: number;
  giftTotal: number;
  orders: number;
  revenue: number;
  pendingOrders: number;
  pendingLeads: number;
}

export function AdminOverviewTab({
  stats,
  templates,
  rsvps,
  orders,
  onJumpTab,
}: {
  stats: AdminStats;
  templates: TemplateItem[];
  rsvps: RsvpItem[];
  orders: OrderItem[];
  onJumpTab: (tab: string) => void;
}) {
  const kpis = [
    {
      label: "Tổng mẫu thiệp / Slide / LED",
      value: stats.templates,
      sub: "Đang xuất bản trên hệ thống",
      icon: LayoutTemplate,
      tone: "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]",
      tab: "templates",
    },
    {
      label: "Thiệp khách hàng",
      value: stats.projects,
      sub: "Mẫu cộng đồng & cặp đôi",
      icon: HeartHandshake,
      tone: "bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)]",
      tab: "projects",
    },
    {
      label: "Doanh thu đã thu",
      value: `${stats.revenue.toLocaleString("vi-VN")}đ`,
      sub: `${stats.pendingOrders} đơn chờ duyệt`,
      icon: Wallet,
      tone: "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]",
      tab: "commerce",
    },
    {
      label: "Khách RSVP xác nhận",
      value: `${stats.attendingGuests} khách`,
      sub: `Từ ${stats.rsvps} lượt phản hồi`,
      icon: Users,
      tone: "bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)]",
      tab: "rsvps",
    },
    {
      label: "Lời chúc & Mừng cưới",
      value: stats.wishes,
      sub: `Tổng mừng ${stats.giftTotal.toLocaleString("vi-VN")}đ`,
      icon: MessageSquareHeart,
      tone: "bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)]",
      tab: "wishes",
    },
    {
      label: "Đánh giá trung bình",
      value: `${stats.avgRating} ★`,
      sub: `${stats.reviews} đánh giá xác thực`,
      icon: Star,
      tone: "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]",
      tab: "reviews",
    },
    {
      label: "Bài viết & Hướng dẫn",
      value: stats.blogs,
      sub: "SEO & cẩm nang cưới",
      icon: BookOpen,
      tone: "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]",
      tab: "blogs",
    },
    {
      label: "Đối tác chờ liên hệ",
      value: stats.pendingLeads,
      sub: "Studio & Wedding Planner",
      icon: ShoppingBag,
      tone: "bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)]",
      tab: "partners",
    },
  ];

  const attending = rsvps.filter((r) => r.attendance === "attending").length;
  const maybe = rsvps.filter((r) => r.attendance === "maybe").length;
  const declined = rsvps.filter((r) => r.attendance === "declined").length;
  const maxRsvp = Math.max(1, attending, maybe, declined);

  const topTemplates = [...templates]
    .sort((a, b) => b.reuse_count - a.reuse_count)
    .slice(0, 5);
  const maxReuse = Math.max(1, ...topTemplates.map((t) => t.reuse_count));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => onJumpTab(k.tab)}
              className="text-left rounded-3xl bg-white border border-[var(--pastel-border)] p-4 sm:p-5 shadow-2xs hover:shadow-md hover:border-[var(--pastel-pink-deep)]/50 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`h-10 w-10 rounded-2xl flex items-center justify-center ${k.tone}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <TrendingUp className="w-4 h-4 text-[var(--pastel-muted)]" />
              </div>
              <p className="text-2xl font-extrabold text-[var(--pastel-ink)]">{k.value}</p>
              <p className="text-xs font-bold text-[var(--pastel-ink)] mt-0.5">{k.label}</p>
              <p className="text-[11px] text-[var(--pastel-muted)] mt-0.5">{k.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Charts & Top Templates */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-3xl bg-white border border-[var(--pastel-border)] p-6 space-y-4">
          <h3 className="font-heading font-bold text-base text-[var(--pastel-ink)]">
            Top 5 Mẫu thiệp được dùng nhiều nhất
          </h3>
          <div className="space-y-3">
            {topTemplates.map((t) => (
              <div key={t.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <Link
                    href={`/p/template/${t.slug}`}
                    className="font-semibold text-[var(--pastel-ink)] hover:text-[var(--pastel-pink-deep)]"
                  >
                    {t.name}
                  </Link>
                  <span className="font-bold text-[var(--pastel-mint-deep)]">
                    {t.reuse_count.toLocaleString("vi-VN")} lượt dùng
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--pastel-mint-soft)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-pastel-duo-strong"
                    style={{ width: `${Math.round((t.reuse_count / maxReuse) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-3xl bg-white border border-[var(--pastel-border)] p-6 space-y-4">
          <h3 className="font-heading font-bold text-base text-[var(--pastel-ink)]">
            Phân bố phản hồi khách mời RSVP &amp; Đơn hàng gần đây
          </h3>

          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: "Sẽ tham dự", val: attending, pct: Math.round((attending / maxRsvp) * 100), color: "bg-[var(--pastel-mint-deep)]" },
              { label: "Có thể", val: maybe, pct: Math.round((maybe / maxRsvp) * 100), color: "bg-amber-400" },
              { label: "Vắng mặt", val: declined, pct: Math.round((declined / maxRsvp) * 100), color: "bg-[var(--pastel-pink-deep)]" },
            ].map((b) => (
              <div key={b.label} className="rounded-2xl bg-pastel-duo/50 p-3 border border-[var(--pastel-border)]">
                <p className="text-xl font-extrabold text-[var(--pastel-ink)]">{b.val}</p>
                <p className="text-[11px] font-semibold text-[var(--pastel-muted)]">{b.label}</p>
                <div className="mt-2 h-1.5 rounded-full bg-white overflow-hidden">
                  <div className={`h-full ${b.color}`} style={{ width: `${b.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--pastel-border)]">
            <p className="text-xs font-bold text-[var(--pastel-muted)] uppercase">Đơn hàng mới nhất</p>
            {orders.slice(0, 3).map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--pastel-border)]/40 last:border-0"
              >
                <div>
                  <span className="font-bold text-[var(--pastel-ink)]">{o.customer_name}</span>
                  <span className="text-[var(--pastel-muted)]"> · {o.plan_code}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[var(--pastel-pink-deep)]">
                    {o.amount.toLocaleString("vi-VN")}đ
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      o.payment_status === "paid"
                        ? "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {o.payment_status === "paid" ? "Đã thanh toán" : "Chờ duyệt"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
