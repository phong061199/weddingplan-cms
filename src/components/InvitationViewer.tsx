"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Heart,
  Info,
  MessageSquareHeart,
  Music,
  Pause,
  CalendarCheck,
  Gift,
  Sparkles,
  Share2,
  X,
  Copy,
  Check,
  Star,
  UserCheck,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
} from "lucide-react";
import type { ProjectItem, TemplateItem, WishItem } from "@/lib/types";
import {
  fitLedTextIn,
  mountLedBackdrop,
  normalizeLedConfig,
  restartPageCssAnimations,
  type LedMountController,
} from "./LedBackdropEffects";

interface ViewerProps {
  mode: "template" | "project";
  item: TemplateItem | ProjectItem;
  similarTemplates?: TemplateItem[];
  initialWishes?: WishItem[];
  guestName?: string;
  initialRatio?: string;
}

export function InvitationViewer({
  mode,
  item,
  similarTemplates = [],
  initialWishes = [],
  guestName = "",
  initialRatio,
}: ViewerProps) {
  const router = useRouter();
  const [opened, setOpened] = useState(true);
  const [infoOpen, setInfoOpen] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [wishOpen, setWishOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [playingMusic, setPlayingMusic] = useState(false);
  const userMutedRef = useRef(false);
  const [likes, setLikes] = useState(item.like_count);
  const [liked, setLiked] = useState(false);
  const [wishes, setWishes] = useState<WishItem[]>(initialWishes);
  const [creating, setCreating] = useState(false);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [wishError, setWishError] = useState<string | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);
  const canvasContentRef = useRef<HTMLDivElement | null>(null);
  const stageShellRef = useRef<HTMLDivElement | null>(null);
  const ledCtrlRef = useRef<LedMountController | null>(null);
  const [boxWidth, setBoxWidth] = useState<number>(360);
  const [pageCount, setPageCount] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [autoFlip, setAutoFlip] = useState<boolean>(true);
  const [ledRatio, setLedRatio] = useState<"16:9" | "21:9" | "9:16">(
    initialRatio === "21:9" || initialRatio === "9:16" ? initialRatio : "16:9"
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 1280, h: 800 });
  const [originUrl, setOriginUrl] = useState<string>("https://weddingplan.dpdns.org");

  const sanitizedCanvasHtml = useMemo(
    () => ({
      __html: (item.canvas_html || "").replace(/\d+:T[0-9a-f]+,@font-face[\s\S]*$/i, ""),
    }),
    [item.canvas_html]
  );

  const fontsCssObj = useMemo(
    () => (item.fonts_css ? { __html: item.fonts_css } : null),
    [item.fonts_css]
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOriginUrl(window.location.origin);
    }
  }, []);

  const [rsvpForm, setRsvpForm] = useState({
    guest_name: guestName,
    phone: "",
    side: "Nhà gái",
    attendance: "attending" as "attending" | "declined" | "maybe",
    guest_count: 1,
    session_label: "Tiệc trưa (11:00)",
    note: "",
  });
  const [rsvpDone, setRsvpDone] = useState(false);

  const [wishForm, setWishForm] = useState({
    author_name: guestName,
    message: "",
    gift_amount: 0,
  });

  const [customGuest, setCustomGuest] = useState(guestName || "Anh Minh & Chị Lan");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicUrl =
    item.music?.url ||
    (item.music && "track" in item.music ? item.music.track?.url : undefined);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !musicUrl || musicUrl.includes("youtube")) return;

    userMutedRef.current = false;
    let cleanedUp = false;

    const tryAutoPlay = () => {
      if (cleanedUp || userMutedRef.current || !audioRef.current) return;
      const p = audioRef.current.play();
      if (p) {
        p.then(() => {
          if (!cleanedUp) setPlayingMusic(true);
        }).catch(() => {
          if (!cleanedUp) setPlayingMusic(false);
        });
      }
    };

    tryAutoPlay();

    const unlockOnGesture = (ev: Event) => {
      if (ev.target instanceof Element && ev.target.closest("[data-music-toggle='1']")) return;
      tryAutoPlay();
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
      window.removeEventListener("touchstart", unlockOnGesture);
    };

    window.addEventListener("pointerdown", unlockOnGesture, { passive: true });
    window.addEventListener("keydown", unlockOnGesture, { passive: true });
    window.addEventListener("touchstart", unlockOnGesture, { passive: true });

    return () => {
      cleanedUp = true;
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
      window.removeEventListener("touchstart", unlockOnGesture);
    };
  }, [musicUrl]);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playingMusic) {
      userMutedRef.current = true;
      audio.pause();
      setPlayingMusic(false);
    } else {
      userMutedRef.current = false;
      audio
        .play()
        .then(() => setPlayingMusic(true))
        .catch(() => setPlayingMusic(false));
    }
  };

  useEffect(() => {
    const el = canvasBoxRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setBoxWidth(el.clientWidth);
    };
    update();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    const ep = mode === "template" ? `/api/templates/${item.id}` : `/api/projects/${item.id}`;
    fetch(ep, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "view" }),
    }).catch(() => {});
  }, [item.id, mode]);

  // LED dynamic starfield/video mounting + pause sync
  useEffect(() => {
    const root = canvasContentRef.current;
    if (!root) return;
    const host = root.querySelector<HTMLElement>(".led-backdrop-host");
    if (!host) return;

    const meta = (mode === "template" ? (item as TemplateItem).meta : undefined) as
      | { slide?: { led?: unknown } }
      | undefined;
    const slugHint = mode === "template" ? (item as TemplateItem).slug : "";
    const ledCfg = normalizeLedConfig(meta?.slide?.led, slugHint);
    if (!ledCfg) return;

    const ctrl = mountLedBackdrop(host, ledCfg, !autoFlip);
    ledCtrlRef.current = ctrl;
    fitLedTextIn(root);

    return () => {
      ctrl.dispose();
      ledCtrlRef.current = null;
    };
  }, [item, mode, sanitizedCanvasHtml]);

  useEffect(() => {
    ledCtrlRef.current?.setPaused(!autoFlip);
  }, [autoFlip]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateVp = () => setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    updateVp();
    const onFsChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
      updateVp();
    };
    window.addEventListener("resize", updateVp);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      window.removeEventListener("resize", updateVp);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      } else if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
        if (pageCount > 1) {
          setAutoFlip(false);
          setCurrentPage((p) => (p + 1) % pageCount);
        }
      } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
        if (pageCount > 1) {
          setAutoFlip(false);
          setCurrentPage((p) => (p - 1 + pageCount) % pageCount);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isFullscreen, pageCount]);

  // Multi-page flip detection & DOM sync + live countdown timer + image error fallback inside canvas_html
  useEffect(() => {
    const root = canvasContentRef.current;
    if (!root) return;

    const pages = Array.from(root.querySelectorAll<HTMLElement>("[data-page-index]")).sort(
      (a, b) => Number(a.getAttribute("data-page-index") || 0) - Number(b.getAttribute("data-page-index") || 0)
    );
    setPageCount(pages.length);

    if (pages.length > 1) {
      pages.forEach((p, idx) => {
        if (idx === currentPage) {
          p.classList.remove("page-inactive", "hidden", "pc-hidden");
          p.classList.add("is-active", "page-active");
          p.setAttribute("data-page-active", "true");
          p.style.display = "block";
        } else {
          p.classList.remove("is-active", "page-active");
          p.classList.add("page-inactive");
          p.setAttribute("data-page-active", "false");
          p.style.display = "none";
        }
      });
    }

    ledCtrlRef.current?.beat();
    restartPageCssAnimations(root, currentPage);
    fitLedTextIn(root);

    const onImgErr = (ev: Event) => {
      const img = ev.currentTarget as HTMLImageElement;
      if (img && img.dataset.errHandled !== "1") {
        img.dataset.errHandled = "1";
        img.style.visibility = "hidden";
      }
    };
    const imgs = Array.from(root.querySelectorAll<HTMLImageElement>("img"));
    imgs.forEach((img) => img.addEventListener("error", onImgErr));

    const cdEls = Array.from(root.querySelectorAll<HTMLElement>(".countdown"));
    let cdTimer: ReturnType<typeof setInterval> | null = null;
    if (cdEls.length > 0) {
      const parsedWedding =
        mode === "project" && (item as ProjectItem).wedding_date
          ? new Date(`${(item as ProjectItem).wedding_date}T11:00:00`).getTime()
          : NaN;
      const targetTs =
        Number.isFinite(parsedWedding) && parsedWedding > Date.now()
          ? parsedWedding
          : Date.now() + 28 * 86400000 + 6 * 3600000 + 42 * 60000;

      const tick = () => {
        const diff = Math.max(0, Math.floor((targetTs - Date.now()) / 1000));
        const d = Math.floor(diff / 86400);
        const h = Math.floor((diff % 86400) / 3600);
        const m = Math.floor((diff % 3600) / 60);
        const s = diff % 60;
        const vals = [d, h, m, s];
        cdEls.forEach((cd) => {
          const cells = Array.from(cd.children) as HTMLElement[];
          cells.forEach((cell, i) => {
            if (i < 4 && cell.firstElementChild) {
              cell.firstElementChild.textContent = String(vals[i]).padStart(2, "0");
            }
          });
        });
      };
      tick();
      cdTimer = setInterval(tick, 1000);
    }

    return () => {
      imgs.forEach((img) => img.removeEventListener("error", onImgErr));
      if (cdTimer) clearInterval(cdTimer);
    };
  }, [item, mode, currentPage, sanitizedCanvasHtml]);

  const slideDurationSec = useMemo(() => {
    const m = (mode === "template" ? (item as TemplateItem).meta : undefined) as
      | { slide?: { duration?: number } }
      | undefined;
    const raw = Number(m?.slide?.duration);
    if (Number.isFinite(raw) && raw >= 2) return raw;
    const isStage = mode === "template" && (item as TemplateItem).product !== "thiep";
    return isStage ? 8 : 5;
  }, [item, mode]);

  useEffect(() => {
    if (pageCount <= 1 || !autoFlip) return;
    const t = setInterval(() => {
      setCurrentPage((p) => (p + 1) % pageCount);
    }, Math.round(slideDurationSec * 1000));
    return () => clearInterval(t);
  }, [pageCount, autoFlip, slideDurationSec]);

  const handleOpenEnvelope = () => {
    setOpened(true);
    if (musicUrl) {
      setPlayingMusic(true);
    }
  };

  const handleUseTemplate = async () => {
    if (creating) return;
    setCreating(true);
    setViewerError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template_id: mode === "template" ? item.id : (item as ProjectItem).template_id || item.id,
          name: `Thiệp từ ${item.name}`,
          groom_name: "Minh Khang",
          bride_name: "Bảo Ngọc",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setViewerError(data.error || "Không thể khởi tạo thiệp mới, vui lòng thử lại.");
        return;
      }
      router.push(`/editor/${data.id}`);
    } catch {
      setViewerError("Lỗi kết nối máy chủ.");
    } finally {
      setCreating(false);
    }
  };

  const handleLike = async () => {
    if (liked) return;
    setLiked(true);
    setLikes((n) => n + 1);
    const ep = mode === "template" ? `/api/templates/${item.id}` : `/api/projects/${item.id}`;
    fetch(ep, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "like" }),
    }).catch(() => {});
  };

  const submitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpForm.guest_name.trim()) return;
    setRsvpError(null);
    try {
      const res = await fetch("/api/rsvps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: item.id,
          ...rsvpForm,
          guest_count: rsvpForm.attendance === "declined" ? 0 : rsvpForm.guest_count,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setRsvpError(data.error || "Không thể gửi xác nhận, vui lòng thử lại.");
        return;
      }
      setRsvpDone(true);
    } catch {
      setRsvpError("Lỗi kết nối khi gửi xác nhận.");
    }
  };

  const submitWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishForm.author_name.trim() || !wishForm.message.trim()) return;
    setWishError(null);
    try {
      const res = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: item.id,
          ...wishForm,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setWishError(data.error || "Không thể gửi lời chúc, vui lòng thử lại.");
        return;
      }
      setWishes([
        {
          id: data.id,
          project_id: item.id,
          author_name: wishForm.author_name.trim(),
          message: wishForm.message.trim(),
          signature_data: "",
          gift_amount: wishForm.gift_amount,
          reply: "",
          is_approved: true,
          created_at: new Date().toISOString(),
        },
        ...wishes,
      ]);
      setWishForm({ ...wishForm, message: "", gift_amount: 0 });
      setWishOpen(false);
    } catch {
      setWishError("Lỗi kết nối khi gửi lời chúc.");
    }
  };

  const copyText = (key: string, val: string) => {
    try {
      navigator.clipboard?.writeText(val).catch(() => {});
    } catch {
      // ignore clipboard errors in restricted environments
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const slugOrId = mode === "template" ? (item as TemplateItem).slug || item.id : item.id;
  const shareUrl = `${originUrl}/p/${mode}/${slugOrId}?guest=${encodeURIComponent(customGuest)}`;

  const qrAccounts = item.qr_accounts?.length
    ? item.qr_accounts
    : [
        {
          id: "qr-1",
          bank: "Vietcombank",
          name: "CHÚ RỂ",
          accountNumber: "66668888",
          displayName: "Nhà trai",
          qrCode: "/qr-presets/qr-mau.png",
        },
        {
          id: "qr-2",
          bank: "Techcombank",
          name: "CÔ DÂU",
          accountNumber: "88886666",
          displayName: "Nhà gái",
          qrCode: "/qr-presets/qr-mau.png",
        },
      ];

  const tplItem = mode === "template" ? (item as TemplateItem) : null;
  const projItem = mode === "project" ? (item as ProjectItem) : null;
  const isLedProduct = tplItem?.product === "led";
  const isStageMedia = tplItem?.product === "slide" || isLedProduct;
  const rawMeta = (tplItem?.meta || {}) as { canvasWidth?: number; canvasHeight?: number };
  const dimWMatch = item.canvas_html?.match(/width:\s*(\d+(?:\.\d+)?)px/);
  const dimHMatch = item.canvas_html?.match(/height:\s*(\d+(?:\.\d+)?)px/);
  const baseCanvasW =
    Number(rawMeta.canvasWidth) ||
    (dimWMatch ? Number(dimWMatch[1]) : 0) ||
    (isStageMedia ? 1920 : 380);
  const baseCanvasH =
    Number(rawMeta.canvasHeight) ||
    (dimHMatch ? Number(dimHMatch[1]) : 0) ||
    (isStageMedia ? 1080 : 3200);

  const stageW = isLedProduct
    ? ledRatio === "21:9"
      ? 2520
      : ledRatio === "9:16"
      ? 1080
      : 1920
    : baseCanvasW;
  const stageH = isLedProduct
    ? ledRatio === "9:16"
      ? 1920
      : 1080
    : baseCanvasH;

  const isWideCanvas = Boolean((isStageMedia && !(isLedProduct && ledRatio === "9:16")) || stageW > 600);
  const maxFrameW = isWideCanvas ? 640 : 410;
  const frameTargetW = Math.min(maxFrameW, Math.max(260, boxWidth));
  const previewScale = isStageMedia ? Math.min(1, frameTargetW / stageW) : frameTargetW / stageW;
  const fsScale = Math.min(
    Math.max(0.1, (viewportSize.w - 16) / stageW),
    Math.max(0.1, (viewportSize.h - 16) / stageH)
  );
  const scaleRatio = isFullscreen ? fsScale : previewScale;

  // Keep `.editor-canvas-root` sized to active LED stage & center `.pack-flip-track` cleanly across 16:9 / 21:9 / 9:16
  useEffect(() => {
    const root = canvasContentRef.current;
    if (!root || !isLedProduct) return;
    const editorRoot = root.querySelector<HTMLElement>(".editor-canvas-root");
    const track = root.querySelector<HTMLElement>(".pack-flip-track");
    if (!editorRoot || !track) return;

    editorRoot.style.width = `${stageW}px`;
    editorRoot.style.height = `${stageH}px`;
    editorRoot.style.backgroundColor = "#000000";

    const fitInner = Math.min(stageW / baseCanvasW, stageH / baseCanvasH);
    const boost = ledRatio === "9:16" ? 1.15 : 1;
    const trackScale = fitInner * boost;
    if (ledRatio === "16:9") {
      track.style.position = "relative";
      track.style.left = "";
      track.style.top = "";
      track.style.width = "100%";
      track.style.height = "100%";
      track.style.transform = "";
      track.style.transformOrigin = "";
    } else {
      track.style.position = "absolute";
      track.style.left = "50%";
      track.style.top = "50%";
      track.style.width = `${baseCanvasW}px`;
      track.style.height = `${baseCanvasH}px`;
      track.style.transformOrigin = "center center";
      track.style.transform = `translate(-50%, -50%) scale(${trackScale})`;
    }
    fitLedTextIn(root);
  }, [isLedProduct, ledRatio, stageW, stageH, baseCanvasW, baseCanvasH, sanitizedCanvasHtml]);

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      stageShellRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  const backHref =
    tplItem?.product === "slide"
      ? "/slide-cuoi"
      : tplItem?.product === "led"
      ? "/man-led-dam-cuoi"
      : mode === "template"
      ? "/mau-thiep"
      : "/thiep-da-tao";

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAFAFA] pb-28">
      {fontsCssObj && <style dangerouslySetInnerHTML={fontsCssObj} />}
      {musicUrl && !musicUrl.includes("youtube") && (
        <audio
          ref={audioRef}
          src={musicUrl}
          loop
          autoPlay
          playsInline
          preload="auto"
          onPlay={() => {
            if (audioRef.current && !audioRef.current.paused) setPlayingMusic(true);
          }}
          onPause={() => setPlayingMusic(false)}
          onError={() => setPlayingMusic(false)}
        />
      )}

      {/* Top Action Bar */}
      <div className="relative z-20 bg-white border-b border-[#E5E7EB] px-3 sm:px-4 py-2.5">
        <div className="container mx-auto max-w-6xl flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--pastel-border)] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[var(--pastel-ink)] hover:bg-[var(--pastel-mint-soft)] shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quay lại</span>
            </Link>
            <h1 className="font-heading font-bold text-xs sm:text-base text-[var(--pastel-ink)] truncate">
              {item.name}
            </h1>
            {guestName && (
              <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-[var(--pastel-pink-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--pastel-pink-deep)]">
                Kính mời: {guestName}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {musicUrl && (
              <button
                type="button"
                data-music-toggle="1"
                onClick={toggleMusic}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pastel-mint-soft)] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[var(--pastel-mint-deep)] cursor-pointer"
                title="Bật/Tắt nhạc nền"
              >
                {playingMusic ? <Pause className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{playingMusic ? "Đang phát nhạc" : "Nhạc nền"}</span>
              </button>
            )}
            {isStageMedia && (
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--pastel-border)] bg-white px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[var(--pastel-ink)] hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
                title="Trình chiếu toàn màn hình"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[var(--pastel-pink-deep)]" />
                <span className="hidden md:inline">Toàn màn hình</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              aria-label="Thông tin mẫu"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--pastel-border)] bg-white px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[var(--pastel-ink)] hover:bg-[var(--pastel-pink-soft)] cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-[var(--pastel-pink-deep)]" />
              <span className="hidden sm:inline">Thông tin</span>
            </button>
            <button
              type="button"
              onClick={handleUseTemplate}
              disabled={creating}
              className="inline-flex items-center gap-1 rounded-full bg-pastel-duo-strong px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:opacity-95 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="sm:hidden">{creating ? "Đang tạo..." : "Sửa mẫu"}</span>
              <span className="hidden sm:inline">{creating ? "Đang tạo..." : "Sửa thiệp này miễn phí"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout: Centered Mobile Frame + Desktop Info Sidebar */}
      <div className="container mx-auto max-w-6xl px-4 py-6 lg:py-8 grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 min-w-0 w-full flex flex-col items-center gap-3">
          {isStageMedia && (
            <div className="w-full max-w-[652px] flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/90 border border-[var(--pastel-border)] px-3.5 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {isLedProduct ? (
                  <>
                    <span className="font-semibold text-[var(--pastel-muted)] mr-1">Khổ màn LED:</span>
                    {(["16:9", "21:9", "9:16"] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setLedRatio(r)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                          ledRatio === r
                            ? "bg-[var(--pastel-pink-deep)] text-white"
                            : "bg-[var(--pastel-pink-soft)] text-[var(--pastel-ink)] hover:bg-[var(--pastel-pink)]/60"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </>
                ) : (
                  <span className="font-semibold text-[var(--pastel-ink)]">
                    Slide trình chiếu 16:9 · Tự chuyển sau {slideDurationSec}s
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1.5 rounded-full bg-pastel-duo-strong px-3 py-1 text-[11px] font-bold text-white shadow-xs hover:opacity-95 cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
                Chiếu toàn màn hình
              </button>
            </div>
          )}

          <div
            ref={stageShellRef}
            className={
              isFullscreen
                ? "fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-2"
                : `relative w-full min-w-0 rounded-[34px] border-[6px] border-white bg-white shadow-2xl overflow-hidden ${
                    isWideCanvas ? "max-w-[652px]" : "max-w-[388px]"
                  }`
            }
          >
            {/* Optional Envelope Cover */}
            {!opened && !isFullscreen && (
              <div className="relative bg-pastel-duo p-5 text-center border-b border-[var(--pastel-border)] space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--pastel-mint-deep)]">
                  Thiệp mời cưới trân trọng
                </p>
                {guestName && (
                  <p className="font-display text-xl font-bold text-[var(--pastel-pink-deep)]">
                    Kính mời: {guestName}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleOpenEnvelope}
                  className="inline-flex items-center gap-1.5 rounded-full bg-pastel-duo-strong px-5 py-2 text-xs font-bold text-white shadow-md hover:scale-105 transition-transform cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Mở thiệp &amp; Bật nhạc
                </button>
              </div>
            )}

            {/* Scraped Canvas OR Pastel Custom Invitation Renderer */}
            {item.canvas_html ? (
              <div
                ref={canvasBoxRef}
                className={
                  isFullscreen
                    ? "flex items-center justify-center"
                    : `w-full overflow-hidden ${isLedProduct ? "bg-black" : "bg-white"}`
                }
              >
                {!isFullscreen && projItem && (!projItem.is_community || Boolean(projItem.custom_data?.edited) || guestName) && (
                  <div className="bg-pastel-duo px-4 py-3.5 text-center border-b border-[var(--pastel-border)] space-y-1">
                    {guestName && (
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--pastel-pink-deep)]">
                        Trân trọng kính mời: {guestName}
                      </p>
                    )}
                    <p className="font-display text-xl font-bold text-[var(--pastel-ink)]">
                      {projItem.groom_name} &amp; {projItem.bride_name}
                    </p>
                    <p className="text-[11px] font-medium text-[var(--pastel-muted)]">
                      {String(projItem.custom_data?.ceremonyTime || projItem.wedding_date || "")}
                      {projItem.venue ? ` · ${projItem.venue}` : ""}
                    </p>
                  </div>
                )}
                <div
                  className={`overflow-hidden ${isLedProduct ? "bg-black" : "bg-white"} ${
                    isFullscreen ? "" : "w-full mx-auto"
                  }`}
                  style={{
                    width: isFullscreen ? Math.round(stageW * scaleRatio) : undefined,
                    maxWidth: !isFullscreen && isLedProduct && ledRatio === "9:16" ? frameTargetW : undefined,
                    height: Math.round(stageH * scaleRatio),
                    contain: "layout paint",
                  }}
                >
                  <div
                    ref={canvasContentRef}
                    className="origin-top-left"
                    style={{
                      width: stageW,
                      height: stageH,
                      transform: `scale(${scaleRatio})`,
                    }}
                    dangerouslySetInnerHTML={sanitizedCanvasHtml}
                  />
                </div>
                {isFullscreen && (
                  <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[110] flex flex-wrap items-center gap-2 rounded-full bg-black/75 backdrop-blur-md border border-white/15 px-4 py-2 text-xs text-white shadow-2xl">
                    {pageCount > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAutoFlip(false);
                            setCurrentPage((p) => (p - 1 + pageCount) % pageCount);
                          }}
                          className="rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 cursor-pointer"
                        >
                          ← Trước
                        </button>
                        <span className="font-bold px-1">
                          {currentPage + 1}/{pageCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAutoFlip(false);
                            setCurrentPage((p) => (p + 1) % pageCount);
                          }}
                          className="rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 cursor-pointer"
                        >
                          Sau →
                        </button>
                        <button
                          type="button"
                          onClick={() => setAutoFlip((v) => !v)}
                          className="rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 cursor-pointer"
                        >
                          {autoFlip ? "Tạm dừng" : "Tự chạy"}
                        </button>
                      </>
                    )}
                    {isLedProduct && (
                      <div className="flex items-center gap-1 border-l border-white/20 pl-2">
                        {(["16:9", "21:9", "9:16"] as const).map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setLedRatio(r)}
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                              ledRatio === r ? "bg-[var(--pastel-pink-deep)] text-white" : "bg-white/10 text-white/80"
                            }`}
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      className="inline-flex items-center gap-1 rounded-full bg-white text-black font-bold px-3 py-1 cursor-pointer"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      Thoát
                    </button>
                  </div>
                )}
                {!isFullscreen && pageCount > 1 && (
                  <div className="bg-[var(--pastel-pink-soft)] border-t border-[var(--pastel-border)] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoFlip(false);
                        setCurrentPage((p) => (p - 1 + pageCount) % pageCount);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-white border border-[var(--pastel-border)] px-3 py-1 font-semibold text-[var(--pastel-ink)] hover:bg-[var(--pastel-pink)]/40 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Trang trước
                    </button>
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: pageCount }).map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Trang ${idx + 1}`}
                          onClick={() => {
                            setAutoFlip(false);
                            setCurrentPage(idx);
                          }}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            idx === currentPage
                              ? "w-5 bg-[var(--pastel-pink-deep)]"
                              : "w-2 bg-[var(--pastel-border)] hover:bg-[var(--pastel-pink)]"
                          }`}
                        />
                      ))}
                      <span className="ml-1 font-bold text-[var(--pastel-ink)]">
                        {currentPage + 1}/{pageCount}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAutoFlip((v) => !v)}
                        className="rounded-full bg-white/80 border border-[var(--pastel-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--pastel-muted)] cursor-pointer"
                      >
                        {autoFlip ? "Tạm dừng" : "Tự lật"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAutoFlip(false);
                          setCurrentPage((p) => (p + 1) % pageCount);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-pastel-duo-strong px-3 py-1 font-bold text-white cursor-pointer"
                      >
                        Trang sau
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white p-6 text-center space-y-6">
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--pastel-mint-deep)]">
                    Save The Date
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[var(--pastel-ink)]">
                    {projItem ? `${projItem.groom_name} & ${projItem.bride_name}` : item.name}
                  </h2>
                  <p className="text-xs text-[var(--pastel-muted)]">
                    {String(projItem?.custom_data?.ceremonyTime || "11:00 - Chủ Nhật, 20/12/2026")}
                  </p>
                </div>

                <div className="rounded-3xl overflow-hidden border-4 border-white shadow-lg aspect-[3/4]">
                  <img
                    src={item.preview_url || item.thumbnail_url}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="rounded-2xl bg-white/90 border border-[var(--pastel-border)] p-4 space-y-2 text-xs text-[var(--pastel-muted)]">
                  <p className="font-bold text-sm text-[var(--pastel-ink)] flex items-center justify-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[var(--pastel-pink-deep)]" />
                    {projItem?.venue || "Trung tâm Tiệc cưới Pastel Garden"}
                  </p>
                  <p>
                    {String(
                      projItem?.custom_data?.story ||
                        "Sự hiện diện của Quý khách là niềm vinh hạnh lớn cho gia đình hai bên."
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Inline Wishes Section at bottom of invitation */}
            {!isFullscreen && (
            <div className="p-5 bg-pastel-duo/60 border-t border-[var(--pastel-border)] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-bold text-sm text-[var(--pastel-ink)]">
                  Sổ lời chúc ({wishes.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setWishOpen(true)}
                  className="text-xs font-bold text-[var(--pastel-pink-deep)] hover:underline cursor-pointer"
                >
                  + Viết lời chúc
                </button>
              </div>
              {wishes.length === 0 ? (
                <p className="text-xs text-[var(--pastel-muted)]">
                  Hãy là người đầu tiên gửi lời chúc phúc tới cặp đôi!
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {wishes.map((w) => (
                    <div key={w.id} className="rounded-xl bg-white p-3 border border-[var(--pastel-border)] text-xs">
                      <div className="flex items-center justify-between font-bold text-[var(--pastel-ink)]">
                        <span>{w.author_name}</span>
                        {w.gift_amount > 0 && (
                          <span className="text-[var(--pastel-pink-deep)]">
                            Mừng {w.gift_amount.toLocaleString("vi-VN")}đ
                          </span>
                        )}
                      </div>
                      <p className="text-[var(--pastel-muted)] mt-1">{w.message}</p>
                      {w.reply && (
                        <p className="mt-1.5 pl-2 border-l-2 border-[var(--pastel-mint-deep)] text-[var(--pastel-mint-deep)] font-medium">
                          Phản hồi: {w.reply}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}
          </div>
        </div>

        {/* Desktop Sidebar Details + QR */}
        <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-36">
          <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-5 shadow-sm space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-[var(--pastel-mint-soft)] px-3 py-0.5 text-[11px] font-bold text-[var(--pastel-mint-deep)] mb-2">
                  {mode === "template" ? "Mẫu thiệp Wedding" : "Thiệp khách hàng"}
                </span>
                <h2 className="font-heading text-2xl font-extrabold text-[var(--pastel-ink)]">
                  {item.name}
                </h2>
                <div className="flex items-center gap-2 text-xs text-[var(--pastel-muted)] mt-1">
                  <span className="inline-flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="w-3.5 h-3.5 fill-current" /> 4.9
                  </span>
                  <span>·</span>
                  <span>{item.view_count.toLocaleString("vi-VN")} lượt xem</span>
                  <span>·</span>
                  <span>{item.reuse_count.toLocaleString("vi-VN")} lượt dùng</span>
                </div>
              </div>
            </div>

            {tplItem?.description && (
              <p className="text-sm text-[var(--pastel-muted)] leading-relaxed">{tplItem.description}</p>
            )}

            {tplItem?.features && tplItem.features.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tplItem.features.map((f) => (
                  <span
                    key={f}
                    className="rounded-full bg-[var(--pastel-pink-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--pastel-pink-deep)]"
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRsvpOpen(true)}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--pastel-mint-soft)] py-2.5 text-xs font-bold text-[var(--pastel-mint-deep)] hover:bg-[var(--pastel-mint)]/60 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                Xác nhận tham dự
              </button>
              <button
                type="button"
                onClick={() => setGiftOpen(true)}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--pastel-pink-soft)] py-2.5 text-xs font-bold text-[var(--pastel-pink-deep)] hover:bg-[var(--pastel-pink)]/60 cursor-pointer"
              >
                <Gift className="w-4 h-4" />
                Mừng cưới QR
              </button>
            </div>

            {viewerError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                {viewerError}
              </div>
            )}
            <button
              type="button"
              onClick={handleUseTemplate}
              disabled={creating}
              className="w-full rounded-full bg-pastel-duo-strong py-3.5 text-sm font-bold text-white shadow-md hover:opacity-95 cursor-pointer"
            >
              {creating ? "Đang khởi tạo trình sửa..." : "Sửa thiệp này miễn phí (5 ngày)"}
            </button>
          </div>

          {/* QR Preview Box */}
          <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-5 shadow-sm text-center space-y-2.5">
            <div className="inline-block rounded-2xl bg-pastel-duo p-3 border border-[var(--pastel-border)]">
              <QRCodeSVG value={shareUrl} size={108} fgColor="#1F1A1C" bgColor="transparent" />
            </div>
            <p className="text-xs font-semibold text-[var(--pastel-ink)]">
              Quét mã để xem thiệp trên điện thoại
            </p>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pastel-border)] px-4 py-1.5 text-xs font-semibold text-[var(--pastel-mint-deep)] hover:bg-[var(--pastel-mint-soft)] cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              Tạo link riêng có tên khách mời
            </button>
          </div>

          {similarTemplates.length > 0 && (
            <div className="rounded-3xl bg-white border border-[var(--pastel-border)] p-5 space-y-3">
              <h3 className="font-heading font-bold text-sm text-[var(--pastel-ink)]">
                Mẫu tương tự
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                {similarTemplates.slice(0, 6).map((st) => (
                  <Link
                    key={st.id}
                    href={`/p/template/${st.slug}`}
                    className="group block space-y-1"
                  >
                    <div
                      className={`rounded-xl overflow-hidden border border-[var(--pastel-border)] ${
                        st.product === "slide" || st.product === "led"
                          ? "aspect-video"
                          : "aspect-[3/4]"
                      }`}
                    >
                      <img
                        src={st.thumbnail_url}
                        alt={st.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <p className="text-[11px] font-medium text-[var(--pastel-ink)] truncate">
                      {st.name}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Floating Bottom Action Dock */}
      {!isFullscreen && (
        <div className="fixed bottom-3 left-3 right-[66px] sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:bottom-4 z-40 rounded-full bg-white/95 backdrop-blur-md border border-[var(--pastel-border)] shadow-2xl px-2 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between sm:justify-center gap-1 sm:gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setWishOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--pastel-pink-soft)] px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-[var(--pastel-pink-deep)] hover:bg-[var(--pastel-pink)]/60 cursor-pointer"
          >
            <MessageSquareHeart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="sm:hidden">Lời chúc</span>
            <span className="hidden sm:inline">Gửi lời chúc</span>
          </button>
          <button
            type="button"
            onClick={() => setRsvpOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--pastel-mint-soft)] px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-[var(--pastel-mint-deep)] hover:bg-[var(--pastel-mint)]/60 cursor-pointer"
          >
            <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="sm:hidden">RSVP</span>
            <span className="hidden sm:inline">Xác nhận (RSVP)</span>
          </button>
          <button
            type="button"
            onClick={() => setGiftOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-pastel-duo-strong px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-white cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="hidden sm:inline">Mừng cưới</span>
          </button>
          <button
            type="button"
            onClick={handleLike}
            className={`inline-flex items-center gap-1 rounded-full px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold cursor-pointer ${
              liked ? "text-[var(--pastel-pink-deep)]" : "text-[var(--pastel-muted)] hover:bg-stone-100"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${liked ? "fill-current" : ""}`} />
            <span>{likes}</span>
          </button>
        </div>
      )}

      {/* RSVP Modal */}
      {rsvpOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[var(--pastel-border)] shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">
                Xác nhận tham dự (RSVP)
              </h3>
              <button
                type="button"
                onClick={() => {
                  setRsvpOpen(false);
                  setRsvpDone(false);
                }}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {rsvpDone ? (
              <div className="rounded-2xl bg-[var(--pastel-mint-soft)] p-5 text-center space-y-2">
                <p className="font-bold text-[var(--pastel-mint-deep)]">
                  Cảm ơn bạn đã xác nhận tham dự!
                </p>
                <p className="text-xs text-[var(--pastel-muted)]">
                  Thông tin đã được lưu trực tiếp vào danh sách khách mời của cô dâu chú rể &amp; Admin CMS.
                </p>
              </div>
            ) : (
              <form onSubmit={submitRsvp} className="space-y-3">
                {rsvpError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                    {rsvpError}
                  </div>
                )}
                <input
                  required
                  value={rsvpForm.guest_name}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, guest_name: e.target.value })}
                  placeholder="Tên của bạn *"
                  className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={rsvpForm.phone}
                    onChange={(e) => setRsvpForm({ ...rsvpForm, phone: e.target.value })}
                    placeholder="Số điện thoại"
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
                  />
                  <select
                    value={rsvpForm.side}
                    onChange={(e) => setRsvpForm({ ...rsvpForm, side: e.target.value })}
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2.5 text-sm bg-white"
                  >
                    <option>Nhà gái</option>
                    <option>Nhà trai</option>
                    <option>Bạn bè / Đồng nghiệp</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={rsvpForm.attendance}
                    onChange={(e) =>
                      setRsvpForm({ ...rsvpForm, attendance: e.target.value as typeof rsvpForm.attendance })
                    }
                    className="w-full rounded-xl border border-[var(--pastel-border)] px-3 py-2.5 text-sm bg-white"
                  >
                    <option value="attending">Sẽ tham dự</option>
                    <option value="maybe">Có thể tham dự</option>
                    <option value="declined">Rất tiếc bận</option>
                  </select>
                  {rsvpForm.attendance !== "declined" ? (
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={rsvpForm.guest_count}
                      onChange={(e) =>
                        setRsvpForm({ ...rsvpForm, guest_count: Math.max(1, Number(e.target.value) || 1) })
                      }
                      placeholder="Số người"
                      className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
                    />
                  ) : (
                    <div className="flex items-center justify-center rounded-xl bg-[var(--pastel-pink-soft)] text-xs text-[var(--pastel-muted)] px-2">
                      Không tham dự (0 khách)
                    </div>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={rsvpForm.note}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, note: e.target.value })}
                  placeholder="Ghi chú (VD: ăn chay, đi cùng bé...)"
                  className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  className="w-full rounded-full bg-pastel-duo-strong py-3 text-sm font-bold text-white cursor-pointer"
                >
                  Gửi xác nhận tham dự
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Wish Modal */}
      {wishOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[var(--pastel-border)] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">
                Gửi lời chúc cưới
              </h3>
              <button
                type="button"
                onClick={() => setWishOpen(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={submitWish} className="space-y-3">
              {wishError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                  {wishError}
                </div>
              )}
              <input
                required
                value={wishForm.author_name}
                onChange={(e) => setWishForm({ ...wishForm, author_name: e.target.value })}
                placeholder="Tên người gửi *"
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
              />
              <textarea
                required
                rows={3}
                value={wishForm.message}
                onChange={(e) => setWishForm({ ...wishForm, message: e.target.value })}
                placeholder="Viết lời chúc tốt đẹp gửi tới cô dâu & chú rể..."
                className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-pastel-duo-strong py-3 text-sm font-bold text-white cursor-pointer"
              >
                Gửi lời chúc
              </button>
            </form>
          </div>
        </div>
      )}

      {/* QR Gift Box Modal */}
      {giftOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 border border-[var(--pastel-border)] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">
                Hộp mừng cưới QR (0% phí)
              </h3>
              <button
                type="button"
                onClick={() => setGiftOpen(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {qrAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="rounded-2xl bg-pastel-duo p-4 border border-[var(--pastel-border)] text-center space-y-2"
                >
                  <p className="text-xs font-bold uppercase text-[var(--pastel-pink-deep)]">
                    {acc.displayName}
                  </p>
                  <img
                    src={acc.qrCode || "/qr-presets/qr-mau.png"}
                    alt={acc.name}
                    className="w-36 h-36 mx-auto rounded-xl bg-white p-2 object-contain"
                  />
                  <p className="text-xs font-bold text-[var(--pastel-ink)]">{acc.name}</p>
                  <p className="text-[11px] text-[var(--pastel-muted)]">{acc.bank}</p>
                  <button
                    type="button"
                    onClick={() => copyText(acc.id, acc.accountNumber)}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[var(--pastel-mint-deep)] border border-[var(--pastel-border)] cursor-pointer"
                  >
                    {copiedKey === acc.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {acc.accountNumber}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Personalized Guest Share Modal */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[var(--pastel-border)] shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">
                Tạo link thiệp có tên riêng khách mời
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={customGuest}
              onChange={(e) => setCustomGuest(e.target.value)}
              placeholder="Nhập tên khách mời (VD: Anh Minh & Chị Lan)"
              className="w-full rounded-xl border border-[var(--pastel-border)] px-3.5 py-2.5 text-sm"
            />
            <div className="rounded-xl bg-[var(--pastel-mint-soft)] p-3 text-xs break-all text-[var(--pastel-ink)] font-mono">
              {shareUrl}
            </div>
            <button
              type="button"
              onClick={() => copyText("share", shareUrl)}
              className="w-full rounded-full bg-pastel-duo-strong py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              {copiedKey === "share" ? "Đã copy link gửi Zalo!" : "Copy link mời khách"}
            </button>
          </div>
        </div>
      )}

      {/* Info Modal */}
      {infoOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border border-[var(--pastel-border)] shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg text-[var(--pastel-ink)]">{item.name}</h3>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                className="p-1.5 rounded-full hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[var(--pastel-muted)]">
              {tplItem?.description || "Thiệp cưới điện tử tạo bởi Wedding."}
            </p>
            <button
              type="button"
              onClick={handleUseTemplate}
              className="w-full rounded-full bg-pastel-duo-strong py-3 text-sm font-bold text-white cursor-pointer"
            >
              Dùng mẫu này ngay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
