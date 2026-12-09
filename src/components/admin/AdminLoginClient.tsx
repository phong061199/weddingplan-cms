"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, ArrowLeft, Eye, EyeOff } from "lucide-react";

export function AdminLoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, scope: "admin" }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setFormError(data.error || "Đăng nhập thất bại.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setFormError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F6] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5E7EB] shadow-sm p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#5C1429] text-white mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5C1429]">
            Wedding CMS · Khu vực quản trị
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#1F1A1C]">
            Đăng nhập Quản trị
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280]">
            Nhập email và mật khẩu quản trị để truy cập bảng điều khiển
          </p>
        </div>

        <form onSubmit={handleCredentialsLogin} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#1F1A1C] mb-1">
              Email quản trị
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email quản trị..."
              autoComplete="username"
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#1F1A1C] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#5C1429]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1A1C] mb-1">
              Mật khẩu quản trị
            </label>
            <div className="relative">
              <input
                required
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
                autoComplete="current-password"
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 pr-10 text-sm text-[#1F1A1C] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#5C1429]/20"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] cursor-pointer"
                aria-label="Hiện/Ẩn mật khẩu"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#5C1429] hover:bg-[#7A1C34] py-3 text-sm font-semibold text-white transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? "Đang xác thực..." : "Đăng nhập Admin"}</span>
          </button>
        </form>

        <div className="text-center pt-1">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#1F1A1C]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay về trang web chính
          </Link>
        </div>
      </div>
    </div>
  );
}
