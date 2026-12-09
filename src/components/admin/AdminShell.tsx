"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LayoutTemplate,
  HeartHandshake,
  Users,
  MessageSquareHeart,
  ShoppingBag,
  Building2,
  BookOpen,
  Star,
  Palette,
  ExternalLink,
  RefreshCw,
  LogOut,
} from "lucide-react";
import type {
  BlogItem,
  OrderItem,
  PartnerLeadItem,
  ProjectItem,
  ReviewItem,
  RsvpItem,
  TemplateItem,
  WishItem,
} from "@/lib/types";
import type { PastelThemeConfig } from "@/lib/theme";
import { AdminOverviewTab, type AdminStats } from "./AdminOverviewTab";
import { AdminTemplatesTab, AdminProjectsTab } from "./AdminCatalogTab";
import { AdminRsvpsTab, AdminWishesTab, AdminReviewsTab } from "./AdminEngagementTab";
import { AdminCommerceTab, type PromoCodeRow } from "./AdminCommerceTab";
import { AdminThemeTab } from "./AdminThemeTab";

interface AdminShellProps {
  adminUser?: { name: string; email: string; avatar?: string; provider?: string };
  stats: AdminStats;
  templates: TemplateItem[];
  projects: ProjectItem[];
  rsvps: RsvpItem[];
  wishes: WishItem[];
  reviews: ReviewItem[];
  orders: OrderItem[];
  promos: PromoCodeRow[];
  partners: PartnerLeadItem[];
  blogs: BlogItem[];
  theme: PastelThemeConfig;
  announcement: { enabled: boolean; text: string; link: string };
  faqs: Array<{ id: string; question: string; answer: string }>;
}

const NAV_TABS = [
  { id: "overview", label: "Tổng quan", icon: LayoutDashboard },
  { id: "templates", label: "Kho mẫu", icon: LayoutTemplate },
  { id: "projects", label: "Thiệp khách hàng", icon: HeartHandshake },
  { id: "rsvps", label: "Khách mời RSVP", icon: Users },
  { id: "wishes", label: "Sổ lời chúc", icon: MessageSquareHeart },
  { id: "commerce", label: "Đơn hàng & Mã", icon: ShoppingBag },
  { id: "partners", label: "Đối tác Studio", icon: Building2 },
  { id: "blogs", label: "Bài viết / Blog", icon: BookOpen },
  { id: "reviews", label: "Đánh giá", icon: Star },
  { id: "theme", label: "Giao diện Pastel", icon: Palette },
] as const;

export function AdminShell(props: AdminShellProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>("overview");
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    setTimeout(() => setRefreshing(false), 500);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F6F6]">
      <div className="container mx-auto max-w-7xl px-4 lg:px-8 py-6 lg:py-8">
        {/* Top Admin Banner */}
        <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-mint-soft)] px-3 py-0.5 text-[11px] font-bold text-[var(--pastel-mint-deep)]">
              Wedding Admin CMS · Modern Classic
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-[var(--pastel-ink)] mt-1">
              Bảng điều khiển quản trị Wedding
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {props.adminUser && (
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F6F6F6] pl-1.5 pr-3 py-1 text-xs">
                {props.adminUser.avatar ? (
                  <img
                    src={props.adminUser.avatar}
                    alt={props.adminUser.name}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#5C1429] text-[11px] font-bold text-white">
                    {props.adminUser.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="font-semibold text-[#1F1A1C] max-w-[160px] truncate">
                  {props.adminUser.email}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pastel-border)] bg-white px-4 py-2 text-xs font-bold text-[var(--pastel-ink)] hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Làm mới dữ liệu
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-pastel-duo-strong px-4 py-2 text-xs font-bold text-white shadow-sm"
            >
              <span>Xem Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                router.push("/admin/login");
                router.refresh();
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#4B5563] hover:text-rose-600 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Đăng xuất
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar */}
          <aside className="min-w-0 w-full lg:col-span-3 rounded-3xl bg-white border border-[var(--pastel-border)] p-3 shadow-xs lg:sticky lg:top-24">
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {NAV_TABS.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? "bg-pastel-duo-strong text-white shadow-sm"
                        : "text-[var(--pastel-ink)] hover:bg-[var(--pastel-mint-soft)]/60"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Content Panel */}
          <div className="lg:col-span-9 min-w-0">
            {activeTab === "overview" && (
              <AdminOverviewTab
                stats={props.stats}
                templates={props.templates}
                rsvps={props.rsvps}
                orders={props.orders}
                onJumpTab={setActiveTab}
              />
            )}
            {activeTab === "templates" && (
              <AdminTemplatesTab templates={props.templates} onRefresh={handleRefresh} />
            )}
            {activeTab === "projects" && (
              <AdminProjectsTab projects={props.projects} onRefresh={handleRefresh} />
            )}
            {activeTab === "rsvps" && (
              <AdminRsvpsTab rsvps={props.rsvps} onRefresh={handleRefresh} />
            )}
            {activeTab === "wishes" && (
              <AdminWishesTab wishes={props.wishes} onRefresh={handleRefresh} />
            )}
            {(activeTab === "commerce" || activeTab === "partners" || activeTab === "blogs") && (
              <AdminCommerceTab
                orders={props.orders}
                promos={props.promos}
                partners={props.partners}
                blogs={props.blogs}
                section={activeTab}
                onRefresh={handleRefresh}
              />
            )}
            {activeTab === "reviews" && (
              <AdminReviewsTab reviews={props.reviews} onRefresh={handleRefresh} />
            )}
            {activeTab === "theme" && (
              <AdminThemeTab
                initialTheme={props.theme}
                initialAnnouncement={props.announcement}
                initialFaqs={props.faqs}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
