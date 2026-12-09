"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, Star, Eye, EyeOff, Trash2, Sparkles, ArrowUpCircle, Pencil, X, Upload, Copy, Code2 } from "lucide-react";
import type { ProjectItem, TemplateItem } from "@/lib/types";

const PRODUCT_META: Record<"thiep" | "slide" | "led", { label: string; short: string; defaultOrientation: string }> = {
  thiep: { label: "Thiệp cưới", short: "Thiệp cưới", defaultOrientation: "doc" },
  slide: { label: "Slide dạm ngõ", short: "Slide dạm ngõ", defaultOrientation: "ngang" },
  led: { label: "Màn LED sao rơi", short: "Màn LED", defaultOrientation: "ngang" },
};

function extractImageUrlsFromHtml(html: string): string[] {
  if (!html) return [];
  const matches = html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi);
  const unique: string[] = [];
  for (const m of matches) {
    const src = m[1]?.trim();
    if (src && !unique.includes(src)) unique.push(src);
  }
  return unique;
}

export function AdminTemplatesTab({
  templates,
  onRefresh,
}: {
  templates: TemplateItem[];
  onRefresh: () => void;
}) {
  const [query, setQuery] = useState("");
  const [productFilter, setProductFilter] = useState<"all" | "thiep" | "slide" | "led">("all");
  const [limit, setLimit] = useState(40);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [editingTpl, setEditingTpl] = useState<TemplateItem | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [showCreateHtml, setShowCreateHtml] = useState(false);
  const [showEditHtml, setShowEditHtml] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [newTpl, setNewTpl] = useState({
    name: "",
    product: "thiep" as "thiep" | "slide" | "led",
    orientation: "doc",
    colors: "hong,kem,trang",
    description: "",
    thumbnail_url: "",
    preview_url: "",
    clone_from_id: "",
    status: "published" as "published" | "hidden",
    featured: true,
    canvas_html: "",
  });

  const [editForm, setEditForm] = useState({
    name: "",
    product: "thiep" as "thiep" | "slide" | "led",
    orientation: "doc",
    colors: "",
    description: "",
    thumbnail_url: "",
    preview_url: "",
    status: "published" as string,
    featured: false,
    sort_order: 0,
    canvas_html: "",
  });

  const counts = useMemo(() => {
    return {
      all: templates.length,
      thiep: templates.filter((t) => t.product === "thiep").length,
      slide: templates.filter((t) => t.product === "slide").length,
      led: templates.filter((t) => t.product === "led").length,
    };
  }, [templates]);

  const filtered = templates.filter((t) => {
    if (productFilter !== "all" && t.product !== productFilter) return false;
    const q = query.trim().toLowerCase();
    if (q && !t.name.toLowerCase().includes(q) && !t.slug.toLowerCase().includes(q)) return false;
    return true;
  });

  const cloneCandidates = useMemo(() => {
    const sameProduct = templates.filter((t) => t.product === newTpl.product);
    const others = templates.filter((t) => t.product !== newTpl.product);
    return [...sameProduct, ...others];
  }, [templates, newTpl.product]);

  const editCanvasImages = useMemo(
    () => extractImageUrlsFromHtml(editForm.canvas_html),
    [editForm.canvas_html]
  );

  const flash = (type: "ok" | "err", text: string) => {
    setActionMsg({ type, text });
    setTimeout(() => setActionMsg(null), 4000);
  };

  const uploadImage = async (file: File, fieldKey: string, onSuccess: (url: string) => void) => {
    setUploadingField(fieldKey);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.url) {
        flash("err", json.error || "Tải ảnh lên thất bại.");
        return;
      }
      onSuccess(json.url);
      flash("ok", "Đã tải ảnh lên thành công.");
    } catch {
      flash("err", "Lỗi kết nối khi tải ảnh lên.");
    } finally {
      setUploadingField(null);
    }
  };

  const toggleFeatured = async (t: TemplateItem) => {
    const res = await fetch(`/api/templates/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featured: !t.featured }),
    });
    if (!res.ok) return flash("err", "Không thể cập nhật trạng thái nổi bật.");
    onRefresh();
  };

  const toggleStatus = async (t: TemplateItem) => {
    const res = await fetch(`/api/templates/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: t.status === "published" ? "hidden" : "published" }),
    });
    if (!res.ok) return flash("err", "Không thể cập nhật hiển thị.");
    onRefresh();
  };

  const deleteTpl = async (id: string) => {
    const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
    setConfirmDeleteId(null);
    if (!res.ok) return flash("err", "Xóa mẫu thất bại.");
    flash("ok", "Đã xóa mẫu khỏi hệ thống.");
    onRefresh();
  };

  const openCreateForm = () => {
    const defaultProd = productFilter === "all" ? "thiep" : productFilter;
    const firstMatch = templates.find((t) => t.product === defaultProd);
    setNewTpl({
      name: "",
      product: defaultProd,
      orientation: PRODUCT_META[defaultProd].defaultOrientation,
      colors: "hong,kem,trang",
      description: "",
      thumbnail_url: "",
      preview_url: "",
      clone_from_id: firstMatch?.id || "",
      status: "published",
      featured: true,
      canvas_html: "",
    });
    setCreating(!creating);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTpl.name.trim() || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTpl.name.trim(),
          product: newTpl.product,
          orientation: newTpl.orientation,
          colors: newTpl.colors.split(",").map((s) => s.trim()).filter(Boolean),
          description: newTpl.description.trim(),
          thumbnail_url: newTpl.thumbnail_url.trim() || undefined,
          preview_url: newTpl.preview_url.trim() || undefined,
          clone_from_id: newTpl.clone_from_id || undefined,
          status: newTpl.status,
          featured: newTpl.featured,
          canvas_html: newTpl.canvas_html.trim() ? newTpl.canvas_html : undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return flash("err", err.error || "Không thể tạo mẫu mới.");
      }
      setCreating(false);
      setShowCreateHtml(false);
      flash("ok", `Đã thêm ${PRODUCT_META[newTpl.product].label} mới vào kho!`);
      onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = async (t: TemplateItem) => {
    setEditingTpl(t);
    setShowEditHtml(false);
    setEditForm({
      name: t.name,
      product: t.product,
      orientation: t.orientation,
      colors: t.colors.join(","),
      description: t.description,
      thumbnail_url: t.thumbnail_url,
      preview_url: t.preview_url,
      status: t.status,
      featured: t.featured,
      sort_order: t.sort_order ?? 0,
      canvas_html: t.canvas_html || "",
    });
    setLoadingEdit(true);
    try {
      const res = await fetch(`/api/templates/${t.id}`);
      if (res.ok) {
        const json = await res.json();
        const full = json.data as TemplateItem | undefined;
        if (full) {
          setEditForm({
            name: full.name,
            product: full.product,
            orientation: full.orientation,
            colors: full.colors.join(","),
            description: full.description,
            thumbnail_url: full.thumbnail_url,
            preview_url: full.preview_url,
            status: full.status,
            featured: full.featured,
            sort_order: full.sort_order ?? 0,
            canvas_html: full.canvas_html || "",
          });
        }
      }
    } finally {
      setLoadingEdit(false);
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTpl || !editForm.name.trim() || saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/templates/${editingTpl.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name.trim(),
          product: editForm.product,
          orientation: editForm.orientation,
          colors: editForm.colors.split(",").map((s) => s.trim()).filter(Boolean),
          description: editForm.description.trim(),
          thumbnail_url: editForm.thumbnail_url.trim() || editingTpl.thumbnail_url,
          preview_url: editForm.preview_url.trim() || editingTpl.preview_url,
          status: editForm.status,
          featured: editForm.featured,
          sort_order: Number(editForm.sort_order) || 0,
          canvas_html: editForm.canvas_html,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return flash("err", err.error || "Lưu cập nhật mẫu thất bại.");
      }
      setEditingTpl(null);
      flash("ok", "Đã cập nhật thông tin mẫu!");
      onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {actionMsg && (
        <div
          className={`rounded-2xl px-4 py-2.5 text-xs font-bold border ${
            actionMsg.type === "ok"
              ? "bg-[var(--pastel-mint-soft)] border-[var(--pastel-mint)] text-[var(--pastel-mint-deep)]"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {actionMsg.text}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "thiep", "slide", "led"] as const).map((key) => {
            const label = key === "all" ? "Tất cả" : PRODUCT_META[key].label;
            const active = productFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setProductFilter(key)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-pastel-duo-strong text-white shadow-xs"
                    : "bg-white border border-[var(--pastel-border)] text-[var(--pastel-ink)] hover:border-[var(--pastel-pink-deep)]"
                }`}
              >
                {label} ({counts[key]})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 rounded-full bg-pastel-duo-strong px-5 py-2 text-xs font-bold text-white cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {creating ? "Đóng form thêm" : "Thêm mẫu mới"}
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[var(--pastel-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm tên mẫu hoặc slug..."
          className="w-full rounded-full border border-[var(--pastel-border)] bg-white pl-9 pr-4 py-2 text-sm"
        />
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl bg-white border border-[var(--pastel-border-pink)] p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-base text-[var(--pastel-ink)]">
              Thêm mẫu mới (Thiệp cưới / Slide dạm ngõ / Màn LED sao rơi)
            </h3>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="p-1 rounded-full hover:bg-stone-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold mb-1">Tên mẫu *</label>
              <input
                required
                value={newTpl.name}
                onChange={(e) => setNewTpl({ ...newTpl, name: e.target.value })}
                placeholder="VD: Dạm Ngõ Sen Hồng / LED Sao Rơi Hoàng Kim"
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Loại sản phẩm</label>
              <select
                value={newTpl.product}
                onChange={(e) => {
                  const p = e.target.value as "thiep" | "slide" | "led";
                  const firstMatch = templates.find((t) => t.product === p);
                  setNewTpl({
                    ...newTpl,
                    product: p,
                    orientation: PRODUCT_META[p].defaultOrientation,
                    clone_from_id: firstMatch?.id || newTpl.clone_from_id,
                  });
                }}
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm bg-white"
              >
                <option value="thiep">Thiệp cưới</option>
                <option value="slide">Slide dạm ngõ</option>
                <option value="led">Màn LED sao rơi</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Kiểu trang / Khung</label>
              <select
                value={newTpl.orientation}
                onChange={(e) => setNewTpl({ ...newTpl, orientation: e.target.value })}
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm bg-white"
              >
                <option value="doc">Cuộn dọc</option>
                <option value="ngang">Lật trang / 16:9</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold mb-1">
                <Copy className="w-3 h-3 inline mr-1" />
                Sao chép bố cục từ mẫu có sẵn
              </label>
              <select
                value={newTpl.clone_from_id}
                onChange={(e) => setNewTpl({ ...newTpl, clone_from_id: e.target.value })}
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm bg-white"
              >
                <option value="">-- Tự nhập HTML trống --</option>
                {cloneCandidates.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{PRODUCT_META[t.product]?.short || t.product}] {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Tag màu sắc</label>
              <input
                value={newTpl.colors}
                onChange={(e) => setNewTpl({ ...newTpl, colors: e.target.value })}
                placeholder="hong,kem,trang"
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1">Trạng thái</label>
              <select
                value={newTpl.status}
                onChange={(e) => setNewTpl({ ...newTpl, status: e.target.value as "published" | "hidden" })}
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm bg-white"
              >
                <option value="published">Hiển thị công khai</option>
                <option value="hidden">Tạm ẩn</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold mb-1">Ảnh đại diện (Thumbnail)</label>
              <div className="flex items-center gap-2">
                <input
                  value={newTpl.thumbnail_url}
                  onChange={(e) => setNewTpl({ ...newTpl, thumbnail_url: e.target.value })}
                  placeholder="/api/uploads/... hoặc để trống dùng ảnh mẫu sao chép"
                  className="flex-1 rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-xs"
                />
                <label className="inline-flex items-center gap-1 rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-xs font-bold hover:bg-stone-50 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingField === "create-thumb" ? "Đang tải..." : "Tải ảnh"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        uploadImage(f, "create-thumb", (url) =>
                          setNewTpl((prev) => ({
                            ...prev,
                            thumbnail_url: url,
                            preview_url: prev.preview_url || url,
                          }))
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold mb-1">Ảnh xem trước (Preview)</label>
              <div className="flex items-center gap-2">
                <input
                  value={newTpl.preview_url}
                  onChange={(e) => setNewTpl({ ...newTpl, preview_url: e.target.value })}
                  placeholder="/api/uploads/... hoặc để trống"
                  className="flex-1 rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-xs"
                />
                <label className="inline-flex items-center gap-1 rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-xs font-bold hover:bg-stone-50 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingField === "create-preview" ? "Đang tải..." : "Tải ảnh"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        uploadImage(f, "create-preview", (url) =>
                          setNewTpl((prev) => ({ ...prev, preview_url: url }))
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold mb-1">Mô tả ngắn</label>
              <input
                value={newTpl.description}
                onChange={(e) => setNewTpl({ ...newTpl, description: e.target.value })}
                placeholder="Tone cổ điển Hàn – Âu thanh lịch, hiển thị sắc nét..."
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={newTpl.featured}
                  onChange={(e) => setNewTpl({ ...newTpl, featured: e.target.checked })}
                />
                Đánh dấu nổi bật
              </label>
              <button
                type="button"
                onClick={() => setShowCreateHtml(!showCreateHtml)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pastel-mint-deep)] hover:underline cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                {showCreateHtml ? "Ẩn mã HTML" : "Nhập mã HTML tùy chỉnh"}
              </button>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[var(--pastel-pink-deep)] py-2 px-6 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              {saving ? "Đang tạo..." : "Tạo mẫu"}
            </button>
          </div>

          {showCreateHtml && (
            <div>
              <label className="block text-[11px] font-bold mb-1">
                Mã HTML Canvas (để trống nếu dùng bố cục sao chép)
              </label>
              <textarea
                rows={5}
                value={newTpl.canvas_html}
                onChange={(e) => setNewTpl({ ...newTpl, canvas_html: e.target.value })}
                placeholder="<div class='...'>...</div>"
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-xs font-mono"
              />
            </div>
          )}
        </form>
      )}

      {editingTpl && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleEditSave}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 border border-[var(--pastel-border)] shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">
                Chỉnh sửa mẫu: {editingTpl.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTpl(null)}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">Tên mẫu *</label>
                  <input
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Thứ tự ưu tiên</label>
                  <input
                    type="number"
                    value={editForm.sort_order}
                    onChange={(e) => setEditForm({ ...editForm, sort_order: Number(e.target.value) || 0 })}
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Sản phẩm</label>
                  <select
                    value={editForm.product}
                    onChange={(e) =>
                      setEditForm({ ...editForm, product: e.target.value as "thiep" | "slide" | "led" })
                    }
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 bg-white"
                  >
                    <option value="thiep">Thiệp cưới</option>
                    <option value="slide">Slide dạm ngõ</option>
                    <option value="led">Màn LED sao rơi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Định hướng</label>
                  <select
                    value={editForm.orientation}
                    onChange={(e) => setEditForm({ ...editForm, orientation: e.target.value })}
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 bg-white"
                  >
                    <option value="doc">Cuộn dọc</option>
                    <option value="ngang">Lật trang / 16:9</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Trạng thái</label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm({ ...editForm, status: e.target.value as "published" | "hidden" })
                    }
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 bg-white"
                  >
                    <option value="published">Hiển thị</option>
                    <option value="hidden">Đã ẩn</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Ảnh đại diện (Thumbnail)</label>
                  <div className="flex items-center gap-2">
                    {editForm.thumbnail_url && (
                      <img
                        src={editForm.thumbnail_url}
                        alt="thumb"
                        className="w-10 h-10 rounded-lg object-cover border border-[var(--pastel-border)] shrink-0"
                      />
                    )}
                    <input
                      value={editForm.thumbnail_url}
                      onChange={(e) => setEditForm({ ...editForm, thumbnail_url: e.target.value })}
                      className="flex-1 min-w-0 rounded-xl border border-[var(--pastel-border)] px-2.5 py-1.5 text-xs"
                    />
                    <label className="inline-flex items-center gap-1 rounded-xl border border-[var(--pastel-border)] px-2.5 py-1.5 text-xs font-bold hover:bg-stone-50 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            uploadImage(f, "edit-thumb", (url) =>
                              setEditForm((prev) => ({ ...prev, thumbnail_url: url }))
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Ảnh xem trước (Preview)</label>
                  <div className="flex items-center gap-2">
                    {editForm.preview_url && (
                      <img
                        src={editForm.preview_url}
                        alt="preview"
                        className="w-10 h-10 rounded-lg object-cover border border-[var(--pastel-border)] shrink-0"
                      />
                    )}
                    <input
                      value={editForm.preview_url}
                      onChange={(e) => setEditForm({ ...editForm, preview_url: e.target.value })}
                      className="flex-1 min-w-0 rounded-xl border border-[var(--pastel-border)] px-2.5 py-1.5 text-xs"
                    />
                    <label className="inline-flex items-center gap-1 rounded-xl border border-[var(--pastel-border)] px-2.5 py-1.5 text-xs font-bold hover:bg-stone-50 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            uploadImage(f, "edit-preview", (url) =>
                              setEditForm((prev) => ({ ...prev, preview_url: url }))
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Tag màu sắc (phân cách dấu phẩy)</label>
                <input
                  value={editForm.colors}
                  onChange={(e) => setEditForm({ ...editForm, colors: e.target.value })}
                  className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Mô tả ngắn</label>
                <textarea
                  rows={2}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.featured}
                  onChange={(e) => setEditForm({ ...editForm, featured: e.target.checked })}
                />
                Hiển thị trong mục Nổi bật
              </label>

              {loadingEdit ? (
                <p className="text-xs text-[var(--pastel-muted)]">Đang tải chi tiết ảnh & mã HTML của mẫu...</p>
              ) : (
                <>
                  {editCanvasImages.length > 0 && (
                    <div className="rounded-2xl border border-[var(--pastel-border)] p-3 space-y-2 bg-stone-50/60">
                      <p className="text-xs font-bold text-[var(--pastel-ink)]">
                        Thay nhanh hình ảnh bên trong mẫu ({editCanvasImages.length} ảnh)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                        {editCanvasImages.map((imgUrl, idx) => (
                          <div
                            key={`${imgUrl}-${idx}`}
                            className="flex items-center gap-2 rounded-xl bg-white border border-[var(--pastel-border)] p-1.5"
                          >
                            <img src={imgUrl} alt={`slot-${idx + 1}`} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                            <label className="flex-1 text-[11px] font-bold text-[var(--pastel-pink-deep)] hover:underline cursor-pointer truncate">
                              {uploadingField === `slot-${idx}` ? "Đang tải..." : `Đổi ảnh #${idx + 1}`}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) {
                                    uploadImage(f, `slot-${idx}`, (newUrl) =>
                                      setEditForm((prev) => ({
                                        ...prev,
                                        canvas_html: prev.canvas_html.split(imgUrl).join(newUrl),
                                      }))
                                    );
                                  }
                                }}
                              />
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <button
                      type="button"
                      onClick={() => setShowEditHtml(!showEditHtml)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pastel-mint-deep)] hover:underline cursor-pointer"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      {showEditHtml ? "Ẩn mã HTML Canvas" : "Chỉnh sửa mã HTML Canvas"}
                    </button>
                    {showEditHtml && (
                      <textarea
                        rows={6}
                        value={editForm.canvas_html}
                        onChange={(e) => setEditForm({ ...editForm, canvas_html: e.target.value })}
                        className="mt-2 w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2 text-xs font-mono"
                      />
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTpl(null)}
                className="rounded-full border border-[var(--pastel-border)] px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-pastel-duo-strong px-5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {saving ? "Đang lưu..." : "Lưu cập nhật"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--pastel-mint-soft)]/50 text-xs uppercase text-[var(--pastel-muted)]">
              <tr>
                <th className="py-3 px-4 text-left">Mẫu</th>
                <th className="py-3 px-4 text-left">Loại</th>
                <th className="py-3 px-4 text-right">Xem / Dùng</th>
                <th className="py-3 px-4 text-center">Nổi bật</th>
                <th className="py-3 px-4 text-center">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pastel-border)]/60">
              {filtered.slice(0, limit).map((t) => (
                <tr key={t.id} className="hover:bg-[var(--pastel-pink-soft)]/20">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={t.thumbnail_url}
                        alt={t.name}
                        className="h-12 w-10 rounded-lg object-cover border border-[var(--pastel-border)] shrink-0"
                      />
                      <div>
                        <Link
                          href={`/p/template/${t.slug}`}
                          className="font-bold text-[var(--pastel-ink)] hover:text-[var(--pastel-pink-deep)]"
                        >
                          {t.name}
                        </Link>
                        <p className="text-[11px] text-[var(--pastel-muted)]">{t.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-xs">
                    <span className="rounded-full bg-[var(--pastel-mint-soft)] px-2.5 py-0.5 font-semibold text-[var(--pastel-mint-deep)]">
                      {PRODUCT_META[t.product]?.short || t.product} · {t.orientation}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right text-xs">
                    <strong>{t.view_count.toLocaleString("vi-VN")}</strong> /{" "}
                    <span className="text-[var(--pastel-pink-deep)] font-bold">
                      {t.reuse_count.toLocaleString("vi-VN")}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => toggleFeatured(t)}
                      className={`p-1.5 rounded-full cursor-pointer ${
                        t.featured ? "bg-amber-100 text-amber-500" : "text-stone-300 hover:text-amber-400"
                      }`}
                      title="Đánh dấu nổi bật"
                    >
                      <Star className={`w-4 h-4 ${t.featured ? "fill-current" : ""}`} />
                    </button>
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => toggleStatus(t)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                        t.status === "published"
                          ? "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]"
                          : "bg-stone-100 text-stone-500"
                      }`}
                    >
                      {t.status === "published" ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      {t.status === "published" ? "Hiển thị" : "Đã ẩn"}
                    </button>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(t)}
                        className="p-1.5 rounded-lg text-[var(--pastel-mint-deep)] hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
                        title="Sửa mẫu"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {confirmDeleteId === t.id ? (
                        <button
                          type="button"
                          onClick={() => deleteTpl(t.id)}
                          onBlur={() => setConfirmDeleteId(null)}
                          className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                        >
                          Xác nhận xóa
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(t.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                          title="Xóa mẫu"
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
        <div className="px-4 py-3 border-t border-[var(--pastel-border)]/60 flex items-center justify-between text-xs text-[var(--pastel-muted)]">
          <span>
            Đang hiển thị <strong>{Math.min(limit, filtered.length)}</strong> / {filtered.length} mẫu
          </span>
          {limit < filtered.length && (
            <button
              type="button"
              onClick={() => setLimit((l) => l + 40)}
              className="rounded-full border border-[var(--pastel-border)] px-4 py-1.5 font-bold text-[var(--pastel-pink-deep)] hover:bg-[var(--pastel-pink-soft)] cursor-pointer"
            >
              Xem thêm ({filtered.length - limit} mẫu)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminProjectsTab({
  projects,
  onRefresh,
}: {
  projects: ProjectItem[];
  onRefresh: () => void;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(40);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const filtered = projects.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.groom_name.toLowerCase().includes(q) ||
      p.bride_name.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q)
    );
  });

  const togglePlan = async (p: ProjectItem) => {
    const res = await fetch(`/api/projects/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: p.plan === "pro" ? "trial" : "pro" }),
    });
    if (!res.ok) setActionMsg("Cập nhật gói thất bại.");
    else onRefresh();
  };

  const deleteProj = async (id: string) => {
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    setConfirmDeleteId(null);
    if (!res.ok) setActionMsg("Không thể xóa thiệp.");
    else onRefresh();
  };

  return (
    <div className="space-y-4">
      {actionMsg && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700">
          {actionMsg}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-[var(--pastel-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm thiệp, chú rể, cô dâu hoặc mã..."
            className="w-full rounded-full border border-[var(--pastel-border)] bg-white pl-9 pr-4 py-2 text-sm"
          />
        </div>
        <Link
          href="/editor/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-pastel-duo-strong px-5 py-2 text-xs font-bold text-white"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Tạo thiệp hộ khách
        </Link>
      </div>

      <div className="rounded-3xl bg-white border border-[var(--pastel-border)] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--pastel-pink-soft)]/50 text-xs uppercase text-[var(--pastel-muted)]">
              <tr>
                <th className="py-3 px-4 text-left">Thiệp cặp đôi</th>
                <th className="py-3 px-4 text-left">Gói</th>
                <th className="py-3 px-4 text-right">Lượt xem / Lời chúc</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--pastel-border)]/60">
              {filtered.slice(0, limit).map((p) => (
                <tr key={p.id} className="hover:bg-[var(--pastel-mint-soft)]/20">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.thumbnail_url}
                        alt={p.name}
                        className="h-11 w-9 rounded-lg object-cover border border-[var(--pastel-border)] shrink-0"
                      />
                      <div>
                        <Link
                          href={`/p/project/${p.id}`}
                          className="font-bold text-[var(--pastel-ink)] hover:text-[var(--pastel-pink-deep)]"
                        >
                          {p.name}
                        </Link>
                        <p className="text-[11px] text-[var(--pastel-muted)]">
                          {p.groom_name} &amp; {p.bride_name} · {p.id}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => togglePlan(p)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                        p.plan === "pro"
                          ? "bg-[var(--pastel-mint-soft)] text-[var(--pastel-mint-deep)]"
                          : "bg-[var(--pastel-pink-soft)] text-[var(--pastel-pink-deep)]"
                      }`}
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      {p.plan === "pro" ? "Vĩnh viễn (Pro)" : "Dùng thử"}
                    </button>
                  </td>
                  <td className="py-2.5 px-4 text-right text-xs">
                    {p.view_count.toLocaleString("vi-VN")} xem · {p.comment_count} chúc
                  </td>
                  <td className="py-2.5 px-4 text-right space-x-2">
                    <Link
                      href={`/editor/${p.id}`}
                      className="text-xs font-semibold text-[var(--pastel-mint-deep)] hover:underline"
                    >
                      Sửa
                    </Link>
                    {confirmDeleteId === p.id ? (
                      <button
                        type="button"
                        onClick={() => deleteProj(p.id)}
                        onBlur={() => setConfirmDeleteId(null)}
                        className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                      >
                        Xác nhận xóa
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Xóa thiệp"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-[var(--pastel-border)]/60 flex items-center justify-between text-xs text-[var(--pastel-muted)]">
          <span>
            Đang hiển thị <strong>{Math.min(limit, filtered.length)}</strong> / {filtered.length} thiệp
          </span>
          {limit < filtered.length && (
            <button
              type="button"
              onClick={() => setLimit((l) => l + 40)}
              className="rounded-full border border-[var(--pastel-border)] px-4 py-1.5 font-bold text-[var(--pastel-pink-deep)] hover:bg-[var(--pastel-pink-soft)] cursor-pointer"
            >
              Xem thêm ({filtered.length - limit} thiệp)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
