import React from "react";
import Link from "next/link";
import { getThemeConfig } from "@/lib/queries";
import { Building2, Mail, Phone, MapPin, FileText, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default function GioiThieuPage() {
  const theme = getThemeConfig();
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12 space-y-8">
      <div className="space-y-3">
        <span className="inline-block rounded-full bg-[var(--pastel-mint-soft)] px-3.5 py-1 text-xs font-bold text-[var(--pastel-mint-deep)]">
          Về Wedding
        </span>
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--pastel-ink)]">
          Giới thiệu Wedding
        </h1>
        <p className="text-base text-[var(--pastel-muted)] leading-relaxed">
          Wedding là nền tảng tạo thiệp cưới online (thiệp cưới điện tử) tại Việt Nam: chọn mẫu, tự thiết kế thiệp, gửi lời mời qua đường link, quản lý danh sách khách mời và nhận xác nhận tham dự ngay trên thiệp.
        </p>
      </div>

      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 sm:p-8 shadow-xs space-y-4">
        <h2 className="font-heading text-xl font-bold text-[var(--pastel-ink)]">
          Thông tin doanh nghiệp
        </h2>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--pastel-mint-soft)]/50">
            <Building2 className="w-5 h-5 text-[var(--pastel-mint-deep)] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-[var(--pastel-muted)]">Thương hiệu</p>
              <p className="font-bold text-[var(--pastel-ink)]">{theme.companyName}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--pastel-mint-soft)]/50">
            <Phone className="w-5 h-5 text-[var(--pastel-mint-deep)] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-[var(--pastel-muted)]">Liên hệ</p>
              <p className="font-bold text-[var(--pastel-ink)]">
                {theme.contactPhone} · {theme.contactEmail}
              </p>
            </div>
          </div>
        </div>
        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--pastel-border)]">
          <img src="/logo_bocongthuong.png" alt="Đã thông báo Bộ Công Thương" className="h-11 w-auto" />
          <div className="flex flex-wrap gap-3 text-sm font-semibold">
            <Link href="/mau-thiep" className="text-[var(--pastel-pink-deep)] hover:underline inline-flex items-center gap-1">
              Mẫu thiệp cưới <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/pricing" className="text-[var(--pastel-mint-deep)] hover:underline inline-flex items-center gap-1">
              Bảng giá <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/danh-gia" className="text-[var(--pastel-pink-deep)] hover:underline inline-flex items-center gap-1">
              Đánh giá <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
