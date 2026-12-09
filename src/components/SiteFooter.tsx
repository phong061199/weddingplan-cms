"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, MessageCircle, X, Cookie, Headphones, Send } from "lucide-react";
import { PastelLogo } from "./PastelLogo";
import type { PastelThemeConfig } from "@/lib/theme";

export function SiteFooter({ theme }: { theme: PastelThemeConfig }) {
  const pathname = usePathname();
  const isViewerPage = Boolean(pathname?.startsWith("/p/"));
  const [supportOpen, setSupportOpen] = useState(false);
  const [cookieOpen, setCookieOpen] = useState(false);
  const [cookieAccepted, setCookieAccepted] = useState(true);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("miwedi_cookie_consent");
    if (!saved) setCookieAccepted(false);
    const onScroll = () => setShowTop(window.scrollY > 360);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const acceptCookies = () => {
    localStorage.setItem("miwedi_cookie_consent", "accepted");
    setCookieAccepted(true);
    setCookieOpen(false);
  };

  if (pathname?.startsWith("/admin")) return null;

  return (
    <>
      <footer className="mt-16 border-t border-[#E5E7EB] bg-white">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8 py-12 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <Link href="/" className="inline-block">
                <PastelLogo />
              </Link>
              <div className="space-y-1.5 text-sm text-[var(--pastel-muted)]">
                <p className="font-bold text-[var(--pastel-ink)]">{theme.companyName}</p>
                <p>
                  <span className="font-medium text-[var(--pastel-ink)]">Email:</span>{" "}
                  <a href={`mailto:${theme.contactEmail}`} className="text-[var(--pastel-pink-deep)] hover:underline">
                    {theme.contactEmail}
                  </a>
                </p>
              </div>
              <div className="pt-2">
                <img
                  src="/logo_bocongthuong.png"
                  alt="Đã thông báo Bộ Công Thương"
                  className="h-11 w-auto opacity-90"
                />
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
              <div>
                <h3 className="font-heading font-bold text-[var(--pastel-ink)] mb-3.5">Công ty</h3>
                <ul className="space-y-2.5 text-[var(--pastel-muted)]">
                  <li>
                    <Link href="/gioi-thieu" className="hover:text-[var(--pastel-pink-deep)] transition-colors">
                      Về chúng tôi
                    </Link>
                  </li>
                  <li>
                    <Link href="/pricing" className="hover:text-[var(--pastel-pink-deep)] transition-colors">
                      Báo giá
                    </Link>
                  </li>
                  <li>
                    <Link href="/danh-gia" className="hover:text-[var(--pastel-pink-deep)] transition-colors">
                      Đánh giá
                    </Link>
                  </li>
                  <li>
                    <Link href="/doi-tac" className="hover:text-[var(--pastel-pink-deep)] transition-colors">
                      Liên hệ hợp tác
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-heading font-bold text-[var(--pastel-ink)] mb-3.5">Sản phẩm</h3>
                <ul className="space-y-2.5 text-[var(--pastel-muted)]">
                  <li>
                    <Link href="/mau-thiep" className="hover:text-[var(--pastel-mint-deep)] transition-colors">
                      Thiệp cưới điện tử
                    </Link>
                  </li>
                  <li>
                    <Link href="/thiep-cuoi" className="hover:text-[var(--pastel-mint-deep)] transition-colors">
                      Thiệp cưới
                    </Link>
                  </li>
                  <li>
                    <Link href="/slide-cuoi" className="hover:text-[var(--pastel-mint-deep)] transition-colors">
                      Slide dạm ngõ &amp; cưới
                    </Link>
                  </li>
                  <li>
                    <Link href="/man-led-dam-cuoi" className="hover:text-[var(--pastel-mint-deep)] transition-colors">
                      Màn LED sân khấu
                    </Link>
                  </li>
                  <li>
                    <Link href="/checklist-chuan-bi-dam-cuoi" className="hover:text-[var(--pastel-mint-deep)] transition-colors">
                      Checklist chuẩn bị cưới
                    </Link>
                  </li>
                  <li>
                    <Link href="/du-tru-chi-phi-dam-cuoi" className="hover:text-[var(--pastel-mint-deep)] transition-colors">
                      Dự trù chi phí cưới
                    </Link>
                  </li>
                  <li>
                    <Link href="/xem-ngay-cuoi" className="hover:text-[var(--pastel-mint-deep)] transition-colors">
                      Xem ngày cưới
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-heading font-bold text-[var(--pastel-ink)] mb-3.5">Dịch vụ</h3>
                <ul className="space-y-2.5 text-[var(--pastel-muted)]">
                  <li>
                    <Link href="/blogs/huong-dan" className="hover:text-[var(--pastel-pink-deep)] transition-colors">
                      Hướng dẫn
                    </Link>
                  </li>
                  <li>
                    <Link href="/blogs/bai-viet" className="hover:text-[var(--pastel-pink-deep)] transition-colors">
                      Bài viết
                    </Link>
                  </li>
                  <li>
                    <Link href="/chinh-sach-su-dung" className="hover:text-[var(--pastel-pink-deep)] transition-colors">
                      Điều khoản &amp; chính sách
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/chinh-sach-su-dung#chinh-sach-bao-mat"
                      className="hover:text-[var(--pastel-pink-deep)] transition-colors"
                    >
                      Chính sách bảo mật
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setCookieOpen(true)}
                      className="hover:text-[var(--pastel-pink-deep)] transition-colors cursor-pointer text-left"
                    >
                      Cài đặt cookie
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B7280]">
            <p>©2026 Wedding Edition. All rights reserved.</p>
            <p>Thiết kế thiệp cưới trực tuyến</p>
          </div>
        </div>
      </footer>

      {/* Cookie Banner (hidden/elevated on /p/ to never overlap invitation bottom dock) */}
      {!cookieAccepted && !isViewerPage && (
        <div className="fixed bottom-4 left-4 z-40 max-w-xs rounded-2xl bg-white/95 backdrop-blur border border-[var(--pastel-border)] shadow-xl p-4 text-xs">
          <div className="flex items-center gap-2 font-bold text-[var(--pastel-ink)] mb-1.5">
            <Cookie className="w-4 h-4 text-[var(--pastel-pink-deep)]" />
            <span>Wedding và Cookies</span>
          </div>
          <p className="text-[var(--pastel-muted)] leading-relaxed mb-3">
            Website sử dụng cookie để lưu nháp thiệp cưới, tiến độ checklist và nâng cao trải nghiệm.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCookieOpen(true)}
              className="flex-1 py-1.5 px-3 rounded-full border border-[var(--pastel-border)] font-medium text-[var(--pastel-ink)] hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
            >
              Quản lý
            </button>
            <button
              type="button"
              onClick={acceptCookies}
              className="flex-1 py-1.5 px-3 rounded-full bg-[var(--pastel-mint-deep)] text-white font-semibold hover:opacity-90 cursor-pointer"
            >
              Chấp nhận
            </button>
          </div>
        </div>
      )}

      {/* Cookie Settings Modal */}
      {cookieOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[var(--pastel-border)] shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-[var(--pastel-ink)]">Cài đặt Cookie</h3>
              <button
                type="button"
                onClick={() => setCookieOpen(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between p-3 rounded-2xl bg-[var(--pastel-mint-soft)]/60 border border-[var(--pastel-border)]">
                <div>
                  <p className="font-semibold text-[var(--pastel-ink)]">Cookie thiết yếu</p>
                  <p className="text-xs text-[var(--pastel-muted)]">Lưu phiên đăng nhập và bản nháp thiệp</p>
                </div>
                <input type="checkbox" checked readOnly className="accent-[var(--pastel-mint-deep)] h-4 w-4" />
              </label>
              <label className="flex items-center justify-between p-3 rounded-2xl bg-[var(--pastel-pink-soft)]/60 border border-[var(--pastel-border-pink)]">
                <div>
                  <p className="font-semibold text-[var(--pastel-ink)]">Cookie thống kê trải nghiệm</p>
                  <p className="text-xs text-[var(--pastel-muted)]">Cải thiện tốc độ tải mẫu thiệp</p>
                </div>
                <input type="checkbox" defaultChecked className="accent-[var(--pastel-pink-deep)] h-4 w-4" />
              </label>
            </div>
            <button
              type="button"
              onClick={acceptCookies}
              className="mt-5 w-full py-2.5 rounded-full bg-pastel-duo-strong text-white font-semibold cursor-pointer"
            >
              Lưu lựa chọn
            </button>
          </div>
        </div>
      )}

      {/* Support Speed Dial (elevated cleanly above bottom bars) */}
      <div
        className={`fixed right-3 sm:right-5 z-40 flex flex-col items-end gap-2 ${
          isViewerPage ? "bottom-16 sm:bottom-5" : "bottom-3 sm:bottom-5"
        }`}
      >
        {supportOpen && (
          <div className="w-60 rounded-2xl bg-white border border-[var(--pastel-border)] shadow-2xl p-2 space-y-1 mb-1">
            <a
              href="https://zalo.me/688558576919819383"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--pastel-mint-soft)] text-sm font-medium text-[var(--pastel-ink)]"
            >
              <img src="/zalo.svg" alt="Zalo" className="w-5 h-5" />
              <span>Chat Zalo hỗ trợ</span>
            </a>
            <a
              href="https://m.me/61583842253577"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--pastel-pink-soft)] text-sm font-medium text-[var(--pastel-ink)]"
            >
              <img src="/facebook-messenger.svg" alt="Messenger" className="w-5 h-5" />
              <span>Chat Messenger</span>
            </a>
            <Link
              href="/pricing#lam-ho"
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--pastel-mint-soft)] text-sm font-medium text-[var(--pastel-ink)]"
            >
              <Send className="w-4 h-4 text-[var(--pastel-pink-deep)]" />
              <span>Đặt làm thiệp hộ (+50k)</span>
            </Link>
            <Link
              href="/blogs/huong-dan"
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--pastel-pink-soft)] text-sm font-medium text-[var(--pastel-ink)]"
            >
              <Headphones className="w-4 h-4 text-[var(--pastel-mint-deep)]" />
              <span>Hướng dẫn kỹ thuật</span>
            </Link>
          </div>
        )}
        <button
          type="button"
          onClick={() => setSupportOpen(!supportOpen)}
          aria-label="Mở hỗ trợ"
          className="h-13 w-13 rounded-full bg-pastel-duo-strong text-white shadow-xl flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          {supportOpen ? <X className="w-5 h-5" /> : <MessageCircle className="w-6 h-6" />}
        </button>
      </div>

      {/* Scroll to top vertical tab */}
      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed right-0 top-1/2 -translate-y-1/2 z-30 hidden md:flex items-center gap-1.5 rounded-l-xl bg-white/90 border border-r-0 border-[var(--pastel-border)] px-2 py-3 text-[11px] font-semibold text-[var(--pastel-mint-deep)] shadow-md hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
          style={{ writingMode: "vertical-rl" }}
        >
          <ArrowUp className="w-3.5 h-3.5 rotate-90" />
          <span>Về đầu trang</span>
        </button>
      )}
    </>
  );
}
