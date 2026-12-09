"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Star,
  Sparkles,
  QrCode,
  CalendarHeart,
  CheckSquare,
  Wallet,
  Heart,
  MessageSquare,
  Clock,
  Send,
  X,
} from "lucide-react";
import type { PastelThemeConfig } from "@/lib/theme";
import type { BlogItem, ProjectItem, ReviewItem, TemplateItem } from "@/lib/types";
import { TemplateCard } from "./TemplateCard";
import { CommunityCard } from "./CommunityCard";

interface HomeProps {
  theme: PastelThemeConfig;
  templates: TemplateItem[];
  community: ProjectItem[];
  reviews: ReviewItem[];
  blogs: BlogItem[];
  faqs: Array<{ id: string; question: string; answer: string }>;
  reviewStats: { total: number; avg: number };
}

export function HomeClientSections({
  theme,
  templates,
  community,
  reviews,
  blogs,
  faqs,
  reviewStats,
}: HomeProps) {
  const tplCarouselRef = useRef<HTMLDivElement>(null);
  const cmCarouselRef = useRef<HTMLDivElement>(null);
  const [faqLimit, setFaqLimit] = useState(5);
  const [blogPage, setBlogPage] = useState(0);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [conciergeForm, setConciergeForm] = useState({ name: "", phone: "", note: "" });
  const [conciergeDone, setConciergeDone] = useState<string | null>(null);
  const [conciergeError, setConciergeError] = useState<string | null>(null);

  const scrollTrack = (ref: React.RefObject<HTMLDivElement | null>, dir: number) => {
    if (!ref.current) return;
    ref.current.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  const blogsPerPage = 3;
  const totalBlogPages = Math.max(1, Math.ceil(Math.min(blogs.length, 24) / blogsPerPage));
  const visibleBlogs = blogs.slice(blogPage * blogsPerPage, (blogPage + 1) * blogsPerPage);

  const submitConcierge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conciergeForm.name.trim() || !conciergeForm.phone.trim()) return;
    setConciergeError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: conciergeForm.name.trim(),
          customer_phone: conciergeForm.phone.trim(),
          plan_code: "thiep_pro",
          concierge_addon: true,
          note: conciergeForm.note || "Đặt dịch vụ làm thiệp hộ trong 24h",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setConciergeError(data.error || "Không thể gửi yêu cầu, vui lòng thử lại.");
        return;
      }
      setConciergeDone(`Đã tiếp nhận yêu cầu ${data.id}! Đội ngũ Wedding sẽ liên hệ qua Zalo trong 15 phút.`);
      setConciergeForm({ name: "", phone: "", note: "" });
    } catch {
      setConciergeError("Lỗi kết nối máy chủ.");
    }
  };

  return (
    <div className="overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-white border-b border-[#E5E7EB]">
        {/* Floating petals */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-75">
          {[
            { left: "6%", delay: "0s", dur: "11s", color: "#C89AA8", size: "h-3.5 w-2.5" },
            { left: "16%", delay: "2.5s", dur: "13s", color: "#5C1429", size: "h-3 w-2" },
            { left: "28%", delay: "4s", dur: "10s", color: "#E5D0D7", size: "h-3.5 w-2.5" },
            { left: "41%", delay: "1.2s", dur: "12s", color: "#C89AA8", size: "h-3 w-2" },
            { left: "54%", delay: "3.4s", dur: "14s", color: "#7A1C34", size: "h-2.5 w-2" },
            { left: "66%", delay: "0.8s", dur: "11.5s", color: "#E5D0D7", size: "h-3.5 w-2.5" },
            { left: "78%", delay: "2s", dur: "12.5s", color: "#5C1429", size: "h-3 w-2" },
            { left: "89%", delay: "4.6s", dur: "10.5s", color: "#C89AA8", size: "h-3.5 w-2.5" },
          ].map((p, idx) => (
            <span
              key={idx}
              className={`absolute -top-6 ${p.size} rounded-[65%_35%_65%_35%]`}
              style={{
                left: p.left,
                backgroundColor: p.color,
                animation: `float-confetti ${p.dur} linear ${p.delay} infinite`,
              }}
            />
          ))}
        </div>

        <div className="container relative mx-auto max-w-7xl px-4 lg:px-8 py-10 md:py-16 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 text-center lg:text-left space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/85 border border-[var(--pastel-border-pink)] px-3.5 py-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[var(--pastel-pink-deep)] shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-[var(--pastel-mint-deep)]" />
                <span>Dùng thử miễn phí {theme.trialDays} ngày</span>
              </div>

              <h1 className="text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-[var(--pastel-mint-deep)]">
                {theme.tagline}
              </h1>

              <div className="relative inline-block">
                <p className="font-heading text-4xl sm:text-5xl xl:text-[56px] font-extrabold leading-[1.12] text-[var(--pastel-ink)]">
                  <span className="text-pastel-gradient">{theme.heroTitleTop}</span>
                  <br />
                  <span>{theme.heroTitleBottom}</span>
                </p>
                {/* Pastel corner ornament */}
                <svg
                  width="36"
                  height="36"
                  viewBox="0 0 43 43"
                  fill="none"
                  className="hidden sm:block absolute -top-3 -right-10"
                  aria-hidden="true"
                >
                  <path
                    d="M8 6h22a7 7 0 017 7v22"
                    stroke="var(--pastel-pink-deep)"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <p className="max-w-xl mx-auto lg:mx-0 text-sm sm:text-base text-[var(--pastel-muted)] leading-relaxed">
                {theme.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <Link
                  href="/mau-thiep"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-pastel-duo-strong px-8 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-[#5C1429]/20 hover:scale-[1.02] transition-all"
                >
                  <span>THỬ NGAY</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/editor/new"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white border border-[var(--pastel-border-pink)] px-6 py-3.5 text-sm font-semibold text-[var(--pastel-pink-deep)] hover:bg-[var(--pastel-pink-soft)] transition-colors"
                >
                  Tự thiết kế ngay
                </Link>
              </div>

              <p className="text-xs sm:text-sm text-[var(--pastel-muted)]">
                Dùng thử {theme.trialDays} ngày. Thanh toán một lần ({theme.proPrice.toLocaleString("vi-VN")}đ) để lưu thiệp vĩnh viễn.
              </p>

              <ol className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 text-xs sm:text-sm font-medium text-[var(--pastel-ink)] pt-1">
                {[
                  { n: 1, label: "Chọn mẫu", bg: "bg-[var(--pastel-pink-deep)]" },
                  { n: 2, label: "Sửa thông tin", bg: "bg-[var(--pastel-pink-deep)]" },
                  { n: 3, label: "Gửi link", bg: "bg-[var(--pastel-pink-deep)]" },
                ].map((s, i) => (
                  <React.Fragment key={s.n}>
                    {i > 0 && <span className="text-[var(--pastel-muted)]">→</span>}
                    <li className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 border border-[var(--pastel-border)]">
                      <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${s.bg} text-[11px] font-bold text-white`}>
                        {s.n}
                      </span>
                      <span>{s.label}</span>
                    </li>
                  </React.Fragment>
                ))}
              </ol>

              <div>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-1 text-sm font-bold text-[var(--pastel-pink-deep)] hover:underline"
                >
                  <span>Xem bảng giá</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 relative flex justify-center">
              <div className="relative w-full max-w-[460px] lg:max-w-[540px]">
                {/* Pastel floating backdrop cards */}
                <div className="absolute -inset-3 rounded-[36px] bg-gradient-to-tr from-[var(--pastel-mint)]/55 to-[var(--pastel-pink)]/55 rotate-2 blur-[1px]" />
                <div className="relative rounded-[32px] bg-white/80 backdrop-blur-md p-3 border border-white shadow-2xl">
                  <img
                    src="/icons/hero-vector-2.webp"
                    alt="Thiệp cưới online Wedding"
                    className="w-full h-auto rounded-[24px] object-contain"
                  />
                  {/* Floating Pastel Stats Pill */}
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-[var(--pastel-mint-soft)] px-2 py-2">
                      <p className="text-sm sm:text-base font-extrabold text-[var(--pastel-mint-deep)]">
                        {templates.length}+
                      </p>
                      <p className="text-[11px] text-[var(--pastel-muted)]">Mẫu thiệp</p>
                    </div>
                    <div className="rounded-2xl bg-[var(--pastel-pink-soft)] px-2 py-2">
                      <p className="text-sm sm:text-base font-extrabold text-[var(--pastel-pink-deep)]">
                        {reviewStats.avg} ★
                      </p>
                      <p className="text-[11px] text-[var(--pastel-muted)]">{reviewStats.total} đánh giá</p>
                    </div>
                    <div className="rounded-2xl bg-[var(--pastel-mint-soft)] px-2 py-2">
                      <p className="text-sm sm:text-base font-extrabold text-[var(--pastel-mint-deep)]">
                        2 phút
                      </p>
                      <p className="text-[11px] text-[var(--pastel-muted)]">Hoàn thành</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. POPULAR TEMPLATES CAROUSEL */}
      <section className="py-12 md:py-16 container mx-auto max-w-7xl px-4 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[var(--pastel-mint-deep)]">
              Bộ sưu tập 2026
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--pastel-ink)] mt-1">
              Mẫu thiệp cưới online được dùng nhiều nhất
            </h2>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollTrack(tplCarouselRef, -1)}
              aria-label="Mẫu trước"
              className="h-10 w-10 rounded-full border border-[var(--pastel-border)] bg-white flex items-center justify-center hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(tplCarouselRef, 1)}
              aria-label="Mẫu tiếp theo"
              className="h-10 w-10 rounded-full border border-[var(--pastel-border)] bg-white flex items-center justify-center hover:bg-[var(--pastel-pink-soft)] cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          ref={tplCarouselRef}
          className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-thin"
        >
          {templates.slice(0, 14).map((t) => (
            <div key={t.id} className="w-[220px] sm:w-[240px] shrink-0 snap-start">
              <TemplateCard item={t} />
            </div>
          ))}
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/mau-thiep"
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--pastel-pink-deep)] bg-white px-7 py-2.5 text-sm font-bold text-[var(--pastel-pink-deep)] hover:bg-[var(--pastel-pink-deep)] hover:text-white transition-all"
          >
            <span>XEM THÊM {templates.length} MẪU THIỆP</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 3. CEREMONY SCREENS SHOWCASE */}
      <section className="py-12 md:py-16 bg-pastel-duo border-y border-[var(--pastel-border)]">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--pastel-ink)]">
              Màn chiếu cho lễ dạm ngõ và tiệc cưới
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[var(--pastel-muted)]">
              Tự sửa trên trình duyệt rồi mở link trình chiếu trên màn hình tại buổi lễ.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-5 sm:p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="aspect-video rounded-2xl overflow-hidden bg-[#1F1A1C] mb-5">
                  <video
                    src="/videos/slide-dam-ngo.mp4"
                    poster="/videos/slide-dam-ngo.webp"
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-pink-soft)] px-3 py-1 text-xs font-bold text-[var(--pastel-pink-deep)]">
                  Slide dạm ngõ (16:9)
                </span>
                <p className="mt-3 text-sm sm:text-base text-[var(--pastel-muted)] leading-relaxed">
                  Chiếu lên tivi trong lễ dạm ngõ, khổ 16:9, các trang tự chuyển. Điền tên, ngày và địa điểm một lần là đổi trên mọi trang.
                </p>
              </div>
              <div className="mt-5">
                <Link
                  href="/slide-cuoi"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--pastel-pink-deep)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
                >
                  <span>Xem mẫu slide</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-5 sm:p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="aspect-video rounded-2xl overflow-hidden bg-[#1F1A1C] mb-5">
                  <video
                    src="/videos/led-sao-bang.mp4"
                    poster="/videos/led-sao-bang.webp"
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-mint-soft)] px-3 py-1 text-xs font-bold text-[var(--pastel-mint-deep)]">
                  Màn LED sao rơi (16:9 · 21:9 · 9:16)
                </span>
                <p className="mt-3 text-sm sm:text-base text-[var(--pastel-muted)] leading-relaxed">
                  Nền chuyển động như sao rơi, sao băng, lụa bay cho màn LED sân khấu tiệc cưới. Chọn tỉ lệ đúng với màn của nhà hàng.
                </p>
              </div>
              <div className="mt-5">
                <Link
                  href="/man-led-dam-cuoi"
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--pastel-pink-deep)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
                >
                  <span>Xem mẫu màn LED</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. ONLINE VS PAPER COMPARISON */}
      <section className="py-14 container mx-auto max-w-7xl px-4 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--pastel-ink)]">
            Thiệp cưới online khác gì thiệp cưới giấy?
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: "/icons/guest-gift.svg",
              title: "Mừng cưới online",
              points: [
                "Gửi mừng cưới từ xa nhanh chóng qua mã QR, tiện lợi và tinh tế.",
                "Mọi lời chúc được lưu giữ trọn vẹn, không lo thất lạc.",
              ],
              accent: "bg-[var(--pastel-pink-soft)] border-[var(--pastel-border-pink)]",
            },
            {
              icon: "/icons/guest-send.svg",
              title: "Xác nhận tham dự",
              points: [
                "Xác nhận tham dự chỉ với vài thao tác đơn giản.",
                "Giúp cô dâu chú rể chuẩn bị chu đáo và đặt bàn chính xác hơn.",
              ],
              accent: "bg-[var(--pastel-mint-soft)] border-[var(--pastel-border)]",
            },
            {
              icon: "/icons/guest-profile.svg",
              title: "Tương tác trực tiếp",
              points: [
                "Gửi lời chúc, xem ảnh & video cưới, ký tên khách mời ngay trên thiệp.",
                "Lưu giữ trọn vẹn kỷ niệm và cảm xúc của ngày trọng đại.",
              ],
              accent: "bg-[var(--pastel-pink-soft)] border-[var(--pastel-border-pink)]",
            },
          ].map((col) => (
            <div
              key={col.title}
              className={`rounded-3xl border p-6 sm:p-7 ${col.accent} shadow-xs hover:shadow-md transition-shadow`}
            >
              <div className="h-14 w-14 rounded-2xl bg-white flex items-center justify-center shadow-xs mb-5">
                <img src={col.icon} alt="" className="h-8 w-8" />
              </div>
              <h3 className="font-heading text-lg font-bold text-[var(--pastel-ink)] mb-3">
                {col.title}
              </h3>
              <ul className="space-y-2 text-sm text-[var(--pastel-muted)] leading-relaxed">
                {col.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--pastel-mint-deep)]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 5. CUSTOMER SHOWCASE */}
      <section className="py-12 md:py-16 bg-white/75 border-y border-[var(--pastel-border)]">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-7">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[var(--pastel-pink-deep)]">
                Cộng đồng Wedding
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--pastel-ink)] mt-1">
                Thiệp cưới online khách hàng đã tạo
              </h2>
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollTrack(cmCarouselRef, -1)}
                aria-label="Thiệp trước"
                className="h-10 w-10 rounded-full border border-[var(--pastel-border)] bg-white flex items-center justify-center hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(cmCarouselRef, 1)}
                aria-label="Thiệp tiếp"
                className="h-10 w-10 rounded-full border border-[var(--pastel-border)] bg-white flex items-center justify-center hover:bg-[var(--pastel-pink-soft)] cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div ref={cmCarouselRef} className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory">
            {community.slice(0, 14).map((c) => (
              <div key={c.id} className="w-[220px] sm:w-[240px] shrink-0 snap-start">
                <CommunityCard item={c} />
              </div>
            ))}
          </div>

          <div className="mt-6 text-center">
            <Link
              href="/thiep-da-tao"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--pastel-mint-deep)] bg-white px-7 py-2.5 text-sm font-bold text-[var(--pastel-mint-deep)] hover:bg-[var(--pastel-mint-deep)] hover:text-white transition-all"
            >
              <span>XEM THÊM {community.length} THIỆP ĐÃ TẠO</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. DONE-FOR-YOU 24H BANNER */}
      <section className="py-12 md:py-16 container mx-auto max-w-7xl px-4 lg:px-8">
        <div className="rounded-3xl bg-[#F6F6F6] border border-[#E5E7EB] p-6 sm:p-10 shadow-sm">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[var(--pastel-pink-deep)] border border-[var(--pastel-border-pink)]">
                <Clock className="w-3.5 h-3.5" />
                Dịch vụ làm thiệp hộ
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--pastel-ink)]">
                Không có thời gian tự làm thiệp?
              </h2>
              <p className="text-sm sm:text-base text-[var(--pastel-muted)] leading-relaxed">
                Gửi ảnh và thông tin cưới cho Wedding, chúng mình làm thiệp giúp bạn trong 24 giờ. Bạn chỉ cần xem và góp ý.
              </p>

              <div className="grid sm:grid-cols-3 gap-3 pt-2">
                {[
                  {
                    n: 1,
                    t: "Nhắn cho Wedding",
                    d: "Gửi ảnh cưới, mẫu thiệp, tên cặp đôi và ngày giờ.",
                  },
                  {
                    n: 2,
                    t: "Nhận thiệp trong 24h",
                    d: "Thiệp hoàn chỉnh nằm ngay trong tài khoản của bạn.",
                  },
                  {
                    n: 3,
                    t: "Xem và góp ý",
                    d: "Đổi mẫu thiệp tối đa 3 lần cho tới khi ưng ý.",
                  },
                ].map((step) => (
                  <div key={step.n} className="rounded-2xl bg-white p-4 border border-[var(--pastel-border)]">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--pastel-pink-deep)] text-xs font-bold text-white mb-2">
                      {step.n}
                    </span>
                    <p className="font-bold text-sm text-[var(--pastel-ink)]">{step.t}</p>
                    <p className="text-xs text-[var(--pastel-muted)] mt-1">{step.d}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-white border border-[var(--pastel-border-pink)] p-6 shadow-md space-y-4">
              <div className="flex items-baseline justify-between border-b border-[var(--pastel-border)] pb-4">
                <span className="text-sm font-medium text-[var(--pastel-muted)]">
                  Phí làm hộ (mua kèm Gói Thiệp cưới)
                </span>
                <span className="text-2xl font-extrabold text-[var(--pastel-pink-deep)]">
                  + {theme.conciergePrice.toLocaleString("vi-VN")}đ
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                <a
                  href="https://zalo.me/688558576919819383"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-2xl bg-[var(--pastel-mint-soft)] px-4 py-3 text-sm font-semibold text-[var(--pastel-ink)] hover:bg-[var(--pastel-mint)]/60 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <img src="/zalo.svg" alt="" className="w-5 h-5" />
                    Chat Zalo gửi ảnh nhanh
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setConciergeOpen(true)}
                  className="flex items-center justify-between rounded-2xl bg-pastel-duo-strong px-4 py-3 text-sm font-bold text-white cursor-pointer hover:opacity-95"
                >
                  <span className="flex items-center gap-2">
                    <Send className="w-4 h-4" />
                    Đặt làm hộ trực tiếp trên web
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  href="/pricing"
                  className="text-center text-xs font-semibold text-[var(--pastel-mint-deep)] hover:underline pt-1"
                >
                  Xem bảng giá chi tiết →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. MANAGEMENT FEATURES */}
      <section className="py-12 md:py-16 container mx-auto max-w-7xl px-4 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--pastel-ink)]">
            Quản lý thiệp cưới chưa bao giờ dễ đến thế!
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: "/icons/ai-edit.svg",
              title: "Tùy biến thiệp theo phong cách của riêng bạn",
              items: [
                "Có sẵn nhiều phong cách thiệp để bạn lựa chọn.",
                "Chỉnh sửa ảnh, nội dung thiệp dễ dàng theo phong cách riêng.",
                "Tự động điền tên khách mời lên thiệp dựa trên danh sách của bạn.",
              ],
            },
            {
              icon: "/icons/ai-3-user.svg",
              title: "Thống kê thông minh",
              items: [
                "Tính năng xác nhận tham dự dễ dàng trên giao diện thiệp.",
                "Dự đoán số lượng người tham dự, giúp chuẩn bị bàn tiệc chính xác.",
              ],
            },
            {
              icon: "/icons/ai-document.svg",
              title: "Gửi thiệp nhanh & chuyên nghiệp",
              items: [
                "Chủ động tạo và gửi link thiệp đích danh đến khách mời.",
                "Đánh dấu trạng thái “Đã mời” theo danh sách.",
                "Thao tác đơn giản, dễ dàng giúp bạn tự chủ động.",
              ],
            },
          ].map((f, idx) => (
            <div
              key={f.title}
              className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 shadow-xs hover:shadow-md transition-all"
            >
              <div
                className={`h-12 w-12 rounded-2xl flex items-center justify-center mb-4 ${
                  idx % 2 === 0 ? "bg-[var(--pastel-mint-soft)]" : "bg-[var(--pastel-pink-soft)]"
                }`}
              >
                <img src={f.icon} alt="" className="h-7 w-7" />
              </div>
              <h3 className="font-heading text-lg font-bold text-[var(--pastel-ink)] mb-3">
                {f.title}
              </h3>
              <ul className="space-y-2 text-sm text-[var(--pastel-muted)]">
                {f.items.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--pastel-pink-deep)] shrink-0" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 8. TESTIMONIALS */}
      <section className="py-12 md:py-16 bg-pastel-duo border-y border-[var(--pastel-border)]">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--pastel-ink)]">
                Khách hàng nói gì về Wedding
              </h2>
              <div className="mt-2 flex items-center gap-3">
                <span className="text-3xl font-extrabold text-[var(--pastel-ink)]">
                  {reviewStats.avg}
                </span>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <span className="text-sm text-[var(--pastel-muted)]">
                  {reviewStats.total} đánh giá từ người đã tạo thiệp
                </span>
              </div>
            </div>

            <Link
              href="/danh-gia"
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[var(--pastel-border)] px-5 py-2.5 text-sm font-semibold text-[var(--pastel-pink-deep)] hover:bg-[var(--pastel-pink-soft)]"
            >
              <span>Xem tất cả {reviewStats.total} đánh giá</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {reviews.slice(0, 6).map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl bg-white border border-[var(--pastel-border)] p-5 shadow-xs flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400 mb-2">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[var(--pastel-ink)] leading-relaxed line-clamp-4">
                    “{rev.content}”
                  </p>
                </div>
                <div className="flex items-center gap-2.5 pt-2 border-t border-[var(--pastel-border)]/50">
                  <div className="h-9 w-9 rounded-full bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)] font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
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
                      Đã đánh giá · {new Date(rev.created_at).toLocaleDateString("vi-VN")}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. EMOTIONAL "WOW" BANNER */}
      <section className="py-12 md:py-16 container mx-auto max-w-5xl px-4">
        <div className="rounded-3xl bg-pastel-duo-strong p-8 sm:p-12 text-center text-white shadow-xl">
          <h2 className="font-heading text-2xl sm:text-4xl font-extrabold">
            Tạo thiệp cưới online &ldquo;WOW&rdquo;
          </h2>
          <p className="mt-3 max-w-2xl mx-auto text-sm sm:text-base text-white/90 leading-relaxed">
            Hãy để khách mời ấn tượng ngay từ bước đầu tiên, khi họ không chỉ nhận một tấm thiệp cưới, mà còn tương tác thông minh như đang trò chuyện với chính cô dâu – chú rể.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/mau-thiep"
              className="rounded-full bg-white px-7 py-3 text-sm font-bold text-[var(--pastel-pink-deep)] shadow-md hover:scale-[1.02] transition-transform"
            >
              Khám phá {templates.length}+ mẫu ngay
            </Link>
            <Link
              href="/editor/new"
              className="rounded-full bg-white/15 border border-white/40 px-7 py-3 text-sm font-bold text-white hover:bg-white/25 transition-colors"
            >
              Mở trình chỉnh sửa
            </Link>
          </div>
        </div>
      </section>

      {/* 10. FAQ ACCORDION */}
      <section className="py-10 container mx-auto max-w-4xl px-4">
        <h2 className="font-heading text-2xl sm:text-3xl font-bold text-center text-[var(--pastel-ink)] mb-8">
          Câu hỏi thường gặp về thiệp cưới online
        </h2>
        <div className="space-y-3">
          {faqs.slice(0, faqLimit).map((f) => (
            <details
              key={f.id}
              className="group rounded-2xl bg-white border border-[var(--pastel-border)] px-5 py-4 shadow-2xs"
            >
              <summary className="cursor-pointer font-semibold text-sm sm:text-base text-[var(--pastel-ink)] flex items-center justify-between gap-4 list-none">
                <span>{f.question}</span>
                <span className="text-[var(--pastel-pink-deep)] font-bold group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-[var(--pastel-muted)] leading-relaxed whitespace-pre-line">
                {f.answer}
              </p>
            </details>
          ))}
        </div>
        {faqLimit < faqs.length && (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => setFaqLimit(faqs.length)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pastel-border)] bg-white px-5 py-2 text-xs font-semibold text-[var(--pastel-mint-deep)] hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
            >
              Xem thêm {faqs.length - faqLimit} câu hỏi ↓
            </button>
          </div>
        )}
      </section>

      {/* 11. FREE WEDDING TOOLS */}
      <section className="py-12 md:py-16 container mx-auto max-w-7xl px-4 lg:px-8">
        <div className="text-center mb-8">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--pastel-ink)]">
            Công cụ cưới miễn phí
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              href: "/checklist-chuan-bi-dam-cuoi",
              icon: CheckSquare,
              title: "Checklist chuẩn bị đám cưới",
              desc: "Những việc cần làm từ 6 tháng đến 1 ngày trước cưới: đánh dấu việc đã xong, theo dõi tiến độ từng giai đoạn.",
              btn: "bg-[var(--pastel-pink-deep)]",
            },
            {
              href: "/du-tru-chi-phi-dam-cuoi",
              icon: Wallet,
              title: "Bảng dự trù chi phí đám cưới",
              desc: "Ghi ngân sách dự kiến và chi phí thực tế cho dạm ngõ, ăn hỏi, chụp ảnh, tiệc cưới: tự cộng tổng, báo còn dư hay vượt.",
              btn: "bg-[var(--pastel-pink-deep)]",
            },
            {
              href: "/xem-ngay-cuoi",
              icon: CalendarHeart,
              title: "Xem ngày cưới hợp tuổi",
              desc: "Nhập ngày sinh cô dâu chú rể để xem Kim Lâu, ngày Hoàng Đạo không xung tuổi và giờ tốt cho cưới, ăn hỏi, dạm ngõ.",
              btn: "bg-[var(--pastel-pink-deep)]",
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.href}
                className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 shadow-xs flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-pastel-duo text-[var(--pastel-ink)] mb-4">
                    <Icon className="w-6 h-6 text-[var(--pastel-pink-deep)]" />
                  </span>
                  <h3 className="font-heading text-lg font-bold text-[var(--pastel-ink)] mb-2">
                    {tool.title}
                  </h3>
                  <p className="text-sm text-[var(--pastel-muted)] leading-relaxed">{tool.desc}</p>
                </div>
                <Link
                  href={tool.href}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-full ${tool.btn} px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90`}
                >
                  <span>Dùng ngay</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* 12. BLOG CAROUSEL */}
      <section className="py-12 container mx-auto max-w-7xl px-4 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[var(--pastel-ink)]">
            Bài viết &amp; Hướng dẫn
          </h2>
          <Link
            href="/blogs"
            className="text-sm font-bold text-[var(--pastel-pink-deep)] hover:underline"
          >
            XEM THÊM ({blogs.length}) →
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {visibleBlogs.map((b) => (
            <Link
              key={b.slug}
              href={`/blogs/${b.category}/${b.slug}`}
              className="group rounded-3xl bg-white border border-[var(--pastel-border)] overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <div className="aspect-[16/9] bg-pastel-duo overflow-hidden">
                <img
                  src={b.cover_image}
                  alt={b.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <span className="inline-block rounded-full bg-[var(--pastel-mint-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--pastel-mint-deep)] mb-2">
                    {b.category === "huong-dan" ? "Hướng dẫn" : "Kinh nghiệm cưới"}
                  </span>
                  <h3 className="font-bold text-base text-[var(--pastel-ink)] group-hover:text-[var(--pastel-pink-deep)] line-clamp-2">
                    {b.title}
                  </h3>
                </div>
                <p className="text-xs text-[var(--pastel-muted)] line-clamp-2">{b.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2">
          {Array.from({ length: totalBlogPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setBlogPage(idx)}
              aria-label={`Trang bài viết ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                idx === blogPage
                  ? "w-7 bg-[var(--pastel-pink-deep)]"
                  : "w-2.5 bg-[var(--pastel-border)] hover:bg-[var(--pastel-mint)]"
              }`}
            />
          ))}
        </div>
      </section>

      {/* Concierge Modal */}
      {conciergeOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[var(--pastel-border)] shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">
                Đặt làm thiệp hộ 24h (+{theme.conciergePrice.toLocaleString("vi-VN")}đ)
              </h3>
              <button
                type="button"
                onClick={() => {
                  setConciergeOpen(false);
                  setConciergeDone(null);
                }}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {conciergeDone ? (
              <div className="rounded-2xl bg-[var(--pastel-mint-soft)] border border-[var(--pastel-mint)] p-4 text-sm text-[var(--pastel-ink)] space-y-2">
                <p className="font-bold text-[var(--pastel-mint-deep)]">Gửi yêu cầu thành công!</p>
                <p>{conciergeDone}</p>
              </div>
            ) : (
              <form onSubmit={submitConcierge} className="space-y-3">
                {conciergeError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                    {conciergeError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-[var(--pastel-ink)] mb-1">
                    Tên cô dâu &amp; chú rể *
                  </label>
                  <input
                    required
                    value={conciergeForm.name}
                    onChange={(e) => setConciergeForm({ ...conciergeForm, name: e.target.value })}
                    placeholder="VD: Minh Khang & Bảo Ngọc"
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--pastel-pink-deep)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--pastel-ink)] mb-1">
                    Số điện thoại / Zalo *
                  </label>
                  <input
                    required
                    value={conciergeForm.phone}
                    onChange={(e) => setConciergeForm({ ...conciergeForm, phone: e.target.value })}
                    placeholder="0912345678"
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--pastel-pink-deep)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--pastel-ink)] mb-1">
                    Mẫu thiệp hoặc ghi chú thêm
                  </label>
                  <textarea
                    rows={3}
                    value={conciergeForm.note}
                    onChange={(e) => setConciergeForm({ ...conciergeForm, note: e.target.value })}
                    placeholder="VD: Thích mẫu Hẹn Thề phong cách cổ điển, tiệc ngày 20/12..."
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--pastel-pink-deep)]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-full bg-pastel-duo-strong py-3 text-sm font-bold text-white shadow-md cursor-pointer"
                >
                  Gửi yêu cầu làm thiệp
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
