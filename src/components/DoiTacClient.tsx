"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Globe, Lock, Users, ArrowRight, Gift, Percent, BadgeCheck } from "lucide-react";

export function DoiTacClient() {
  const [form, setForm] = useState({
    studio_name: "",
    phone: "",
    email: "",
    business_type: "Studio ảnh cưới",
    note: "",
  });
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    try {
      const res = await fetch("/api/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubmitError(data.error || "Không thể gửi đăng ký, vui lòng kiểm tra lại thông tin.");
        return;
      }
      setSubmitted(
        "Đã ghi nhận đăng ký đối tác! Wedding sẽ liên hệ mở tài khoản & cấp mã kích hoạt trong ngày."
      );
      setForm({ studio_name: "", phone: "", email: "", business_type: "Studio ảnh cưới", note: "" });
    } catch {
      setSubmitError("Lỗi kết nối máy chủ.");
    }
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-10 space-y-14">
      <nav className="text-xs text-[var(--pastel-muted)] flex items-center gap-2">
        <Link href="/" className="hover:text-[var(--pastel-pink-deep)]">Trang chủ</Link>
        <span>›</span>
        <span className="text-[var(--pastel-ink)] font-medium">Đối tác cưới</span>
      </nav>

      {/* Hero */}
      <section className="grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <span className="inline-block rounded-full bg-[var(--pastel-mint-soft)] px-3.5 py-1 text-xs font-bold text-[var(--pastel-mint-deep)]">
            Chương trình Đối tác cưới
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--pastel-ink)] leading-tight">
            Tặng khách thiệp cưới online{" "}
            <span className="text-pastel-gradient">mang tên Studio của bạn</span>
          </h1>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            {["Studio ảnh cưới", "Wedding planner", "Nhà hàng tiệc cưới"].map((b) => (
              <span
                key={b}
                className="rounded-full bg-[var(--pastel-pink-soft)] px-3.5 py-1.5 text-[var(--pastel-pink-deep)] border border-[var(--pastel-border-pink)]"
              >
                {b}
              </span>
            ))}
          </div>
          <ul className="grid sm:grid-cols-2 gap-2.5 text-sm text-[var(--pastel-muted)]">
            {[
              "Không phí tham gia",
              "Không cam kết số lượng",
              "Mua bao nhiêu trả bấy nhiêu",
              "Thiết kế tính năng theo yêu cầu",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--pastel-mint-deep)] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <a
            href="#dang-ky"
            className="inline-flex items-center gap-2 rounded-full bg-pastel-duo-strong px-6 py-3 text-sm font-bold text-white shadow-md"
          >
            <span>Đăng ký làm đối tác</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="lg:col-span-5">
          <div className="relative rounded-3xl bg-pastel-duo border border-[var(--pastel-border)] p-6 shadow-md space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-mono text-xs shadow-sm border border-[var(--pastel-border)]">
              <Lock className="w-3.5 h-3.5 text-[var(--pastel-mint-deep)]" />
              <span>
                <strong className="text-[var(--pastel-pink-deep)]">tenstudio</strong>.weddingplan.dpdns.org/s/an-binh
              </span>
            </div>
            <div className="rounded-2xl bg-white p-5 border border-[var(--pastel-border)] space-y-2">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-full bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)] flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[var(--pastel-ink)]">Hàng trăm khách mời</p>
                  <p className="text-xs text-[var(--pastel-muted)]">Thấy tên studio của bạn trên link thiệp</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Activation Code Models */}
      <section className="space-y-5">
        <h2 className="font-heading text-2xl font-bold text-[var(--pastel-ink)]">
          Ba loại mã kích hoạt
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            {
              icon: Gift,
              title: "Tặng trọn gói",
              desc: "Cặp đôi nhập mã đối tác là kích hoạt thiệp vĩnh viễn miễn phí 100%.",
            },
            {
              icon: Percent,
              title: "Giảm giá ưu đãi",
              desc: "Voucher giảm trực tiếp theo phần trăm hoặc số tiền cố định cho khách studio.",
            },
            {
              icon: BadgeCheck,
              title: "Giá chốt đối tác",
              desc: "Đồng giá ưu đãi riêng dành cho khách hàng đặt lịch tại nhà hàng / planner.",
            },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.title}
                className="rounded-2xl border border-dashed border-[var(--pastel-pink-deep)]/45 bg-white p-5 space-y-2"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)]">
                  <Icon className="w-5 h-5" />
                </span>
                <h3 className="font-bold text-base text-[var(--pastel-ink)]">{c.title}</h3>
                <p className="text-xs text-[var(--pastel-muted)] leading-relaxed">{c.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Benefits */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Globe, t: "Link mang tên Studio", d: "tenstudio.weddingplan.dpdns.org chuyên nghiệp tăng nhận diện thương hiệu." },
          { icon: Gift, t: "Quà tặng giá trị cao", d: "Tăng tỷ lệ chốt hợp đồng chụp ảnh / tiệc cưới." },
          { icon: Users, t: "Quản lý mã chủ động", d: "Xem lượt kích hoạt và theo dõi khách đã dùng mã." },
          { icon: BadgeCheck, t: "Hỗ trợ ưu tiên", d: "Có đội ngũ Wedding hỗ trợ thiết kế khi mùa cưới cao điểm." },
        ].map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.t} className="rounded-2xl bg-white border border-[var(--pastel-border)] p-5">
              <Icon className="w-6 h-6 text-[var(--pastel-mint-deep)] mb-3" />
              <h3 className="font-bold text-sm text-[var(--pastel-ink)]">{b.t}</h3>
              <p className="text-xs text-[var(--pastel-muted)] mt-1">{b.d}</p>
            </div>
          );
        })}
      </section>

      {/* Registration Form */}
      <section
        id="dang-ky"
        className="rounded-3xl bg-pastel-duo-strong p-6 sm:p-10 text-white shadow-xl grid lg:grid-cols-12 gap-8 items-center"
      >
        <div className="lg:col-span-6 space-y-3">
          <h2 className="font-heading text-2xl sm:text-3xl font-extrabold">
            Đăng ký trong một phút
          </h2>
          <p className="text-sm text-white/90 leading-relaxed">
            Để lại thông tin Studio / Wedding Planner của bạn, đội ngũ Wedding sẽ liên hệ tư vấn và mở tài khoản đối tác ngay trong ngày.
          </p>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white p-6 text-[var(--pastel-ink)]">
          {submitted ? (
            <div className="rounded-2xl bg-[var(--pastel-mint-soft)] p-5 text-sm font-medium text-[var(--pastel-mint-deep)]">
              {submitted}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              {submitError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                  {submitError}
                </div>
              )}
              <input
                required
                value={form.studio_name}
                onChange={(e) => setForm({ ...form, studio_name: e.target.value })}
                placeholder="Tên Studio / Wedding Planner / Nhà hàng *"
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Số điện thoại / Zalo *"
                  className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
                />
                <select
                  value={form.business_type}
                  onChange={(e) => setForm({ ...form, business_type: e.target.value })}
                  className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm bg-white"
                >
                  <option>Studio ảnh cưới</option>
                  <option>Wedding planner</option>
                  <option>Nhà hàng tiệc cưới</option>
                  <option>Áo cưới / Makeup</option>
                </select>
              </div>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Email liên hệ"
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-pastel-duo-strong py-3 text-sm font-bold text-white cursor-pointer"
              >
                Gửi đăng ký đối tác
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
