import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { listProjects, listRsvps } from "@/lib/queries";
import { getServerSession } from "@/lib/auth";
import { Plus, Edit3, Eye, Sparkles, LayoutGrid } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function UserProjectsPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const projects = listProjects({
    includeAll: false,
    ownerEmail: session.email,
    limit: 50,
  });
  const allRsvps = listRsvps();

  return (
    <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {session.avatar ? (
            <img
              src={session.avatar}
              alt={session.name}
              className="h-14 w-14 rounded-full object-cover border border-[#E5E7EB] shrink-0"
            />
          ) : (
            <div className="h-14 w-14 rounded-full bg-[#5C1429] text-white flex items-center justify-center font-heading text-xl font-bold shrink-0">
              {session.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F6F6] border border-[#E5E7EB] px-3 py-1 text-xs font-semibold text-[#5C1429]">
              <Sparkles className="w-3.5 h-3.5" />
              {session.name}
            </span>
            <h1 className="font-heading text-3xl font-bold text-[#1F1A1C] mt-2">
              Thiệp cưới của tôi
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/mau-thiep"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white hover:border-[#5C1429]/40 px-4 py-2.5 text-sm font-semibold text-[#1F1A1C] transition-colors"
          >
            <LayoutGrid className="w-4 h-4 text-[#5C1429]" />
            Chọn từ Kho mẫu
          </Link>
          <Link
            href="/editor/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#5C1429] hover:bg-[#7A1C34] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tạo thiệp mới
          </Link>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl bg-[#F6F6F6] border border-[#E5E7EB] p-10 sm:p-14 text-center space-y-4">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white border border-[#E5E7EB] text-[#5C1429] mx-auto">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#1F1A1C]">
            Bạn chưa có thiệp cưới nào
          </h2>
          <p className="text-sm text-[#4B5563] max-w-md mx-auto">
            Tài khoản mới mặc định chưa có thiệp sẵn. Bạn có thể chọn một mẫu thiết kế từ Kho mẫu hoặc tự tạo thiệp cưới mới cho riêng hai bạn.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/mau-thiep"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#5C1429] hover:bg-[#7A1C34] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <LayoutGrid className="w-4 h-4" />
              Khám phá Kho mẫu
            </Link>
            <Link
              href="/editor/new"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1F1A1C] bg-white hover:bg-[#1F1A1C] hover:text-white px-6 py-2.5 text-sm font-semibold text-[#1F1A1C] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Tạo thiệp trống
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((p) => {
            const rsvpCount = allRsvps.filter((r) => r.project_id === p.id).length;
            return (
              <div
                key={p.id}
                className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden shadow-xs flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#F6F6F6] overflow-hidden relative">
                  <img src={p.thumbnail_url} alt={p.name} className="w-full h-full object-cover" />
                  <span
                    className={`absolute top-3 right-3 rounded-full px-3 py-1 text-[11px] font-semibold ${
                      p.plan === "pro"
                        ? "bg-[#5C1429] text-white"
                        : "bg-white/95 text-[#5C1429] border border-[#E5E7EB]"
                    }`}
                  >
                    {p.plan === "pro" ? "Vĩnh viễn" : "Dùng thử 5 ngày"}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h2 className="font-heading font-bold text-base text-[#1F1A1C] line-clamp-1">
                      {p.name}
                    </h2>
                    <p className="text-xs text-[#6B7280] mt-1">
                      {p.view_count.toLocaleString("vi-VN")} lượt xem · {rsvpCount} phản hồi RSVP
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={`/editor/${p.id}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F6F6F6] border border-[#E5E7EB] py-2 text-xs font-semibold text-[#1F1A1C] hover:border-[#5C1429]/40"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#5C1429]" />
                      Chỉnh sửa
                    </Link>
                    <Link
                      href={`/p/project/${p.id}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5C1429] hover:bg-[#7A1C34] py-2 text-xs font-semibold text-white transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Xem thiệp
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
