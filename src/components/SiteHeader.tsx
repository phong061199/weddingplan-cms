"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  HelpCircle,
  Menu,
  X,
  CheckSquare,
  Wallet,
  CalendarHeart,
  Sparkles,
  User,
  LogOut,
  HeartHandshake,
} from "lucide-react";
import { PastelLogo } from "./PastelLogo";

export interface HeaderSessionUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: string;
  provider?: string;
}

export function SiteHeader({
  announcement,
  initialUser,
}: {
  announcement?: { enabled: boolean; text: string; link: string };
  initialUser?: HeaderSessionUser | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<HeaderSessionUser | null>(initialUser ?? null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setToolsOpen(false);
    setUserMenuOpen(false);
    fetch("/api/auth/session")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && "user" in data) setCurrentUser(data.user || null);
      })
      .catch(() => {});
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    try {
      localStorage.removeItem("miwedi_session");
    } catch {}
    setCurrentUser(null);
    setUserMenuOpen(false);
    setMobileOpen(false);
    router.refresh();
  };

  const showGuideToast = () => {
    setToastMsg("Mẹo nhanh: Chọn mẫu thiệp tại Kho mẫu, chỉnh sửa chữ/ảnh/nhạc trong 2 phút và gửi link qua Zalo!");
    setTimeout(() => setToastMsg(null), 4000);
  };

  const navItems = [
    { href: "/", label: "Trang chủ" },
    { href: "/pricing", label: "Bảng giá" },
    { href: "/mau-thiep", label: "Kho mẫu" },
  ];

  const toolItems = [
    {
      href: "/checklist-chuan-bi-dam-cuoi",
      label: "Checklist chuẩn bị đám cưới",
      desc: "41 đầu việc từ 6 tháng đến 1 ngày trước cưới",
      icon: CheckSquare,
    },
    {
      href: "/du-tru-chi-phi-dam-cuoi",
      label: "Bảng dự trù chi phí đám cưới",
      desc: "So sánh ngân sách dự kiến & thực tế",
      icon: Wallet,
    },
    {
      href: "/xem-ngay-cuoi",
      label: "Xem ngày cưới hợp tuổi",
      desc: "Tính Kim Lâu, Tam Tai & Hoàng Đạo chuẩn âm lịch",
      icon: CalendarHeart,
    },
  ];

  if (pathname?.startsWith("/admin")) return null;

  return (
    <>
      {announcement?.enabled && announcement.text && (
        <div
          className="relative z-40 text-center text-xs sm:text-sm py-2 px-4 font-medium bg-[#5C1429] text-white"
        >
          <Link href={announcement.link || "/mau-thiep"} className="inline-flex items-center gap-1.5 hover:underline">
            <Sparkles className="w-3.5 h-3.5 text-white/90" />
            <span>{announcement.text}</span>
          </Link>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-xl text-[#1F1A1C] hover:bg-[#F6F6F6] cursor-pointer"
              aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link href="/" className="shrink-0 focus:outline-none">
              <PastelLogo />
            </Link>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-[14.5px] font-medium text-[#4B5563]">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`transition-colors py-2 ${
                    active
                      ? "text-[#5C1429] font-semibold"
                      : "text-[#4B5563] hover:text-[#5C1429]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setToolsOpen(!toolsOpen)}
                className={`inline-flex items-center gap-1 py-2 transition-colors cursor-pointer ${
                  pathname?.startsWith("/checklist") ||
                  pathname?.startsWith("/du-tru") ||
                  pathname?.startsWith("/xem-ngay")
                    ? "text-[#5C1429] font-semibold"
                    : "text-[#4B5563] hover:text-[#5C1429]"
                }`}
              >
                <span>Công cụ cưới</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${toolsOpen ? "rotate-180" : ""}`} />
              </button>
              {toolsOpen && (
                <div className="absolute left-0 top-full mt-2 w-80 rounded-2xl bg-white border border-[var(--pastel-border)] shadow-xl p-2 z-50">
                  {toolItems.map((t) => {
                    const Icon = t.icon;
                    return (
                      <Link
                        key={t.href}
                        href={t.href}
                        className="flex items-start gap-3 p-3 rounded-xl hover:bg-[var(--pastel-mint-soft)]/70 transition-colors"
                      >
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)]">
                          <Icon className="w-4 h-4" />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-[var(--pastel-ink)]">
                            {t.label}
                          </span>
                          <span className="block text-xs text-[var(--pastel-muted)] mt-0.5">
                            {t.desc}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <Link
              href="/thiep-da-tao"
              className={`transition-colors py-2 ${
                pathname === "/thiep-da-tao"
                  ? "text-[#5C1429] font-semibold"
                  : "text-[#4B5563] hover:text-[#5C1429]"
              }`}
            >
              Thiệp khách hàng đã tạo
            </Link>

            <Link
              href="/blogs/huong-dan"
              className={`transition-colors py-2 ${
                pathname?.startsWith("/blogs")
                  ? "text-[#5C1429] font-semibold"
                  : "text-[#4B5563] hover:text-[#5C1429]"
              }`}
            >
              Hướng dẫn
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={showGuideToast}
              title="Hướng dẫn sử dụng"
              aria-label="Hướng dẫn sử dụng"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F6F6F6] hover:text-[#5C1429] transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {currentUser ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full bg-white border border-[#E5E7EB] hover:border-[#5C1429]/40 pl-1.5 pr-3 py-1 text-xs sm:text-sm font-semibold text-[#1F1A1C] transition-all cursor-pointer"
                >
                  {currentUser.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="h-7 w-7 rounded-full object-cover border border-[#E5E7EB]"
                    />
                  ) : (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#5C1429] text-xs font-bold text-white">
                      {currentUser.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[120px] sm:max-w-[150px] truncate">{currentUser.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-white border border-[#E5E7EB] shadow-xl p-2 z-50">
                    <div className="px-3 py-2 border-b border-[#E5E7EB] mb-1">
                      <p className="text-xs font-bold text-[#1F1A1C] truncate">{currentUser.name}</p>
                      <p className="text-[11px] text-[#6B7280] truncate">
                        {currentUser.email.endsWith(".local")
                          ? `Tài khoản ${currentUser.provider === "zalo" ? "Zalo" : currentUser.provider === "facebook" ? "Facebook" : "Wedding"}`
                          : currentUser.email}
                      </p>
                    </div>
                    <Link
                      href="/user/management/projects"
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#1F1A1C] hover:bg-[#F6F6F6]"
                    >
                      <HeartHandshake className="w-3.5 h-3.5 text-[#5C1429]" />
                      <span>Thiệp cưới của tôi</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#1F1A1C] px-4 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-[#1F1A1C] hover:bg-[#1F1A1C] hover:text-white transition-all"
              >
                <User className="w-3.5 h-3.5 hidden sm:block" />
                <span>ĐĂNG NHẬP</span>
              </Link>
            )}
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-[var(--pastel-border)] bg-white px-4 py-4 space-y-1">
            {[
              { href: "/", label: "Trang chủ" },
              { href: "/pricing", label: "Bảng giá" },
              { href: "/mau-thiep", label: "Kho mẫu thiệp" },
              { href: "/thiep-da-tao", label: "Thiệp khách hàng đã tạo" },
              { href: "/slide-cuoi", label: "Slide trình chiếu" },
              { href: "/man-led-dam-cuoi", label: "Màn LED đám cưới" },
              { href: "/checklist-chuan-bi-dam-cuoi", label: "Checklist đám cưới" },
              { href: "/du-tru-chi-phi-dam-cuoi", label: "Dự trù chi phí" },
              { href: "/xem-ngay-cuoi", label: "Xem ngày cưới hợp tuổi" },
              { href: "/blogs/huong-dan", label: "Hướng dẫn" },
              { href: "/user/management/projects", label: "Thiệp của tôi" },
            ].map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[var(--pastel-ink)] hover:bg-[var(--pastel-pink-soft)]"
              >
                {m.label}
              </Link>
            ))}
            {currentUser ? (
              <div className="pt-2 mt-2 border-t border-[#E5E7EB] flex items-center justify-between px-3 py-2">
                <div className="flex items-center gap-2 min-w-0">
                  {currentUser.avatar ? (
                    <img src={currentUser.avatar} alt={currentUser.name} className="h-7 w-7 rounded-full object-cover" />
                  ) : (
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#5C1429] text-xs font-bold text-white shrink-0">
                      {currentUser.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-[#1F1A1C] truncate">{currentUser.name}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-semibold text-rose-600 cursor-pointer shrink-0"
                >
                  Đăng xuất
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[var(--pastel-ink)] hover:bg-[var(--pastel-pink-soft)]"
              >
                Đăng nhập
              </Link>
            )}
          </div>
        )}
      </header>

      {toastMsg && (
        <div className="fixed top-20 right-4 z-50 max-w-sm rounded-2xl bg-white border border-[var(--pastel-mint)] shadow-xl p-4 text-sm text-[var(--pastel-ink)] animate-[fade-in_0.2s_ease]">
          <p className="font-semibold text-[var(--pastel-mint-deep)] mb-1">Hướng dẫn nhanh</p>
          <p className="text-xs leading-relaxed text-[var(--pastel-muted)]">{toastMsg}</p>
        </div>
      )}
    </>
  );
}
