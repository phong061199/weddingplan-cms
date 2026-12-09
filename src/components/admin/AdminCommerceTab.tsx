"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, Trash2, CheckCircle2, Tag, Building2, Pencil, X, Search } from "lucide-react";
import type { BlogItem, OrderItem, PartnerLeadItem } from "@/lib/types";

export interface PromoCodeRow {
  code: string;
  kind: string;
  discount_amount: number;
  partner_name: string;
  max_uses: number;
  used_count: number;
  active: number;
  expires_at: string;
}

export function AdminCommerceTab({
  orders,
  promos,
  partners,
  blogs,
  section,
  onRefresh,
}: {
  orders: OrderItem[];
  promos: PromoCodeRow[];
  partners: PartnerLeadItem[];
  blogs: BlogItem[];
  section: "commerce" | "partners" | "blogs";
  onRefresh: () => void;
}) {
  const [newPromo, setNewPromo] = useState({
    code: "",
    kind: "discount",
    discount_amount: 50000,
    partner_name: "Wedding",
    max_uses: 100,
  });

  const [blogQuery, setBlogQuery] = useState("");
  const [creatingBlog, setCreatingBlog] = useState(false);
  const [editingBlog, setEditingBlog] = useState<BlogItem | null>(null);
  const [editBlogForm, setEditBlogForm] = useState({
    title: "",
    category: "bai-viet",
    excerpt: "",
    content_html: "",
    status: "published",
  });
  const [newBlog, setNewBlog] = useState({
    title: "",
    category: "bai-viet",
    excerpt: "",
    content_html: "",
  });

  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const flash = (type: "ok" | "err", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 3500);
  };

  const markOrderPaid = async (o: OrderItem) => {
    const res = await fetch(`/api/orders/${o.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payment_status: "paid", fulfillment_status: "completed" }),
    });
    if (!res.ok) return flash("err", "Không thể duyệt đơn.");
    flash("ok", `Đã xác nhận thanh toán đơn ${o.id}.`);
    onRefresh();
  };

  const deleteOrder = async (id: string) => {
    const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
    setConfirmKey(null);
    if (!res.ok) return flash("err", "Xóa đơn thất bại.");
    flash("ok", `Đã xóa đơn ${id}.`);
    onRefresh();
  };

  const createPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromo.code.trim()) return;
    const res = await fetch("/api/promos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPromo),
    });
    if (!res.ok) return flash("err", "Không thể tạo mã ưu đãi.");
    setNewPromo({ code: "", kind: "discount", discount_amount: 50000, partner_name: "Wedding", max_uses: 100 });
    flash("ok", "Đã tạo mã ưu đãi mới.");
    onRefresh();
  };

  const togglePromo = async (code: string) => {
    const res = await fetch("/api/promos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, action: "toggle" }),
    });
    if (res.ok) onRefresh();
  };

  const deletePromo = async (code: string) => {
    const res = await fetch("/api/promos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, action: "delete" }),
    });
    setConfirmKey(null);
    if (res.ok) onRefresh();
  };

  const updatePartner = async (id: number, status: string) => {
    const res = await fetch("/api/partners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) return flash("err", "Cập nhật đối tác thất bại.");
    onRefresh();
  };

  const createBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlog.title.trim()) return;
    const res = await fetch("/api/blogs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newBlog,
        content_html: newBlog.content_html || `<h1>${newBlog.title}</h1><p>${newBlog.excerpt}</p>`,
      }),
    });
    if (!res.ok) return flash("err", "Không thể xuất bản bài viết.");
    setNewBlog({ title: "", category: "bai-viet", excerpt: "", content_html: "" });
    setCreatingBlog(false);
    flash("ok", "Đã xuất bản bài viết mới!");
    onRefresh();
  };

  const openEditBlog = async (b: BlogItem) => {
    setEditingBlog(b);
    setEditBlogForm({
      title: b.title,
      category: b.category,
      excerpt: b.excerpt,
      content_html: b.content_html,
      status: b.status,
    });
    if (!b.content_html) {
      const res = await fetch(`/api/blogs/${b.slug}`);
      if (res.ok) {
        const { data } = await res.json();
        if (data) {
          setEditBlogForm({
            title: data.title,
            category: data.category,
            excerpt: data.excerpt,
            content_html: data.content_html,
            status: data.status,
          });
        }
      }
    }
  };

  const saveEditBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlog) return;
    const res = await fetch(`/api/blogs/${editingBlog.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editBlogForm),
    });
    if (!res.ok) return flash("err", "Lưu bài viết thất bại.");
    setEditingBlog(null);
    flash("ok", "Đã lưu thay đổi bài viết!");
    onRefresh();
  };

  const deleteBlog = async (slug: string) => {
    const res = await fetch(`/api/blogs/${slug}`, { method: "DELETE" });
    setConfirmKey(null);
    if (!res.ok) return flash("err", "Xóa bài viết thất bại.");
    flash("ok", "Đã xóa bài viết.");
    onRefresh();
  };

  const alertBox = feedback ? (
    <div
      className={`rounded-2xl px-4 py-2.5 text-xs font-bold border ${
        feedback.type === "ok"
          ? "bg-[var(--pastel-mint-soft)] border-[var(--pastel-mint)] text-[var(--pastel-mint-deep)]"
          : "bg-rose-50 border-rose-200 text-rose-700"
      }`}
    >
      {feedback.text}
    </div>
  ) : null;

  if (section === "partners") {
    return (
      <div className="space-y-4">
        {alertBox}
        <div className="rounded-3xl bg-white border border-[var(--pastel-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--pastel-mint-soft)]/50 text-xs uppercase text-[var(--pastel-muted)]">
                <tr>
                  <th className="py-3 px-4 text-left">Đơn vị / Studio</th>
                  <th className="py-3 px-4 text-left">Liên hệ</th>
                  <th className="py-3 px-4 text-left">Subdomain</th>
                  <th className="py-3 px-4 text-left">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Cập nhật</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pastel-border)]/60">
                {partners.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[var(--pastel-ink)] flex items-center gap-1.5">
                        <Building2 className="w-4 h-4 text-[var(--pastel-pink-deep)]" />
                        {p.studio_name}
                      </p>
                      <p className="text-xs text-[var(--pastel-muted)]">{p.business_type}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-semibold">{p.phone}</p>
                      <p className="text-[var(--pastel-muted)]">{p.email}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[var(--pastel-mint-deep)]">
                      {p.subdomain}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          p.status === "approved"
                            ? "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]"
                            : p.status === "contacted"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)]"
                        }`}
                      >
                        {p.status === "approved" ? "Đã duyệt" : p.status === "contacted" ? "Đã liên hệ" : "Chờ xử lý"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => updatePartner(p.id, "contacted")}
                        className="rounded-lg border border-[var(--pastel-border)] px-2.5 py-1 text-xs font-semibold cursor-pointer"
                      >
                        Đã gọi
                      </button>
                      <button
                        type="button"
                        onClick={() => updatePartner(p.id, "approved")}
                        className="rounded-lg bg-[var(--pastel-pink-deep)] px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                      >
                        Duyệt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (section === "blogs") {
    const filteredBlogs = blogs.filter((b) =>
      blogQuery.trim() ? b.title.toLowerCase().includes(blogQuery.trim().toLowerCase()) : true
    );
    return (
      <div className="space-y-4">
        {alertBox}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[var(--pastel-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={blogQuery}
              onChange={(e) => setBlogQuery(e.target.value)}
              placeholder={`Tìm trong ${blogs.length} bài viết...`}
              className="w-full rounded-full border border-[var(--pastel-border)] bg-white pl-9 pr-4 py-2 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setCreatingBlog(!creatingBlog)}
            className="inline-flex items-center gap-1.5 rounded-full bg-pastel-duo-strong px-5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Viết bài mới
          </button>
        </div>

        {creatingBlog && (
          <form
            onSubmit={createBlog}
            className="rounded-3xl bg-white border border-[var(--pastel-border-pink)] p-5 space-y-3"
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                required
                value={newBlog.title}
                onChange={(e) => setNewBlog({ ...newBlog, title: e.target.value })}
                placeholder="Tiêu đề bài viết *"
                className="sm:col-span-2 rounded-xl border border-[var(--pastel-border)] px-3.5 py-2 text-sm"
              />
              <select
                value={newBlog.category}
                onChange={(e) => setNewBlog({ ...newBlog, category: e.target.value })}
                className="rounded-xl border border-[var(--pastel-border)] px-3.5 py-2 text-sm bg-white"
              >
                <option value="bai-viet">Bài viết cưới</option>
                <option value="huong-dan">Hướng dẫn Wedding</option>
              </select>
            </div>
            <input
              value={newBlog.excerpt}
              onChange={(e) => setNewBlog({ ...newBlog, excerpt: e.target.value })}
              placeholder="Mô tả ngắn (excerpt)..."
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2 text-sm"
            />
            <textarea
              rows={4}
              value={newBlog.content_html}
              onChange={(e) => setNewBlog({ ...newBlog, content_html: e.target.value })}
              placeholder="Nội dung HTML hoặc văn bản..."
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-full bg-[var(--pastel-pink-deep)] px-6 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              Xuất bản bài viết
            </button>
          </form>
        )}

        {editingBlog && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={saveEditBlog}
              className="bg-white rounded-3xl max-w-xl w-full p-6 border border-[var(--pastel-border)] shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">
                  Chỉnh sửa bài viết
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingBlog(null)}
                  className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                required
                value={editBlogForm.title}
                onChange={(e) => setEditBlogForm({ ...editBlogForm, title: e.target.value })}
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3 text-sm">
                <select
                  value={editBlogForm.category}
                  onChange={(e) => setEditBlogForm({ ...editBlogForm, category: e.target.value })}
                  className="rounded-xl border border-[var(--pastel-border)] px-3 py-2 bg-white"
                >
                  <option value="bai-viet">Bài viết cưới</option>
                  <option value="huong-dan">Hướng dẫn Wedding</option>
                </select>
                <select
                  value={editBlogForm.status}
                  onChange={(e) => setEditBlogForm({ ...editBlogForm, status: e.target.value })}
                  className="rounded-xl border border-[var(--pastel-border)] px-3 py-2 bg-white"
                >
                  <option value="published">Hiển thị</option>
                  <option value="hidden">Đang ẩn</option>
                </select>
              </div>
              <input
                value={editBlogForm.excerpt}
                onChange={(e) => setEditBlogForm({ ...editBlogForm, excerpt: e.target.value })}
                placeholder="Mô tả ngắn..."
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2 text-sm"
              />
              <textarea
                rows={6}
                value={editBlogForm.content_html}
                onChange={(e) => setEditBlogForm({ ...editBlogForm, content_html: e.target.value })}
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2 text-xs font-mono"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBlog(null)}
                  className="rounded-full border border-[var(--pastel-border)] px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-pastel-duo-strong px-5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBlogs.map((b) => (
            <div
              key={b.slug}
              className="rounded-2xl bg-white border border-[var(--pastel-border)] p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-block rounded-full bg-[var(--pastel-mint-soft)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--pastel-mint-deep)]">
                    {b.category === "huong-dan" ? "Hướng dẫn" : "Bài viết"}
                  </span>
                  {b.status === "hidden" && (
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-500">
                      Đang ẩn
                    </span>
                  )}
                </div>
                <Link
                  href={`/blogs/${b.category}/${b.slug}`}
                  className="block font-bold text-sm text-[var(--pastel-ink)] hover:text-[var(--pastel-pink-deep)] line-clamp-2"
                >
                  {b.title}
                </Link>
                <p className="text-xs text-[var(--pastel-muted)] mt-1 line-clamp-2">{b.excerpt}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--pastel-border)]/50 text-xs">
                <span className="text-[var(--pastel-muted)]">{b.views} lượt đọc</span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => openEditBlog(b)}
                    className="text-[var(--pastel-mint-deep)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Sửa
                  </button>
                  {confirmKey === `blog:${b.slug}` ? (
                    <button
                      type="button"
                      onClick={() => deleteBlog(b.slug)}
                      onBlur={() => setConfirmKey(null)}
                      className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white cursor-pointer"
                    >
                      Xác nhận
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmKey(`blog:${b.slug}`)}
                      className="text-rose-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {alertBox}
      {/* Orders Table */}
      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] overflow-hidden">
        <div className="px-6 py-4 bg-pastel-duo/50 border-b border-[var(--pastel-border)] font-heading font-bold text-base text-[var(--pastel-ink)]">
          Đơn hàng &amp; Dịch vụ làm thiệp hộ 24h ({orders.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--pastel-mint-soft)]/50 text-xs uppercase text-[var(--pastel-muted)]">
              <tr>
                <th className="py-3 px-4 text-left">Mã đơn</th>
                <th className="py-3 px-4 text-left">Khách hàng</th>
                <th className="py-3 px-4 text-left">Gói</th>
                <th className="py-3 px-4 text-right">Số tiền</th>
                <th className="py-3 px-4 text-left">Thanh toán</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pastel-border)]/60">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 px-4 font-mono text-xs font-bold">{o.id}</td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-[var(--pastel-ink)]">{o.customer_name}</p>
                    <p className="text-xs text-[var(--pastel-muted)]">{o.customer_phone}</p>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className="font-semibold">{o.plan_code}</span>
                    {o.concierge_addon && (
                      <span className="ml-1.5 rounded-full bg-[var(--pastel-pink-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--pastel-pink-deep)]">
                        +Làm hộ 24h
                      </span>
                    )}
                    {o.note && <p className="text-[11px] text-[var(--pastel-muted)] mt-0.5 line-clamp-1">{o.note}</p>}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-[var(--pastel-pink-deep)]">
                    {o.amount.toLocaleString("vi-VN")}đ
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        o.payment_status === "paid"
                          ? "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {o.payment_status === "paid" ? "Đã thanh toán" : "Chờ thanh toán"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {o.payment_status !== "paid" && (
                        <button
                          type="button"
                          onClick={() => markOrderPaid(o)}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--pastel-mint-deep)] px-3 py-1 text-xs font-bold text-white cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Duyệt đơn
                        </button>
                      )}
                      {confirmKey === `ord:${o.id}` ? (
                        <button
                          type="button"
                          onClick={() => deleteOrder(o.id)}
                          onBlur={() => setConfirmKey(null)}
                          className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                        >
                          Xác nhận xóa
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmKey(`ord:${o.id}`)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Xóa đơn"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Promo & Partner Activation Codes */}
      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-6 space-y-5">
        <h3 className="font-heading font-bold text-base text-[var(--pastel-ink)] flex items-center gap-2">
          <Tag className="w-4 h-4 text-[var(--pastel-pink-deep)]" />
          Mã ưu đãi &amp; Mã kích hoạt đối tác
        </h3>

        <form onSubmit={createPromo} className="grid sm:grid-cols-5 gap-3">
          <input
            required
            value={newPromo.code}
            onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
            placeholder="MÃ CODE *"
            className="rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm uppercase font-mono"
          />
          <select
            value={newPromo.kind}
            onChange={(e) => setNewPromo({ ...newPromo, kind: e.target.value })}
            className="rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm bg-white"
          >
            <option value="discount">Giảm giá tiền</option>
            <option value="activation">Kích hoạt miễn phí</option>
          </select>
          <input
            type="number"
            min={0}
            value={newPromo.discount_amount}
            onChange={(e) => setNewPromo({ ...newPromo, discount_amount: Math.max(0, Number(e.target.value) || 0) })}
            placeholder="Số tiền giảm"
            className="rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm"
          />
          <input
            value={newPromo.partner_name}
            onChange={(e) => setNewPromo({ ...newPromo, partner_name: e.target.value })}
            placeholder="Tên chiến dịch / Studio"
            className="rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-pastel-duo-strong py-2 text-xs font-bold text-white cursor-pointer"
          >
            + Tạo mã
          </button>
        </form>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {promos.map((pr) => (
            <div
              key={pr.code}
              className="rounded-2xl bg-pastel-duo/50 border border-[var(--pastel-border)] p-4 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono font-extrabold text-sm text-[var(--pastel-pink-deep)]">
                    {pr.code}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePromo(pr.code)}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                        pr.active ? "bg-[var(--pastel-pink-deep)] text-white" : "bg-stone-200 text-stone-600"
                      }`}
                    >
                      {pr.active ? "Đang bật" : "Tạm tắt"}
                    </button>
                    {confirmKey === `promo:${pr.code}` ? (
                      <button
                        type="button"
                        onClick={() => deletePromo(pr.code)}
                        onBlur={() => setConfirmKey(null)}
                        className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                      >
                        Xóa?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmKey(`promo:${pr.code}`)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                        title="Xóa mã"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-[var(--pastel-muted)] mt-1">{pr.partner_name}</p>
              </div>
              <p className="text-xs font-semibold text-[var(--pastel-ink)]">
                {pr.kind === "activation"
                  ? "Miễn phí 100%"
                  : `Giảm ${pr.discount_amount.toLocaleString("vi-VN")}đ`}{" "}
                · Đã dùng {pr.used_count}/{pr.max_uses}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
