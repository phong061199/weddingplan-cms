import React from "react";
import Link from "next/link";
import { listTemplates } from "@/lib/queries";
import { TemplateCard } from "@/components/TemplateCard";

export const dynamic = "force-dynamic";

export default function ThiepCuoiGuidePage() {
  const topTemplates = listTemplates({ product: "thiep", limit: 8 });
  return (
    <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-10 space-y-12">
      <section className="rounded-3xl bg-pastel-duo border border-[var(--pastel-border)] p-8 sm:p-12 space-y-4">
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--pastel-ink)]">
          Thiệp Cưới – Mẫu Thiệp Đẹp &amp; Cách Chọn Thiệp Cho Ngày Cưới
        </h1>
        <p className="text-sm sm:text-base text-[var(--pastel-muted)] max-w-3xl leading-relaxed">
          Xem những mẫu thiệp cưới được dùng nhiều nhất, tìm hiểu các kiểu thiệp phổ biến và cách ghi nội dung thiệp cho nhà trai, nhà gái chuẩn phong tục Việt Nam.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/mau-thiep"
            className="rounded-full bg-pastel-duo-strong px-6 py-3 text-sm font-bold text-white"
          >
            Xem kho mẫu thiệp cưới
          </Link>
          <Link
            href="/editor/new"
            className="rounded-full bg-white border border-[var(--pastel-border)] px-6 py-3 text-sm font-bold text-[var(--pastel-ink)]"
          >
            Tạo thiệp cưới online
          </Link>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="font-heading text-2xl font-bold text-[var(--pastel-ink)]">
          Mẫu thiệp được sử dụng nhiều nhất
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {topTemplates.map((t) => (
            <TemplateCard key={t.id} item={t} />
          ))}
        </div>
      </section>

      <section className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 sm:p-10 ck-content">
        <h2>Thiệp cưới là gì?</h2>
        <p>
          Thiệp cưới là lời mời chính thức mà gia đình cô dâu, chú rể gửi đến người thân, bạn bè để báo tin vui và mời tham dự hôn lễ. Ngày nay thiệp cưới có hai hình thức chính: thiệp in trên giấy và thiệp cưới online gửi qua đường link.
        </p>
        <h2>Cách ghi nội dung thiệp cưới nhà trai và nhà gái</h2>
        <ul>
          <li><strong>Thiệp nhà trai (Lễ Thành Hôn / Lễ Tân Hôn):</strong> Ghi tên nhà trai trước, chú rể trước cô dâu, thời gian đón dâu và tiệc tại nhà trai.</li>
          <li><strong>Thiệp nhà gái (Lễ Vu Quy):</strong> Ghi tên nhà gái trước, cô dâu trước chú rể, thời gian tiệc mời tại nhà gái.</li>
          <li><strong>Thiệp báo hỷ / bạn bè:</strong> Ngắn gọn, trẻ trung, đính kèm bản đồ Google Maps, RSVP xác nhận tham dự và hộp mừng cưới QR lịch sự.</li>
        </ul>
      </section>
    </div>
  );
}
