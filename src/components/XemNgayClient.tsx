"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarHeart, Star, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  CHI,
  CHI_SLUGS,
  checkKimLau,
  checkTamTai,
  convertSolar2Lunar,
  getMonthAuspiciousDays,
  getYearCanChi,
} from "@/lib/lunar";

export function XemNgayClient({
  initialMonth,
  initialZodiac,
}: {
  initialMonth?: { year: number; month: number };
  initialZodiac?: { slug: string; label: string; sampleYear: number };
}) {
  const [brideDob, setBrideDob] = useState(
    initialZodiac ? `${initialZodiac.sampleYear}-06-15` : "1999-06-15"
  );
  const [groomDob, setGroomDob] = useState("1997-09-20");
  const [ceremony, setCeremony] = useState<"cuoi" | "an-hoi" | "dam-ngo">("cuoi");
  const [startMonth, setStartMonth] = useState(
    initialMonth
      ? `${initialMonth.year}-${String(Math.min(12, Math.max(1, initialMonth.month))).padStart(2, "0")}`
      : "2026-12"
  );
  const [monthsSpan, setMonthsSpan] = useState(3);
  const [weekendOnly, setWeekendOnly] = useState(false);

  const analysis = useMemo(() => {
    const [rawBy, rawBm, rawBd] = brideDob.split("-").map(Number);
    const [rawGy, rawGm, rawGd] = groomDob.split("-").map(Number);
    const [rawTy, rawTm] = startMonth.split("-").map(Number);

    const by = Number.isInteger(rawBy) && rawBy >= 1940 && rawBy <= 2020 ? rawBy : 1999;
    const bm = Number.isInteger(rawBm) && rawBm >= 1 && rawBm <= 12 ? rawBm : 6;
    const bd = Number.isInteger(rawBd) && rawBd >= 1 && rawBd <= 31 ? rawBd : 15;
    const gy = Number.isInteger(rawGy) && rawGy >= 1940 && rawGy <= 2020 ? rawGy : 1997;
    const gm = Number.isInteger(rawGm) && rawGm >= 1 && rawGm <= 12 ? rawGm : 9;
    const gd = Number.isInteger(rawGd) && rawGd >= 1 && rawGd <= 31 ? rawGd : 20;
    const ty = Number.isInteger(rawTy) && rawTy >= 1900 && rawTy <= 2100 ? rawTy : 2026;
    const tm = Number.isInteger(rawTm) && rawTm >= 1 && rawTm <= 12 ? rawTm : 12;

    const brideLunar = convertSolar2Lunar(bd, bm, by);
    const groomLunar = convertSolar2Lunar(gd, gm, gy);

    const brideAge = getYearCanChi(brideLunar.year);
    const groomAge = getYearCanChi(groomLunar.year);
    const targetYear = getYearCanChi(ty);

    const kimLau = checkKimLau(brideLunar.year, ty);
    const groomTamTai = checkTamTai(groomAge.chiIdx, targetYear.chiIdx);
    const brideTamTai = checkTamTai(brideAge.chiIdx, targetYear.chiIdx);

    const months: Array<{ label: string; days: ReturnType<typeof getMonthAuspiciousDays> }> = [];
    for (let i = 0; i < monthsSpan; i++) {
      const mTotal = (tm - 1) + i;
      const y = ty + Math.floor(mTotal / 12);
      const m = (mTotal % 12) + 1;
      const days = getMonthAuspiciousDays(y, m, {
        brideChiIdx: brideAge.chiIdx,
        groomChiIdx: groomAge.chiIdx,
        weekendOnly,
      });
      months.push({ label: `Tháng ${m}/${y}`, days });
    }

    return { brideAge, groomAge, targetYear, kimLau, groomTamTai, brideTamTai, months };
  }, [brideDob, groomDob, startMonth, monthsSpan, weekendOnly]);

  const upcomingLinks = [
    "2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05",
    "2027-06", "2027-07", "2027-08", "2027-09", "2027-10", "2027-11", "2027-12",
  ];

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 space-y-8">
      <nav className="text-xs text-[var(--pastel-muted)] flex items-center gap-2">
        <Link href="/" className="hover:text-[var(--pastel-pink-deep)]">Trang chủ</Link>
        <span>›</span>
        <span className="text-[var(--pastel-ink)] font-medium">Xem ngày cưới hợp tuổi</span>
      </nav>

      <header className="text-center space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-mint-soft)] px-3.5 py-1 text-xs font-bold text-[var(--pastel-mint-deep)]">
          <CalendarHeart className="w-3.5 h-3.5 text-[var(--pastel-pink-deep)]" />
          Thuật toán âm lịch Hồ Ngọc Đức (UTC+7)
        </span>
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--pastel-ink)]">
          {initialZodiac
            ? `Xem ngày cưới đẹp cho tuổi ${initialZodiac.label} 2026 – 2027`
            : "Xem ngày cưới hợp tuổi 2026 – 2027"}
        </h1>
        <p className="text-sm sm:text-base text-[var(--pastel-muted)] max-w-2xl mx-auto">
          Nhập ngày sinh của cô dâu và chú rể để xem Kim Lâu, Tam Tai và lọc các ngày Hoàng Đạo không xung tuổi cho lễ cưới, lễ ăn hỏi hoặc lễ dạm ngõ.
        </p>
      </header>

      {/* Calculator Panel */}
      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "cuoi", label: "Lễ cưới (Thành hôn / Vu quy)" },
            { id: "an-hoi", label: "Lễ ăn hỏi" },
            { id: "dam-ngo", label: "Lễ dạm ngõ" },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCeremony(c.id as typeof ceremony)}
              className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                ceremony === c.id
                  ? "bg-pastel-duo-strong text-white shadow-sm"
                  : "bg-[var(--pastel-mint-soft)]/50 text-[var(--pastel-ink)] hover:bg-[var(--pastel-pink-soft)]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-[var(--pastel-pink-deep)] mb-1.5">
              Ngày sinh Cô dâu (Dương lịch)
            </label>
            <input
              type="date"
              value={brideDob}
              onChange={(e) => setBrideDob(e.target.value)}
              className="w-full rounded-xl border border-[var(--pastel-border-pink)] px-3 py-2.5 text-sm"
            />
            <p className="text-[11px] text-[var(--pastel-muted)] mt-1">
              Tuổi âm: <strong>{analysis.brideAge.label}</strong>
            </p>
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--pastel-mint-deep)] mb-1.5">
              Ngày sinh Chú rể (Dương lịch)
            </label>
            <input
              type="date"
              value={groomDob}
              onChange={(e) => setGroomDob(e.target.value)}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2.5 text-sm"
            />
            <p className="text-[11px] text-[var(--pastel-muted)] mt-1">
              Tuổi âm: <strong>{analysis.groomAge.label}</strong>
            </p>
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--pastel-ink)] mb-1.5">
              Bắt đầu từ tháng
            </label>
            <input
              type="month"
              value={startMonth}
              onChange={(e) => setStartMonth(e.target.value)}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--pastel-ink)] mb-1.5">
              Khoảng tìm kiếm
            </label>
            <select
              value={monthsSpan}
              onChange={(e) => setMonthsSpan(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2.5 text-sm bg-white"
            >
              <option value={1}>1 tháng</option>
              <option value={3}>3 tháng</option>
              <option value={6}>6 tháng</option>
              <option value={12}>12 tháng</option>
            </select>
            <label className="mt-2 inline-flex items-center gap-2 text-xs text-[var(--pastel-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={weekendOnly}
                onChange={(e) => setWeekendOnly(e.target.checked)}
                className="accent-[var(--pastel-pink-deep)]"
              />
              Chỉ xem Thứ 7 &amp; Chủ nhật
            </label>
          </div>
        </div>

        {/* Kim Lau / Tam Tai Evaluation */}
        <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--pastel-border)]">
          <div
            className={`rounded-2xl p-4 border flex items-start gap-3 ${
              ceremony === "dam-ngo" || !analysis.kimLau.isKimLau
                ? "bg-[var(--pastel-mint-soft)]/60 border-[var(--pastel-mint)]"
                : "bg-[var(--pastel-pink-soft)] border-[var(--pastel-border-pink)]"
            }`}
          >
            {ceremony === "dam-ngo" || !analysis.kimLau.isKimLau ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--pastel-mint-deep)] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[var(--pastel-pink-deep)] shrink-0 mt-0.5" />
            )}
            <div className="text-sm">
              <p className="font-bold text-[var(--pastel-ink)]">
                Xét Kim Lâu Cô dâu năm {analysis.targetYear.label} ({analysis.kimLau.tuoiMu} tuổi mụ)
              </p>
              <p className="text-xs text-[var(--pastel-muted)] mt-1">
                {ceremony === "dam-ngo"
                  ? "Lễ dạm ngõ nhẹ nhàng nên không cần xét Kim Lâu."
                  : analysis.kimLau.isKimLau
                  ? `Phạm ${analysis.kimLau.type}. Gia đình có thể chọn cưới qua Đông chí, sau sinh nhật hoặc làm lễ xin dâu 2 lần.`
                  : "Không phạm Kim Lâu — rất thuận lợi để tổ chức hôn lễ."}
              </p>
            </div>
          </div>

          <div className="rounded-2xl p-4 border bg-[var(--pastel-mint-soft)]/45 border-[var(--pastel-border)] flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[var(--pastel-mint-deep)] shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold text-[var(--pastel-ink)]">
                Tam Tai năm {analysis.targetYear.label}
              </p>
              <p className="text-xs text-[var(--pastel-muted)] mt-1">
                Cô dâu: {analysis.brideTamTai ? "Có Tam Tai (tham khảo)" : "Không phạm"} · Chú rể:{" "}
                {analysis.groomTamTai ? "Có Tam Tai (tham khảo)" : "Không phạm"}. Đã tự động lọc bỏ ngày xung tuổi {analysis.brideAge.label.split(" ")[1]} &amp; {analysis.groomAge.label.split(" ")[1]}.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Auspicious Days List */}
      <div className="space-y-6">
        {analysis.months.map((m) => (
          <div
            key={m.label}
            className="rounded-3xl bg-white border border-[var(--pastel-border)] overflow-hidden shadow-xs"
          >
            <div className="px-6 py-4 bg-pastel-duo border-b border-[var(--pastel-border)] flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-[var(--pastel-ink)]">
                Ngày đẹp {m.label} ({m.days.length} ngày hợp tuổi)
              </h2>
              <span className="text-xs text-[var(--pastel-muted)]">★ Rất tốt (Trực Thành / Khai / Định)</span>
            </div>

            {m.days.length === 0 ? (
              <p className="p-6 text-sm text-[var(--pastel-muted)]">
                Không có ngày cuối tuần phù hợp trong tháng này — thử tắt bộ lọc chỉ Thứ 7 &amp; Chủ nhật.
              </p>
            ) : (
              <div className="divide-y divide-[var(--pastel-border)]/60">
                {m.days.map((d) => (
                  <div
                    key={d.isoDate}
                    className="p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[var(--pastel-mint-soft)]/25"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {d.isVeryGood && (
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                        )}
                        <span className="font-bold text-sm sm:text-base text-[var(--pastel-ink)]">
                          {d.weekday}, {d.day}/{d.month}/{d.year}
                        </span>
                        <span className="rounded-full bg-[var(--pastel-pink-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--pastel-pink-deep)]">
                          {d.lunarLabel}
                        </span>
                        {d.isMonth7Lunar && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Tháng 7 âm
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--pastel-muted)]">
                        Ngày <strong>{d.dayCanChi}</strong> · Sao {d.hoangDaoSpirit} (Hoàng Đạo) · Trực{" "}
                        <strong>{d.truc}</strong> · Kỵ tuổi: {d.xungAges.join(", ")}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 max-w-md">
                      {d.goodHours.map((h) => (
                        <span
                          key={h}
                          className="rounded-lg bg-[var(--pastel-mint-soft)] px-2 py-1 text-[11px] font-medium text-[var(--pastel-mint-deep)]"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Browse by Month & Zodiac Age */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6">
          <h3 className="font-heading font-bold text-base text-[var(--pastel-ink)] mb-3">
            Xem nhanh theo tháng
          </h3>
          <div className="flex flex-wrap gap-2">
            {upcomingLinks.map((ym) => {
              const [y, m] = ym.split("-");
              return (
                <Link
                  key={ym}
                  href={`/xem-ngay-cuoi/thang-${Number(m)}-${y}`}
                  className="rounded-xl border border-[var(--pastel-border)] px-3 py-1.5 text-xs font-medium hover:border-[var(--pastel-pink-deep)] hover:text-[var(--pastel-pink-deep)]"
                >
                  Tháng {Number(m)}/{y}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6">
          <h3 className="font-heading font-bold text-base text-[var(--pastel-ink)] mb-3">
            Xem ngày cưới theo 12 con giáp
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {CHI.map((name, i) => (
              <Link
                key={name}
                href={`/xem-ngay-cuoi/tuoi-${CHI_SLUGS[i]}`}
                className="rounded-xl border border-[var(--pastel-border)] px-2.5 py-1.5 text-center text-xs font-medium hover:border-[var(--pastel-mint-deep)] hover:text-[var(--pastel-mint-deep)]"
              >
                Tuổi {name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
