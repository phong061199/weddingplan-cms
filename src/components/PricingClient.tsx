"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Sparkles, Tag, Star, X, QrCode, ArrowRight } from "lucide-react";
import type { PricingPlanItem } from "@/lib/types";
import type { PastelThemeConfig } from "@/lib/theme";

export function PricingClient({
  plans,
  theme,
  reviewStats,
}: {
  plans: PricingPlanItem[];
  theme: PastelThemeConfig;
  reviewStats: { total: number; avg: number };
}) {
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    kind: string;
    discount_amount: number;
    partner_name: string;
  } | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);

  const [checkoutPlan, setCheckoutPlan] = useState<PricingPlanItem | null>(null);
  const [conciergeAddon, setConciergeAddon] = useState(false);
  const [orderForm, setOrderForm] = useState({ name: "", phone: "", email: "" });
  const [orderError, setOrderError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderResult, setOrderResult] = useState<{ id: string; amount: number } | null>(null);

  const trialPlan = plans.find((p) => p.code === "trial");
  const proPlan = plans.find((p) => p.code === "thiep_pro");
  const productPlans = plans.filter((p) => p.code === "slide_pro" || p.code === "led_pro");
  const partnerPlan = plans.find((p) => p.code === "partner");

  const applyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoMsg(null);
    const res = await fetch(`/api/promos?code=${encodeURIComponent(promoInput.trim())}`);
    const data = await res.json();
    if (!res.ok || !data.valid) {
      setAppliedPromo(null);
      setPromoMsg(data.message || "Mã ưu đãi không hợp lệ.");
    } else {
      setAppliedPromo(data.promo);
      setPromoMsg(
        data.promo.kind === "activation"
          ? `Áp dụng mã kích hoạt đối tác ${data.promo.code} thành công (0đ)!`
          : `Giảm ${data.promo.discount_amount.toLocaleString("vi-VN")}đ từ ${data.promo.partner_name}!`
      );
    }
  };

  const getEffectivePrice = (plan: PricingPlanItem) => {
    const base = plan.sale_price || plan.price || 0;
    if (base === 0) return 0;
    if (!appliedPromo) return base;
    if (appliedPromo.kind === "activation") return 0;
    return Math.max(0, base - appliedPromo.discount_amount);
  };

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan || submittingOrder) return;
    setOrderError(null);
    setSubmittingOrder(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: orderForm.name,
          customer_phone: orderForm.phone,
          customer_email: orderForm.email,
          plan_code: checkoutPlan.code,
          promo_code: appliedPromo?.code || "",
          concierge_addon: conciergeAddon,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setOrderError(data.error || "Không thể tạo đơn hàng, vui lòng thử lại.");
        return;
      }
      setOrderResult({ id: data.id, amount: data.amount });
    } catch {
      setOrderError("Lỗi kết nối máy chủ, vui lòng thử lại.");
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-10 sm:py-14 space-y-12">
      {/* Header & Promo Box */}
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-pink-soft)] px-4 py-1 text-xs font-bold text-[var(--pastel-pink-deep)] border border-[var(--pastel-border-pink)]">
          <Sparkles className="w-3.5 h-3.5 text-[var(--pastel-mint-deep)]" />
          Dùng thử miễn phí · Trả phí một lần dùng vĩnh viễn
        </span>
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--pastel-ink)]">
          Tạo thiệp cưới cùng Wedding
        </h1>
        <p className="text-sm sm:text-base text-[var(--pastel-muted)]">
          Biến đám cưới của bạn trở nên độc đáo hơn cùng những tính năng thiết kế thiệp cưới siêu hấp dẫn từ Wedding.
        </p>

        <form onSubmit={applyPromo} className="mt-4 flex flex-wrap sm:flex-nowrap max-w-lg mx-auto gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Tag className="w-4 h-4 text-[var(--pastel-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={promoInput}
              onChange={(e) => {
                setPromoInput(e.target.value);
                if (promoMsg) setPromoMsg(null);
              }}
              placeholder="Nhập mã ưu đãi (VD: PASTEL50)"
              className="w-full rounded-full border border-[var(--pastel-border)] bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[var(--pastel-pink-deep)]"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-[var(--pastel-pink-deep)] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 cursor-pointer shrink-0"
          >
            Áp dụng
          </button>
          {appliedPromo && (
            <button
              type="button"
              onClick={() => {
                setAppliedPromo(null);
                setPromoInput("");
                setPromoMsg(null);
              }}
              className="rounded-full border border-[var(--pastel-border)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--pastel-muted)] hover:text-rose-600 cursor-pointer shrink-0"
            >
              Bỏ mã
            </button>
          )}
        </form>
        {promoMsg && (
          <p
            className={`text-xs font-semibold ${
              appliedPromo ? "text-[var(--pastel-mint-deep)]" : "text-rose-600"
            }`}
          >
            {promoMsg}
          </p>
        )}
      </div>

      {/* Main Comparison Cards */}
      <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
        {trialPlan && (
          <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 sm:p-8 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="rounded-full bg-[var(--pastel-mint-soft)] px-3 py-1 text-xs font-bold text-[var(--pastel-mint-deep)]">
                  Dùng thử
                </span>
                <span className="text-xs text-[var(--pastel-muted)]">{trialPlan.duration}</span>
              </div>
              <h2 className="font-heading text-2xl font-bold text-[var(--pastel-ink)]">
                {trialPlan.name}
              </h2>
              <p className="text-sm text-[var(--pastel-muted)] mt-1">{trialPlan.description}</p>
              <p className="text-4xl font-extrabold text-[var(--pastel-mint-deep)] my-5">0đ</p>

              <ul className="space-y-3 text-sm border-t border-[var(--pastel-border)] pt-5">
                {trialPlan.specs.map((s) => (
                  <li key={s.label} className="flex items-center justify-between gap-3">
                    <span className="text-[var(--pastel-muted)]">{s.label}</span>
                    <span className={`font-semibold ${s.highlight ? "text-[var(--pastel-pink-deep)]" : "text-[var(--pastel-ink)]"}`}>
                      {s.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/mau-thiep"
              className="mt-7 w-full inline-flex items-center justify-center rounded-full border-2 border-[var(--pastel-mint-deep)] py-3 text-sm font-bold text-[var(--pastel-mint-deep)] hover:bg-[var(--pastel-mint-deep)] hover:text-white transition-all"
            >
              Dùng thử ngay miễn phí
            </Link>
          </div>
        )}

        {proPlan && (
          <div className="relative rounded-3xl bg-gradient-to-b from-white to-[#F6F6F6] border-2 border-[var(--pastel-pink-deep)] p-6 sm:p-8 shadow-xl flex flex-col justify-between">
            <span className="absolute -top-3.5 right-6 rounded-full bg-pastel-duo-strong px-4 py-1 text-xs font-bold text-white shadow-md">
              Khuyên dùng
            </span>
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="rounded-full bg-[var(--pastel-pink-soft)] px-3 py-1 text-xs font-bold text-[var(--pastel-pink-deep)]">
                  Thanh toán 1 lần
                </span>
                <span className="text-xs font-semibold text-[var(--pastel-mint-deep)]">
                  Thời hạn: {proPlan.duration}
                </span>
              </div>
              <h2 className="font-heading text-2xl font-bold text-[var(--pastel-ink)]">
                {proPlan.name}
              </h2>
              <p className="text-sm text-[var(--pastel-muted)] mt-1">{proPlan.description}</p>

              <div className="my-5 flex items-baseline gap-3">
                <span className="text-4xl font-extrabold text-[var(--pastel-pink-deep)]">
                  {getEffectivePrice(proPlan).toLocaleString("vi-VN")}đ
                </span>
                {appliedPromo && getEffectivePrice(proPlan) < (proPlan.sale_price || 250000) && (
                  <span className="text-base line-through text-[var(--pastel-muted)]">
                    {(proPlan.sale_price || 250000).toLocaleString("vi-VN")}đ
                  </span>
                )}
              </div>

              <ul className="space-y-3 text-sm border-t border-[var(--pastel-border-pink)] pt-5">
                {proPlan.specs.map((s) => (
                  <li key={s.label} className="flex items-center justify-between gap-3">
                    <span className="text-[var(--pastel-muted)]">{s.label}</span>
                    <span className={`font-semibold ${s.highlight ? "text-[var(--pastel-mint-deep)]" : "text-[var(--pastel-ink)]"}`}>
                      {s.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => {
                setConciergeAddon(false);
                setOrderError(null);
                setCheckoutPlan(proPlan);
                setOrderResult(null);
              }}
              className="mt-7 w-full rounded-full bg-pastel-duo-strong py-3.5 text-sm font-bold text-white shadow-lg hover:opacity-95 cursor-pointer"
            >
              Thanh toán &amp; Kích hoạt vĩnh viễn
            </button>
          </div>
        )}
      </div>

      {/* Add-on Products: Slide & LED + Partner */}
      <div className="grid md:grid-cols-3 gap-6">
        {productPlans.map((pl) => (
          <div
            key={pl.id}
            className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 shadow-xs flex flex-col justify-between"
          >
            <div>
              <span className="inline-block rounded-full bg-[var(--pastel-mint-soft)] px-3 py-1 text-[11px] font-bold text-[var(--pastel-mint-deep)] mb-3">
                {pl.badge}
              </span>
              <h3 className="font-heading text-xl font-bold text-[var(--pastel-ink)]">{pl.name}</h3>
              <p className="text-xs text-[var(--pastel-muted)] mt-1">{pl.description}</p>
              <div className="my-4 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-[var(--pastel-pink-deep)]">
                  {getEffectivePrice(pl).toLocaleString("vi-VN")}đ
                </span>
                <span className="text-xs text-[var(--pastel-muted)]">/ {pl.duration}</span>
              </div>
              <ul className="space-y-2 text-xs text-[var(--pastel-muted)]">
                {pl.specs.slice(0, 5).map((s) => (
                  <li key={s.label} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[var(--pastel-mint-deep)] shrink-0" />
                    <span>
                      {s.label}: <strong className="text-[var(--pastel-ink)]">{s.value}</strong>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => {
                setConciergeAddon(false);
                setOrderError(null);
                setCheckoutPlan(pl);
                setOrderResult(null);
              }}
              className="mt-5 w-full rounded-full border border-[var(--pastel-mint-deep)] py-2.5 text-xs font-bold text-[var(--pastel-mint-deep)] hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
            >
              Chọn gói này
            </button>
          </div>
        ))}

        {partnerPlan && (
          <div className="rounded-3xl bg-pastel-duo border border-[var(--pastel-border)] p-6 shadow-xs flex flex-col justify-between">
            <div>
              <span className="inline-block rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[var(--pastel-pink-deep)] mb-3">
                Studio / Wedding Planner
              </span>
              <h3 className="font-heading text-xl font-bold text-[var(--pastel-ink)]">
                {partnerPlan.name}
              </h3>
              <p className="text-xs text-[var(--pastel-muted)] mt-1">{partnerPlan.description}</p>
              <p className="text-2xl font-extrabold text-[var(--pastel-mint-deep)] my-4">
                Liên hệ giá sỉ
              </p>
              <ul className="space-y-2 text-xs text-[var(--pastel-ink)]">
                {partnerPlan.specs.map((s) => (
                  <li key={s.label} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[var(--pastel-pink-deep)] shrink-0" />
                    <span>{s.label}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href="/doi-tac"
              className="mt-5 w-full inline-flex items-center justify-center gap-1 rounded-full bg-[var(--pastel-ink)] py-2.5 text-xs font-bold text-white hover:opacity-90"
            >
              <span>Đăng ký đối tác</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Concierge Add-on Box */}
      <div
        id="lam-ho"
        className="rounded-3xl bg-white border border-[var(--pastel-border-pink)] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm"
      >
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--pastel-pink-deep)]">
            Tiện ích bổ sung
          </span>
          <h3 className="font-heading text-xl sm:text-2xl font-bold text-[var(--pastel-ink)] mt-1">
            Bạn không có thời gian tự làm? (+{theme.conciergePrice.toLocaleString("vi-VN")}đ)
          </h3>
          <p className="text-sm text-[var(--pastel-muted)] mt-1.5 max-w-2xl">
            Gửi ảnh và thông tin cưới cho Wedding, đội ngũ thiết kế sẽ hoàn thiện thiệp cưới cho bạn trong vòng 24 giờ, hỗ trợ đổi mẫu tối đa 3 lần.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (proPlan) {
              setConciergeAddon(true);
              setCheckoutPlan(proPlan);
              setOrderResult(null);
            }
          }}
          className="shrink-0 rounded-full bg-[var(--pastel-pink-deep)] px-6 py-3 text-sm font-bold text-white hover:opacity-95 cursor-pointer"
        >
          Đặt gói + Làm hộ 24h
        </button>
      </div>

      {/* Review strip */}
      <div className="text-center">
        <Link
          href="/danh-gia"
          className="inline-flex items-center gap-2.5 rounded-full bg-white border border-[var(--pastel-border)] px-6 py-3 text-sm shadow-xs hover:border-[var(--pastel-pink-deep)]"
        >
          <span className="flex items-center gap-0.5 text-amber-400">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="w-4 h-4 fill-current" />
            ))}
          </span>
          <span className="font-bold text-[var(--pastel-ink)]">{reviewStats.avg} / 5</span>
          <span className="text-[var(--pastel-muted)]">từ {reviewStats.total} khách hàng đã tạo thiệp</span>
        </Link>
      </div>

      {/* Checkout Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[var(--pastel-border)] shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">
                Đăng ký {checkoutPlan.name}
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {orderResult ? (
              <div className="space-y-4 text-center">
                <div className="rounded-2xl bg-[var(--pastel-mint-soft)] p-4 text-sm text-[var(--pastel-ink)]">
                  <p className="font-bold text-[var(--pastel-mint-deep)] mb-1">
                    Đã tạo đơn hàng {orderResult.id}
                  </p>
                  <p>
                    Số tiền thanh toán:{" "}
                    <strong className="text-[var(--pastel-pink-deep)]">
                      {orderResult.amount.toLocaleString("vi-VN")}đ
                    </strong>
                  </p>
                </div>
                {orderResult.amount > 0 && (
                  <div className="rounded-2xl border border-[var(--pastel-border)] p-4 inline-block">
                    <img
                      src="/qr-presets/qr-mau.png"
                      alt="Mã QR thanh toán"
                      className="w-40 h-40 mx-auto object-contain"
                    />
                    <p className="text-xs text-[var(--pastel-muted)] mt-2 flex items-center justify-center gap-1">
                      <QrCode className="w-3.5 h-3.5" />
                      Nội dung CK: {orderResult.id}
                    </p>
                  </div>
                )}
                <p className="text-xs text-[var(--pastel-muted)]">
                  Hệ thống sẽ tự động đối soát hoặc đội ngũ CSKH sẽ xác nhận đơn hàng trong ít phút.
                </p>
              </div>
            ) : (
              <form onSubmit={submitOrder} className="space-y-3">
                {orderError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                    {orderError}
                  </div>
                )}
                <div className="rounded-2xl bg-pastel-duo p-3.5 text-sm flex items-center justify-between">
                  <span>Tạm tính:</span>
                  <span className="font-extrabold text-[var(--pastel-pink-deep)]">
                    {(
                      getEffectivePrice(checkoutPlan) + (conciergeAddon ? theme.conciergePrice : 0)
                    ).toLocaleString("vi-VN")}
                    đ
                  </span>
                </div>
                <label className="flex items-center gap-2 text-xs text-[var(--pastel-ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={conciergeAddon}
                    onChange={(e) => setConciergeAddon(e.target.checked)}
                    className="accent-[var(--pastel-pink-deep)] h-4 w-4"
                  />
                  <span>Thêm dịch vụ làm thiệp hộ trong 24h (+{theme.conciergePrice.toLocaleString("vi-VN")}đ)</span>
                </label>
                <input
                  required
                  value={orderForm.name}
                  onChange={(e) => setOrderForm({ ...orderForm, name: e.target.value })}
                  placeholder="Tên cô dâu / chú rể *"
                  className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
                />
                <input
                  required
                  value={orderForm.phone}
                  onChange={(e) => setOrderForm({ ...orderForm, phone: e.target.value })}
                  placeholder="Số điện thoại / Zalo *"
                  className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
                />
                <input
                  type="email"
                  value={orderForm.email}
                  onChange={(e) => setOrderForm({ ...orderForm, email: e.target.value })}
                  placeholder="Email nhận hóa đơn (tuỳ chọn)"
                  className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-full bg-pastel-duo-strong py-3 text-sm font-bold text-white cursor-pointer"
                >
                  Xác nhận đặt gói
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
