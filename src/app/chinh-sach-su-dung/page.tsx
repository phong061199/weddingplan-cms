import React from "react";
import Link from "next/link";

const SECTIONS = [
  {
    id: "gioi-thieu",
    title: "1. Giới thiệu chung",
    body: "Chính Sách Sử Dụng Dịch Vụ quy định các điều khoản áp dụng cho việc truy cập và sử dụng các sản phẩm, dịch vụ số tạo thiệp cưới điện tử, slide cưới và màn LED do Wedding cung cấp.",
  },
  {
    id: "gia",
    title: "2. Thông tin về giá",
    body: "Giá dịch vụ niêm yết bằng VNĐ công khai tại Bảng giá. Gói Thiệp Cưới vĩnh viễn thanh toán 1 lần 250.000đ, dùng thử miễn phí 5 ngày với đầy đủ tính năng.",
  },
  {
    id: "san-pham",
    title: "3. Thông tin về hàng hóa, dịch vụ",
    body: "Wedding cung cấp dịch vụ số (digital services): kho mẫu thiệp cưới điện tử, trình thiết kế online, xuất bản link mời, quản lý RSVP, hộp mừng cưới QR và slide trình chiếu.",
  },
  {
    id: "giao-dich",
    title: "4. Điều kiện giao dịch chung",
    body: "Giao dịch có hiệu lực ngay sau khi thanh toán thành công hoặc kích hoạt bằng mã đối tác. Gói Vĩnh viễn được lưu trữ suốt thời gian Wedding vận hành dịch vụ.",
  },
  {
    id: "giao-nhan",
    title: "5. Chính sách giao nhận & kích hoạt",
    body: "Không giao hàng vật lý. Tài khoản và thiệp được nâng cấp tự động ngay sau khi thanh toán. Với dịch vụ Làm thiệp hộ (+50.000đ), thời gian hoàn thiện là trong vòng 24 giờ.",
  },
  {
    id: "chinh-sach-bao-mat",
    title: "6. Chính sách bảo mật thông tin",
    body: "Wedding cam kết bảo vệ thông tin cá nhân, hình ảnh cưới, danh sách khách mời và số tài khoản QR của cô dâu chú rể; không thu phí hoa hồng trên tiền mừng cưới.",
  },
];

export default function ChinhSachSuDungPage() {
  return (
    <div className="container mx-auto max-w-4xl px-4 py-12 space-y-6">
      <div className="space-y-2">
        <Link href="/" className="text-xs text-[var(--pastel-muted)] hover:text-[var(--pastel-pink-deep)]">
          ← Về trang chủ
        </Link>
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-[var(--pastel-ink)]">
          Chính Sách Sử Dụng Dịch Vụ &amp; Bảo Mật
        </h1>
        <p className="text-sm text-[var(--pastel-muted)]">
          Vui lòng đọc kỹ các điều khoản dưới đây để hiểu rõ quyền lợi và trách nhiệm của bạn khi sử dụng Wedding.
        </p>
      </div>

      <div className="space-y-3">
        {SECTIONS.map((s, idx) => (
          <details
            key={s.id}
            id={s.id}
            open={idx < 2 || s.id === "chinh-sach-bao-mat"}
            className="rounded-2xl bg-white border border-[var(--pastel-border)] p-5 shadow-2xs"
          >
            <summary className="cursor-pointer font-heading font-bold text-base text-[var(--pastel-ink)]">
              {s.title}
            </summary>
            <p className="mt-3 text-sm text-[var(--pastel-muted)] leading-relaxed">{s.body}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
