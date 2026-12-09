"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Save,
  Eye,
  Sparkles,
  Users,
  MessageSquareHeart,
  QrCode,
  Copy,
  Check,
  ArrowLeft,
  ImagePlus,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Smartphone,
  LayoutTemplate,
} from "lucide-react";
import type { ProjectItem, RsvpItem, TemplateItem, WishItem } from "@/lib/types";

function extractEditablePhotos(html: string): string[] {
  if (!html) return [];
  const seen = new Set<string>();
  const urls: string[] = [];
  const regex = /<img[^>]+src=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(html)) !== null) {
    const src = m[1].trim();
    if (!src || src.startsWith("data:image/svg")) continue;
    if (/\.svg(\?|$)/i.test(src)) continue;
    if (!seen.has(src)) {
      seen.add(src);
      urls.push(src);
    }
    if (urls.length >= 8) break;
  }
  return urls;
}

function applyPhotoReplacements(html: string, map: Record<string, string>): string {
  let out = html;
  for (const [orig, next] of Object.entries(map)) {
    if (orig && next && orig !== next) {
      out = out.split(orig).join(next);
    }
  }
  return out;
}

export function InvitationEditorClient({
  initialProject,
  initialTemplate,
  templates,
  initialRsvps,
  initialWishes,
}: {
  initialProject: ProjectItem | null;
  initialTemplate?: TemplateItem | null;
  templates: TemplateItem[];
  initialRsvps: RsvpItem[];
  initialWishes: WishItem[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"edit" | "guests" | "wishes">("edit");
  const [previewMode, setPreviewMode] = useState<"canvas" | "card">("canvas");
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [guestNameInput, setGuestNameInput] = useState("Anh Minh & Chị Lan");
  const [copiedLink, setCopiedLink] = useState(false);

  const [templateCanvas, setTemplateCanvas] = useState<string>(
    initialTemplate?.canvas_html || initialProject?.canvas_html || ""
  );
  const [templateFontsCss, setTemplateFontsCss] = useState<string>(
    initialTemplate?.fonts_css || initialProject?.fonts_css || ""
  );
  const [customThumb, setCustomThumb] = useState<string>(
    initialProject?.thumbnail_url || initialTemplate?.thumbnail_url || "/assets/templates/6a6b45736ff64ef8a34612fd/thumb.jpg"
  );
  const [photoMap, setPhotoMap] = useState<Record<string, string>>(
    ((initialProject?.custom_data?.photoReplacements as Record<string, string> | undefined) || {})
  );
  const [currentPage, setCurrentPage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const canvasRootRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState({
    id: initialProject?.id || "",
    template_id: initialProject?.template_id || initialTemplate?.id || templates[0]?.id || "6a6b45736ff64ef8a34612fd",
    name: initialProject?.name || "Thiệp cưới Minh Khang & Bảo Ngọc",
    groom_name: initialProject?.groom_name || "Minh Khang",
    bride_name: initialProject?.bride_name || "Bảo Ngọc",
    wedding_date: initialProject?.wedding_date || "2026-12-27",
    ceremonyTime: String(initialProject?.custom_data?.ceremonyTime || "11:00 - Chủ Nhật, 27/12/2026"),
    venue: initialProject?.venue || "Trung tâm Tiệc cưới Pastel Garden, Hà Nội",
    story: String(
      initialProject?.custom_data?.story ||
        "Trân trọng kính mời Quý khách tới dự bữa tiệc chung vui cùng gia đình hai bên."
    ),
    groomBank: initialProject?.qr_accounts?.[0]?.bank || "Vietcombank",
    groomAcc: initialProject?.qr_accounts?.[0]?.accountNumber || "9988668899",
    brideBank: initialProject?.qr_accounts?.[1]?.bank || "Techcombank",
    brideAcc: initialProject?.qr_accounts?.[1]?.accountNumber || "190388886666",
  });

  const activeTemplate = templates.find((t) => t.id === form.template_id) || templates[0];

  const handleTemplateChange = async (nextTplId: string) => {
    setForm((prev) => ({ ...prev, template_id: nextTplId }));
    setPhotoMap({});
    setCurrentPage(0);
    try {
      const res = await fetch(`/api/templates/${encodeURIComponent(nextTplId)}`);
      if (!res.ok) return;
      const json = (await res.json()) as { data?: TemplateItem };
      if (json.data) {
        setTemplateCanvas(json.data.canvas_html || "");
        setTemplateFontsCss(json.data.fonts_css || "");
        setCustomThumb(json.data.thumbnail_url || "/assets/templates/6a6b45736ff64ef8a34612fd/thumb.jpg");
      }
    } catch {
      // Keep existing canvas if fetch fails.
    }
  };

  const photoSlots = useMemo(() => extractEditablePhotos(templateCanvas), [templateCanvas]);

  const liveCanvasHtml = useMemo(() => {
    const cleaned = (templateCanvas || "").replace(/\d+:T[0-9a-f]+,@font-face[\s\S]*$/i, "");
    return applyPhotoReplacements(cleaned, photoMap);
  }, [templateCanvas, photoMap]);

  const sanitizedCanvasObj = useMemo(() => ({ __html: liveCanvasHtml }), [liveCanvasHtml]);
  const fontsCssObj = useMemo(
    () => (templateFontsCss ? { __html: templateFontsCss } : null),
    [templateFontsCss]
  );

  // Compute canvas dimensions & scale cleanly inside 364px phone preview
  const isStageMedia = Boolean(activeTemplate && activeTemplate.product !== "thiep");
  const dimWMatch = liveCanvasHtml.match(/width:\s*(\d+(?:\.\d+)?)px/);
  const dimHMatch = liveCanvasHtml.match(/height:\s*(\d+(?:\.\d+)?)px/);
  const baseCanvasW = (dimWMatch ? Number(dimWMatch[1]) : 0) || (isStageMedia ? 1920 : 380);
  const baseCanvasH = (dimHMatch ? Number(dimHMatch[1]) : 0) || (isStageMedia ? 1080 : 1200);
  const previewFrameW = 364;
  const scaleRatio = previewFrameW / baseCanvasW;

  useEffect(() => {
    const root = canvasRootRef.current;
    if (!root) return;
    const pages = Array.from(root.querySelectorAll<HTMLElement>("[data-page-index]")).sort(
      (a, b) => Number(a.getAttribute("data-page-index") || 0) - Number(b.getAttribute("data-page-index") || 0)
    );
    setPageCount(pages.length || 1);
    if (pages.length > 1) {
      const safePage = Math.min(currentPage, pages.length - 1);
      pages.forEach((p, idx) => {
        if (idx === safePage) {
          p.style.display = "";
          p.style.opacity = "1";
          p.style.pointerEvents = "auto";
          p.style.zIndex = "2";
        } else {
          p.style.display = "none";
          p.style.opacity = "0";
          p.style.pointerEvents = "none";
          p.style.zIndex = "0";
        }
      });
    }
  }, [liveCanvasHtml, currentPage, previewMode]);

  const uploadPhotoFile = async (file: File, target: "thumb" | string) => {
    setUploadingSlot(target);
    setSaveError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !data.url) {
        setSaveError(data.error || "Tải ảnh lên thất bại.");
        return;
      }
      if (target === "thumb") {
        setCustomThumb(data.url);
      } else {
        setPhotoMap((prev) => ({ ...prev, [target]: data.url! }));
        // If replacing the first photo in template, also sync cover thumbnail if not customized yet
        if (photoSlots[0] === target) {
          setCustomThumb(data.url);
        }
      }
      setSavedToast("Đã cập nhật hình ảnh vào bản xem trước!");
      setTimeout(() => setSavedToast(null), 2500);
    } catch {
      setSaveError("Lỗi kết nối khi tải ảnh lên.");
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const qr_accounts = [
        {
          id: "qr-groom",
          bank: form.groomBank,
          name: form.groom_name.toUpperCase(),
          accountNumber: form.groomAcc,
          displayName: "Nhà trai / Chú rể",
          qrCode: "/qr-presets/qr-mau.png",
        },
        {
          id: "qr-bride",
          bank: form.brideBank,
          name: form.bride_name.toUpperCase(),
          accountNumber: form.brideAcc,
          displayName: "Nhà gái / Cô dâu",
          qrCode: "/qr-presets/qr-mau.png",
        },
      ];

      const payload = {
        template_id: form.template_id,
        name: form.name,
        groom_name: form.groom_name,
        bride_name: form.bride_name,
        wedding_date: form.wedding_date,
        venue: form.venue,
        thumbnail_url: customThumb,
        canvas_html: applyPhotoReplacements(templateCanvas, photoMap),
        custom_data: {
          ceremonyTime: form.ceremonyTime,
          story: form.story,
          edited: true,
          photoReplacements: photoMap,
        },
        qr_accounts,
      };

      if (form.id) {
        const res = await fetch(`/api/projects/${form.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setSaveError(data.error || "Không thể lưu thay đổi.");
          return;
        }
        setSavedToast("Đã lưu thay đổi & hình ảnh thiệp cưới!");
      } else {
        const res = await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setSaveError(data.error || "Không thể tạo thiệp mới.");
          return;
        }
        setForm({ ...form, id: data.id });
        setSavedToast("Đã tạo thiệp mới thành công!");
        router.replace(`/editor/${data.id}`);
      }
      setTimeout(() => setSavedToast(null), 3500);
    } catch {
      setSaveError("Lỗi kết nối máy chủ khi lưu thiệp.");
    } finally {
      setSaving(false);
    }
  };

  const guestLink =
    typeof window !== "undefined" && form.id
      ? `${window.location.origin}/p/project/${form.id}?guest=${encodeURIComponent(guestNameInput)}`
      : `/p/project/${form.id || "new"}?guest=${encodeURIComponent(guestNameInput)}`;

  return (
    <div className="container mx-auto max-w-7xl px-4 lg:px-8 py-8 space-y-6">
      {fontsCssObj && <style dangerouslySetInnerHTML={fontsCssObj} />}

      {/* Studio Top Bar */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB] p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/user/management/projects"
            className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#1F1A1C] hover:bg-[#F6F6F6]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quản lý thiệp
          </Link>
          <div>
            <h1 className="font-heading font-bold text-base sm:text-lg text-[#1F1A1C]">
              Studio Thiết Kế Thiệp Cưới
            </h1>
            <p className="text-xs text-[#6B7280]">
              {form.id ? `Mã thiệp: ${form.id}` : "Bản nháp thiệp cưới mới"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("edit")}
            className={`rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === "edit"
                ? "bg-[#5C1429] text-white"
                : "bg-[#F6F6F6] text-[#1F1A1C] border border-[#E5E7EB]"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 inline mr-1" />
            Thiết kế
          </button>
          <button
            type="button"
            onClick={() => setTab("guests")}
            className={`rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === "guests"
                ? "bg-[#5C1429] text-white"
                : "bg-[#F6F6F6] text-[#1F1A1C] border border-[#E5E7EB]"
            }`}
          >
            <Users className="w-3.5 h-3.5 inline mr-1" />
            Khách mời RSVP ({initialRsvps.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("wishes")}
            className={`rounded-full px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === "wishes"
                ? "bg-[#5C1429] text-white"
                : "bg-[#F6F6F6] text-[#1F1A1C] border border-[#E5E7EB]"
            }`}
          >
            <MessageSquareHeart className="w-3.5 h-3.5 inline mr-1" />
            Lời chúc ({initialWishes.length})
          </button>
          {form.id && (
            <Link
              href={`/p/project/${form.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#5C1429] px-4 py-2 text-xs font-semibold text-[#5C1429] hover:bg-[#5C1429] hover:text-white transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              Xem link mời
            </Link>
          )}
        </div>
      </div>

      {savedToast && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800">
          {savedToast}
        </div>
      )}
      {saveError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-700">
          {saveError}
        </div>
      )}

      {tab === "edit" && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Form Left */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 rounded-2xl bg-white border border-[#E5E7EB] p-6 space-y-5 shadow-xs"
          >
            <div>
              <label className="block text-xs font-semibold text-[#1F1A1C] mb-1.5">
                Chọn mẫu thiệp nền tảng
              </label>
              <select
                value={form.template_id}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm bg-white text-[#1F1A1C]"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.product === "thiep" ? (t.orientation === "ngang" ? "Lật trang" : "Cuộn dọc") : t.product.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F1A1C] mb-1.5">
                Tiêu đề thiệp cưới
              </label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F1A1C]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F1A1C] mb-1.5">
                  Tên Chú rể
                </label>
                <input
                  value={form.groom_name}
                  onChange={(e) => setForm({ ...form, groom_name: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F1A1C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5C1429] mb-1.5">
                  Tên Cô dâu
                </label>
                <input
                  value={form.bride_name}
                  onChange={(e) => setForm({ ...form, bride_name: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F1A1C]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F1A1C] mb-1.5">
                  Ngày cưới
                </label>
                <input
                  type="date"
                  value={form.wedding_date}
                  onChange={(e) => setForm({ ...form, wedding_date: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F1A1C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F1A1C] mb-1.5">
                  Hiển thị giờ &amp; thứ
                </label>
                <input
                  value={form.ceremonyTime}
                  onChange={(e) => setForm({ ...form, ceremonyTime: e.target.value })}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F1A1C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F1A1C] mb-1.5">
                Địa điểm tổ chức &amp; bản đồ
              </label>
              <input
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F1A1C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1F1A1C] mb-1.5">
                Lời mời / Câu chuyện tình yêu
              </label>
              <textarea
                rows={3}
                value={form.story}
                onChange={(e) => setForm({ ...form, story: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-[#1F1A1C]"
              />
            </div>

            {/* Photo Replacement Section */}
            <div className="rounded-2xl bg-[#F6F6F6] border border-[#E5E7EB] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#1F1A1C] flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-[#5C1429]" />
                  Thay hình ảnh cặp đôi trong mẫu
                </p>
                <span className="text-[11px] text-[#6B7280]">Không giới hạn dung lượng (JPG, PNG, WebP...)</span>
              </div>

              {/* Cover thumbnail */}
              <div className="flex items-center justify-between gap-3 rounded-xl bg-white border border-[#E5E7EB] p-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={customThumb}
                    alt="Ảnh đại diện thiệp"
                    className="h-12 w-12 rounded-lg object-cover border border-[#E5E7EB] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1F1A1C]">Ảnh bìa đại diện thiệp</p>
                    <p className="text-[11px] text-[#6B7280] truncate">Hiển thị ở thẻ chia sẻ &amp; mục quản lý</p>
                  </div>
                </div>
                <label className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#5C1429] hover:bg-[#7A1C34] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{uploadingSlot === "thumb" ? "Đang tải..." : "Đổi ảnh"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingSlot !== null}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadPhotoFile(f, "thumb");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              {/* Canvas images */}
              {photoSlots.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {photoSlots.map((origUrl, idx) => {
                    const currentUrl = photoMap[origUrl] || origUrl;
                    const isReplaced = Boolean(photoMap[origUrl]);
                    return (
                      <div
                        key={origUrl}
                        className="flex items-center justify-between gap-2.5 rounded-xl bg-white border border-[#E5E7EB] p-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={currentUrl}
                            alt={`Ảnh mẫu ${idx + 1}`}
                            className="h-11 w-11 rounded-lg object-cover border border-[#E5E7EB] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1F1A1C]">Ảnh trong thiệp #{idx + 1}</p>
                            <p className="text-[11px] text-[#6B7280]">
                              {isReplaced ? "Đã thay ảnh mới" : "Ảnh mẫu mặc định"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {isReplaced && (
                            <button
                              type="button"
                              onClick={() =>
                                setPhotoMap((prev) => {
                                  const next = { ...prev };
                                  delete next[origUrl];
                                  return next;
                                })
                              }
                              title="Khôi phục ảnh gốc"
                              className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#6B7280] hover:text-[#1F1A1C] cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <label className="inline-flex items-center gap-1 rounded-full border border-[#1F1A1C] bg-white hover:bg-[#1F1A1C] hover:text-white px-3 py-1 text-[11px] font-semibold text-[#1F1A1C] cursor-pointer transition-colors">
                            <span>{uploadingSlot === origUrl ? "Đang tải..." : "Thay ảnh"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={uploadingSlot !== null}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) uploadPhotoFile(f, origUrl);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* QR Banking Config */}
            <div className="rounded-2xl bg-[#F6F6F6] p-4 border border-[#E5E7EB] space-y-3">
              <p className="text-xs font-bold text-[#1F1A1C] flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-[#5C1429]" />
                Hộp mừng cưới QR (Ngân hàng Chú rể &amp; Cô dâu)
              </p>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <input
                  value={form.groomBank}
                  onChange={(e) => setForm({ ...form, groomBank: e.target.value })}
                  placeholder="Ngân hàng chú rể"
                  className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2"
                />
                <input
                  value={form.groomAcc}
                  onChange={(e) => setForm({ ...form, groomAcc: e.target.value })}
                  placeholder="STK chú rể"
                  className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2"
                />
                <input
                  value={form.brideBank}
                  onChange={(e) => setForm({ ...form, brideBank: e.target.value })}
                  placeholder="Ngân hàng cô dâu"
                  className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2"
                />
                <input
                  value={form.brideAcc}
                  onChange={(e) => setForm({ ...form, brideAcc: e.target.value })}
                  placeholder="STK cô dâu"
                  className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#5C1429] hover:bg-[#7A1C34] py-3.5 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? "Đang lưu..." : "Lưu & Xuất bản thiệp cưới"}</span>
            </button>
          </form>

          {/* Live Mobile Frame Preview + Personalized Link Generator */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode("canvas")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border cursor-pointer transition-colors ${
                  previewMode === "canvas"
                    ? "bg-[#5C1429] text-white border-[#5C1429]"
                    : "bg-white text-[#4B5563] border-[#E5E7EB]"
                }`}
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                Mẫu thiệp thực tế
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode("card")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border cursor-pointer transition-colors ${
                  previewMode === "card"
                    ? "bg-[#5C1429] text-white border-[#5C1429]"
                    : "bg-white text-[#4B5563] border-[#E5E7EB]"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Thẻ thông tin nhanh
              </button>
            </div>

            {previewMode === "canvas" && liveCanvasHtml ? (
              <div className="rounded-[34px] border-[6px] border-[#E5E7EB] bg-white shadow-2xl overflow-hidden max-w-[376px] mx-auto">
                {/* Live Couple Header synced in real-time */}
                <div className="bg-[#F6F6F6] border-b border-[#E5E7EB] px-4 py-3 text-center space-y-0.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5C1429]">
                    Xem trước trực tiếp · {activeTemplate?.name}
                  </p>
                  <p className="font-heading text-xl font-bold text-[#1F1A1C]">
                    {form.groom_name} &amp; {form.bride_name}
                  </p>
                  <p className="text-[11px] font-medium text-[#4B5563]">
                    {form.ceremonyTime} · {form.venue}
                  </p>
                </div>

                {/* Live Template Canvas */}
                <div className="max-h-[540px] overflow-y-auto overflow-x-hidden bg-white">
                  <div
                    className="mx-auto overflow-hidden"
                    style={{
                      width: previewFrameW,
                      height: Math.round(baseCanvasH * scaleRatio),
                    }}
                  >
                    <div
                      ref={canvasRootRef}
                      className="origin-top-left"
                      style={{
                        width: baseCanvasW,
                        height: baseCanvasH,
                        transform: `scale(${scaleRatio})`,
                      }}
                      dangerouslySetInnerHTML={sanitizedCanvasObj}
                    />
                  </div>
                </div>

                {/* Multi-page switcher + live story/QR preview */}
                <div className="bg-[#F6F6F6] border-t border-[#E5E7EB] px-4 py-2.5 space-y-2">
                  {pageCount > 1 && (
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => (p - 1 + pageCount) % pageCount)}
                        className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E5E7EB] px-2.5 py-1 font-semibold text-[#1F1A1C] cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        Trước
                      </button>
                      <span className="font-semibold text-[#5C1429]">
                        Trang {Math.min(currentPage + 1, pageCount)} / {pageCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => (p + 1) % pageCount)}
                        className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E5E7EB] px-2.5 py-1 font-semibold text-[#1F1A1C] cursor-pointer"
                      >
                        Sau
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <p className="text-[11px] text-[#4B5563] text-center line-clamp-2">{form.story}</p>
                  <p className="text-[10px] text-[#6B7280] text-center">
                    QR: {form.groomBank} ({form.groomAcc}) · {form.brideBank} ({form.brideAcc})
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-[34px] border-[6px] border-[#E5E7EB] bg-white shadow-2xl overflow-hidden max-w-[376px] mx-auto p-6 text-center space-y-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#5C1429]">
                  Xem trước trực tiếp · {activeTemplate?.name}
                </p>
                <h2 className="font-heading text-3xl font-bold text-[#1F1A1C]">
                  {form.groom_name} &amp; {form.bride_name}
                </h2>
                <p className="text-xs font-semibold text-[#5C1429]">{form.ceremonyTime}</p>
                <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-[#E5E7EB] shadow-sm">
                  <img
                    src={customThumb}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="rounded-2xl bg-[#F6F6F6] border border-[#E5E7EB] p-4 text-xs space-y-1.5">
                  <p className="font-bold text-[#1F1A1C]">{form.venue}</p>
                  <p className="text-[#4B5563]">{form.story}</p>
                </div>
              </div>
            )}

            {form.id && (
              <div className="rounded-2xl bg-white border border-[#E5E7EB] p-5 space-y-3">
                <p className="text-xs font-bold text-[#1F1A1C]">
                  Tạo link gửi đích danh cho từng khách qua Zalo:
                </p>
                <div className="flex gap-2">
                  <input
                    value={guestNameInput}
                    onChange={(e) => setGuestNameInput(e.target.value)}
                    className="flex-1 rounded-xl border border-[#E5E7EB] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(guestLink);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#5C1429] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "guests" && (
        <div className="rounded-2xl bg-white border border-[#E5E7EB] p-6 space-y-4">
          <h2 className="font-heading font-bold text-lg text-[#1F1A1C]">
            Danh sách khách mời xác nhận tham dự ({initialRsvps.length})
          </h2>
          {initialRsvps.length === 0 ? (
            <p className="text-sm text-[#6B7280]">
              Chưa có khách nào gửi RSVP cho thiệp này.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F6F6F6] text-xs uppercase text-[#6B7280]">
                  <tr>
                    <th className="py-3 px-4 text-left">Khách mời</th>
                    <th className="py-3 px-4 text-left">Bên</th>
                    <th className="py-3 px-4 text-left">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Số người</th>
                    <th className="py-3 px-4 text-left">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {initialRsvps.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-semibold">{r.guest_name}</td>
                      <td className="py-3 px-4">{r.side}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            r.attendance === "attending"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-600"
                          }`}
                        >
                          {r.attendance === "attending" ? "Tham dự" : "Bận"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold">{r.guest_count}</td>
                      <td className="py-3 px-4 text-xs text-[#6B7280]">{r.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "wishes" && (
        <div className="rounded-2xl bg-white border border-[#E5E7EB] p-6 space-y-4">
          <h2 className="font-heading font-bold text-lg text-[#1F1A1C]">
            Sổ lời chúc của khách ({initialWishes.length})
          </h2>
          {initialWishes.length === 0 ? (
            <p className="text-sm text-[#6B7280]">Chưa có lời chúc nào cho thiệp này.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {initialWishes.map((w) => (
                <div key={w.id} className="rounded-2xl bg-[#F6F6F6] p-4 border border-[#E5E7EB]">
                  <p className="font-bold text-sm text-[#1F1A1C]">{w.author_name}</p>
                  <p className="text-sm text-[#4B5563] mt-1">{w.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
