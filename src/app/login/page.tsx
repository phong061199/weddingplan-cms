"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PastelLogo } from "@/components/PastelLogo";
import { Sparkles, ArrowRight, AlertCircle } from "lucide-react";

const AUTH_ERRORS: Record<string, string> = {
  google_not_configured: "Đăng nhập Google đang chờ cấu hình GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET trên máy chủ.",
  facebook_not_configured: "Đăng nhập Facebook đang chờ cấu hình FACEBOOK_CLIENT_ID / FACEBOOK_CLIENT_SECRET trên máy chủ.",
  zalo_not_configured: "Đăng nhập Zalo đang chờ cấu hình ZALO_APP_ID / ZALO_APP_SECRET trên máy chủ.",
  google_cancelled: "Bạn đã huỷ đăng nhập Google.",
  facebook_cancelled: "Bạn đã huỷ đăng nhập Facebook.",
  zalo_cancelled: "Bạn đã huỷ đăng nhập Zalo.",
  invalid_state: "Phiên đăng nhập đã hết hạn, vui lòng thử lại.",
  token_exchange_failed: "Không thể xác thực mã OAuth (kiểm tra Client Secret & Redirect URI).",
  userinfo_failed: "Không lấy được thông tin tài khoản từ nhà cung cấp.",
  missing_email: "Tài khoản không cung cấp email.",
  oauth_error: "Không thể đăng nhập lúc này, vui lòng thử lại.",
};

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("error");

  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    errorCode ? AUTH_ERRORS[errorCode] || "Đăng nhập thất bại." : null
  );

  const persistLocalSession = (email: string) => {
    try {
      localStorage.setItem(
        "miwedi_session",
        JSON.stringify({ email, role: "user", loggedAt: new Date().toISOString() })
      );
    } catch {
      // ignore storage quota errors
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!account.trim()) {
      setError("Vui lòng nhập email hoặc số điện thoại.");
      return;
    }
    if (password.trim().length < 4) {
      setError("Mật khẩu cần tối thiểu 4 ký tự.");
      return;
    }
    if (!agreed) {
      setError("Vui lòng tích đồng ý với Chính sách sử dụng & Bảo mật trước khi tiếp tục.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: account.trim(), password, scope: "user" }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setError(d.error || "Đăng nhập thất bại.");
        return;
      }
      persistLocalSession(account.trim());
      router.push("/user/management/projects");
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  const startSocialLogin = (provider: "google" | "facebook" | "zalo") => {
    setError(null);
    if (!agreed) {
      setError("Vui lòng tích đồng ý với Chính sách sử dụng & Bảo mật trước khi tiếp tục.");
      return;
    }
    window.location.href = `/api/auth/${provider}?next=/user/management/projects`;
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-[#F6F6F6]">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5E7EB] p-7 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block">
            <PastelLogo />
          </Link>
          <h1 className="font-heading text-2xl font-bold text-[#1F1A1C]">
            Đăng nhập Wedding
          </h1>
          <p className="text-xs text-[#6B7280]">
            Quản lý thiệp cưới, danh sách khách mời RSVP &amp; lời chúc
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => startSocialLogin("google")}
            className="w-full flex items-center justify-center gap-3 rounded-full bg-white border border-[#1F1A1C] hover:bg-[#1F1A1C] hover:text-white text-[#1F1A1C] py-2.5 px-5 text-sm font-semibold transition-all cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5.04c1.94 0 3.51.68 4.74 1.81l3.48-3.48C18.08 1.38 15.27 0 12 0 7.31 0 3.26 2.69 1.29 6.61l4.05 3.14C6.31 6.95 8.93 5.04 12 5.04z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.76 2.91c2.2-2.03 3.66-5.02 3.66-8.73z"
              />
              <path
                fill="#FBBC05"
                d="M5.34 14.25c-.24-.71-.38-1.47-.38-2.25s.14-1.54.38-2.25L1.29 6.61C.47 8.24 0 10.07 0 12s.47 3.76 1.29 5.39l4.05-3.14z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.76-2.91c-1.08.72-2.45 1.16-4.17 1.16-3.07 0-5.69-1.91-6.66-4.71l-4.05 3.14C3.26 21.31 7.31 24 12 24z"
              />
            </svg>
            <span>Tiếp tục với Google</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => startSocialLogin("facebook")}
              className="flex items-center justify-center gap-2 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white py-2.5 px-4 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              <span>Facebook</span>
            </button>

            <button
              type="button"
              onClick={() => startSocialLogin("zalo")}
              className="flex items-center justify-center gap-2 rounded-full bg-[#0068FF] hover:bg-[#005BE0] text-white py-2.5 px-4 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm bg-white text-[#0068FF] text-[10px] font-extrabold leading-none">
                Z
              </span>
              <span>Zalo</span>
            </button>
          </div>
        </div>

        <div className="relative flex items-center justify-center">
          <span className="h-px w-full bg-[#E5E7EB]" />
          <span className="bg-white px-3 text-[11px] uppercase tracking-wider text-[#6B7280] shrink-0">
            hoặc email
          </span>
          <span className="h-px w-full bg-[#E5E7EB]" />
        </div>

        <form onSubmit={handleLogin} className="space-y-3.5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#1F1A1C] mb-1">
              Email hoặc Số điện thoại
            </label>
            <input
              required
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              placeholder="Nhập email hoặc số điện thoại..."
              autoComplete="username"
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F1A1C] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#5C1429]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1A1C] mb-1">
              Mật khẩu
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu..."
              autoComplete="current-password"
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F1A1C] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#5C1429]/20"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-[#6B7280] cursor-pointer">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 accent-[#5C1429]"
            />
            <span>
              Tôi đồng ý với{" "}
              <Link href="/chinh-sach-su-dung" className="text-[#5C1429] underline">
                Chính sách sử dụng &amp; Bảo mật
              </Link>{" "}
              của Wedding.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#5C1429] hover:bg-[#7A1C34] py-3 text-sm font-semibold text-white transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{loading ? "Đang đăng nhập..." : "Vào quản lý thiệp của tôi"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[80vh] bg-[#F6F6F6]" />}>
      <LoginFormInner />
    </Suspense>
  );
}
