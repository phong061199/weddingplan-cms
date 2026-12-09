"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  Check,
  X,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { PlannerRingProgress } from "./PlannerRingProgress";
import { downloadCsv, loadPlannerStorage, savePlannerStorage } from "@/lib/planner-utils";

export interface ChecklistGroup {
  time: string;
  categories: Array<{
    name: string;
    items: Array<{ id: number; label: string; status: boolean }>;
  }>;
}

const STORAGE_KEY = "wedding_checklist_v2";
const LEGACY_KEY = "miwedi_checklist_v1";

export function ChecklistClient({ initialGroups }: { initialGroups: ChecklistGroup[] }) {
  const [groups, setGroups] = useState<ChecklistGroup[]>(initialGroups);
  const [openStages, setOpenStages] = useState<Record<number, boolean>>(() => {
    const map: Record<number, boolean> = {};
    initialGroups.forEach((_, idx) => {
      map[idx] = true;
    });
    return map;
  });
  const [editMode, setEditMode] = useState(false);
  const [editingItem, setEditingItem] = useState<{
    gIdx: number;
    cIdx: number;
    id: number;
    label: string;
  } | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "todo" | "done">("all");
  const [newTask, setNewTask] = useState({ stageIdx: 0, categoryName: "", label: "" });

  useEffect(() => {
    setGroups(loadPlannerStorage(STORAGE_KEY, LEGACY_KEY, initialGroups));
  }, [initialGroups]);

  const persist = (next: ChecklistGroup[]) => {
    setGroups(next);
    savePlannerStorage(STORAGE_KEY, next);
  };

  const toggleStageOpen = (gIdx: number) => {
    setOpenStages((prev) => ({ ...prev, [gIdx]: !prev[gIdx] }));
  };

  const setAllStagesOpen = (open: boolean) => {
    const next: Record<number, boolean> = {};
    groups.forEach((_, idx) => {
      next[idx] = open;
    });
    setOpenStages(next);
  };

  const jumpToStage = (gIdx: number) => {
    setOpenStages((prev) => ({ ...prev, [gIdx]: true }));
    const el = document.getElementById(`checklist-stage-${gIdx}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleItem = (gIdx: number, cIdx: number, itemId: number) => {
    const next = groups.map((g, gi) =>
      gi !== gIdx
        ? g
        : {
            ...g,
            categories: g.categories.map((c, ci) =>
              ci !== cIdx
                ? c
                : {
                    ...c,
                    items: c.items.map((it) =>
                      it.id === itemId ? { ...it, status: !it.status } : it
                    ),
                  }
            ),
          }
    );
    persist(next);
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newTask.label.trim();
    if (!label) return;
    const catTarget = newTask.categoryName.trim();
    const next = groups.map((g, gi) => {
      if (gi !== newTask.stageIdx) return g;
      const cats = [...g.categories];
      const existingIdx = catTarget
        ? cats.findIndex((c) => c.name.toLowerCase() === catTarget.toLowerCase())
        : 0;
      const item = { id: Date.now(), label, status: false };
      if (existingIdx >= 0 && cats[existingIdx]) {
        cats[existingIdx] = {
          ...cats[existingIdx],
          items: [...cats[existingIdx].items, item],
        };
      } else {
        cats.push({ name: catTarget || "Việc bổ sung", items: [item] });
      }
      return { ...g, categories: cats };
    });
    persist(next);
    setOpenStages((prev) => ({ ...prev, [newTask.stageIdx]: true }));
    setNewTask({ ...newTask, label: "", categoryName: "" });
  };

  const saveEditItem = () => {
    if (!editingItem || !editingItem.label.trim()) return;
    const { gIdx, cIdx, id, label } = editingItem;
    const next = groups.map((g, gi) =>
      gi !== gIdx
        ? g
        : {
            ...g,
            categories: g.categories.map((c, ci) =>
              ci !== cIdx
                ? c
                : {
                    ...c,
                    items: c.items.map((it) => (it.id === id ? { ...it, label: label.trim() } : it)),
                  }
            ),
          }
    );
    persist(next);
    setEditingItem(null);
  };

  const deleteItem = (gIdx: number, cIdx: number, itemId: number) => {
    const next = groups.map((g, gi) =>
      gi !== gIdx
        ? g
        : {
            ...g,
            categories: g.categories
              .map((c, ci) =>
                ci !== cIdx ? c : { ...c, items: c.items.filter((it) => it.id !== itemId) }
              )
              .filter((c) => c.items.length > 0),
          }
    );
    persist(next);
  };

  const resetAll = () => {
    setEditingItem(null);
    persist(initialGroups);
  };

  const exportCsv = () => {
    const rows: string[][] = [["STT", "Giai đoạn", "Phân loại", "Hạng mục", "Trạng thái"]];
    let stt = 1;
    groups.forEach((g) => {
      g.categories.forEach((c) => {
        c.items.forEach((it) => {
          rows.push([String(stt++), g.time, c.name, it.label, it.status ? "Đã xong" : "Chưa xong"]);
        });
      });
    });
    downloadCsv("checklist-chuan-bi-dam-cuoi.csv", rows);
  };

  const stats = useMemo(() => {
    let total = 0;
    let done = 0;
    const perGroup = groups.map((g) => {
      let gt = 0;
      let gd = 0;
      g.categories.forEach((c) =>
        c.items.forEach((it) => {
          gt++;
          if (it.status) gd++;
        })
      );
      total += gt;
      done += gd;
      return { time: g.time, total: gt, done: gd, pct: gt ? Math.round((gd / gt) * 100) : 0 };
    });
    return { total, done, pct: total ? Math.round((done / total) * 100) : 0, perGroup };
  }, [groups]);

  const query = search.trim().toLowerCase();
  const stageCategories = groups[newTask.stageIdx]?.categories ?? [];

  let runningRowNumber = 0;

  return (
    <div className="bg-white min-h-screen">
      {/* Clean White Header */}
      <section className="bg-white border-b border-[#E5E7EB]">
        <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-8 md:py-10">
          <nav className="text-xs text-[#6B7280] flex items-center gap-2 mb-4">
            <Link href="/" className="hover:text-[#5C1429]">Trang chủ</Link>
            <span>›</span>
            <span className="text-[#1F1A1C] font-medium">Checklist chuẩn bị đám cưới</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C1429]">
                <CheckSquare className="w-3.5 h-3.5" />
                Công cụ cưới miễn phí
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#1F1A1C] mt-1.5">
                Checklist chuẩn bị đám cưới
              </h1>
              <p className="text-sm sm:text-base text-[#4B5563] mt-2 max-w-2xl">
                Theo dõi và quản lý {stats.total} công việc cần làm cho ngày trọng đại từ 6 tháng trước cưới đến ngày cuối cùng. Dữ liệu tự động lưu trên trình duyệt của bạn.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditMode((v) => !v);
                  setEditingItem(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  editMode
                    ? "bg-[#5C1429] text-white border-[#5C1429]"
                    : "bg-white text-[#1F1A1C] border-[#E5E7EB] hover:border-[#5C1429]/40"
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                {editMode ? "Xong chỉnh sửa" : "Chỉnh sửa"}
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#1F1A1C] hover:border-[#5C1429]/40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#5C1429]" />
                Xuất Excel/CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#1F1A1C] hover:border-[#5C1429]/40 cursor-pointer print:hidden"
              >
                <Printer className="w-3.5 h-3.5 text-[#6B7280]" />
                In
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#6B7280] hover:text-[#5C1429] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Đặt lại mặc định
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-8 space-y-7">
        {/* Progress Overview */}
        <div className="rounded-2xl bg-white border border-[#E5E7EB] p-6 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 flex flex-col items-center text-center lg:border-r lg:border-[#E5E7EB] lg:pr-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-3">
              Tổng quan tiến độ
            </p>
            <PlannerRingProgress percent={stats.pct} />
            <p className="text-sm text-[#4B5563] mt-3">
              Bạn đã hoàn thành <strong className="text-[#1F1A1C]">{stats.done}</strong> / {stats.total} công việc
            </p>
          </div>

          <div className="lg:col-span-8">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Chi tiết theo giai đoạn
              </p>
              <span className="text-xs text-[#6B7280]">Bấm vào mốc thời gian để cuộn tới</span>
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {stats.perGroup.map((pg, idx) => (
                <button
                  key={pg.time}
                  type="button"
                  onClick={() => jumpToStage(idx)}
                  className="text-left rounded-xl bg-[#F6F6F6] border border-[#E5E7EB] hover:border-[#5C1429]/40 p-3.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1F1A1C] mb-1.5">
                    <span className="truncate">{pg.time}</span>
                    <span className="text-[#5C1429] font-bold shrink-0">{pg.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white overflow-hidden border border-[#E5E7EB]">
                    <div
                      className="h-full bg-[#5C1429] transition-all duration-300"
                      style={{ width: `${pg.pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#6B7280] mt-1.5">
                    {pg.done}/{pg.total} mục hoàn thành
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search, Filter & Add Form */}
        <div className="rounded-2xl bg-[#F6F6F6] border border-[#E5E7EB] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm hạng mục, ví dụ: chụp ảnh, thiệp cưới, makeup..."
                className="w-full rounded-full border border-[#E5E7EB] bg-white pl-10 pr-4 py-2 text-sm text-[#1F1A1C] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#5C1429]/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {([
                { id: "all", label: `Tất cả (${stats.total})` },
                { id: "todo", label: `Chưa xong (${stats.total - stats.done})` },
                { id: "done", label: `Đã xong (${stats.done})` },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? "bg-[#5C1429] text-white border-[#5C1429]"
                      : "bg-white text-[#4B5563] border-[#E5E7EB] hover:border-[#5C1429]/40"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAllStagesOpen(true)}
                className="rounded-full bg-white border border-[#E5E7EB] px-3 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#1F1A1C] cursor-pointer"
              >
                Mở tất cả
              </button>
              <button
                type="button"
                onClick={() => setAllStagesOpen(false)}
                className="rounded-full bg-white border border-[#E5E7EB] px-3 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#1F1A1C] cursor-pointer"
              >
                Thu gọn
              </button>
            </div>
          </div>

          <form onSubmit={addTask} className="grid sm:grid-cols-12 gap-2.5 pt-2 border-t border-[#E5E7EB]">
            <select
              value={newTask.stageIdx}
              onChange={(e) => setNewTask({ ...newTask, stageIdx: Number(e.target.value), categoryName: "" })}
              className="sm:col-span-3 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#1F1A1C]"
            >
              {groups.map((g, i) => (
                <option key={g.time} value={i}>
                  {g.time}
                </option>
              ))}
            </select>
            <input
              list={`cats-stage-${newTask.stageIdx}`}
              value={newTask.categoryName}
              onChange={(e) => setNewTask({ ...newTask, categoryName: e.target.value })}
              placeholder={`Phân loại (VD: ${stageCategories[0]?.name || "Việc bổ sung"})`}
              className="sm:col-span-3 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#1F1A1C] placeholder:text-[#6B7280]"
            />
            <datalist id={`cats-stage-${newTask.stageIdx}`}>
              {stageCategories.map((c) => (
                <option key={c.name} value={c.name} />
              ))}
            </datalist>
            <input
              value={newTask.label}
              onChange={(e) => setNewTask({ ...newTask, label: e.target.value })}
              placeholder="Thêm công việc riêng của hai bạn..."
              className="sm:col-span-4 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm text-[#1F1A1C] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#5C1429]/20"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#5C1429] hover:bg-[#7A1C34] px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm việc
            </button>
          </form>
        </div>

        {/* Checklist Stages Table + Mobile Cards */}
        <div className="space-y-4">
          {groups.map((g, gIdx) => {
            const st = stats.perGroup[gIdx];
            const filteredCats = g.categories
              .map((cat, cIdx) => {
                const items = cat.items.filter((it) => {
                  if (statusFilter === "todo" && it.status) return false;
                  if (statusFilter === "done" && !it.status) return false;
                  if (query && !it.label.toLowerCase().includes(query) && !cat.name.toLowerCase().includes(query)) {
                    return false;
                  }
                  return true;
                });
                return { ...cat, cIdx, items };
              })
              .filter((c) => c.items.length > 0);

            if ((query || statusFilter !== "all") && filteredCats.length === 0) return null;

            const isOpen = query || statusFilter !== "all" ? true : Boolean(openStages[gIdx]);

            return (
              <div
                key={g.time}
                id={`checklist-stage-${gIdx}`}
                className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden scroll-mt-24"
              >
                <button
                  type="button"
                  onClick={() => toggleStageOpen(gIdx)}
                  className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 bg-[#F6F6F6] border-b border-[#E5E7EB] text-left cursor-pointer hover:bg-[#F3F4F6] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#5C1429] text-xs font-bold text-white">
                      {gIdx + 1}
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-heading text-base sm:text-lg font-bold text-[#1F1A1C] truncate">
                        {g.time}
                      </h2>
                      <p className="text-xs text-[#6B7280]">
                        Tiến độ: {st.done}/{st.total} mục ({st.pct}%)
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden sm:inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#5C1429] border border-[#E5E7EB]">
                      {st.pct}%
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#4B5563]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#4B5563]" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <>
                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-white border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                          <tr>
                            <th className="py-3 px-4 text-center w-14">STT</th>
                            <th className="py-3 px-4 text-left w-48">Phân loại</th>
                            <th className="py-3 px-4 text-left">Hạng mục công việc</th>
                            <th className="py-3 px-4 text-center w-32">Trạng thái</th>
                            {editMode && <th className="py-3 px-4 text-right w-28">Thao tác</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E7EB]">
                          {filteredCats.map((cat) =>
                            cat.items.map((item, idxInCat) => {
                              runningRowNumber++;
                              const isEditing =
                                editingItem?.gIdx === gIdx &&
                                editingItem?.cIdx === cat.cIdx &&
                                editingItem?.id === item.id;
                              return (
                                <tr
                                  key={item.id}
                                  className={`transition-colors ${
                                    item.status ? "bg-[#FAFAFA]" : "bg-white hover:bg-[#F6F6F6]/60"
                                  }`}
                                >
                                  <td className="py-3.5 px-4 text-center text-xs font-medium text-[#6B7280] align-top">
                                    {runningRowNumber}
                                  </td>
                                  <td className="py-3.5 px-4 align-top">
                                    {idxInCat === 0 ? (
                                      <span className="inline-block rounded-md bg-[#F6F6F6] border border-[#E5E7EB] px-2.5 py-1 text-xs font-semibold text-[#5C1429]">
                                        {cat.name}
                                      </span>
                                    ) : (
                                      <span className="text-xs text-[#9CA3AF]">{cat.name}</span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 align-top">
                                    {isEditing ? (
                                      <textarea
                                        rows={2}
                                        value={editingItem.label}
                                        onChange={(e) =>
                                          setEditingItem({ ...editingItem, label: e.target.value })
                                        }
                                        className="w-full rounded-lg border border-[#5C1429] px-3 py-1.5 text-sm text-[#1F1A1C] focus:outline-none"
                                      />
                                    ) : (
                                      <span
                                        onClick={() => toggleItem(gIdx, cat.cIdx, item.id)}
                                        className={`block whitespace-pre-line leading-relaxed cursor-pointer ${
                                          item.status
                                            ? "line-through text-[#6B7280]"
                                            : "text-[#1F1A1C]"
                                        }`}
                                      >
                                        {item.label}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 text-center align-top">
                                    <label className="inline-flex items-center gap-2 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={item.status}
                                        onChange={() => toggleItem(gIdx, cat.cIdx, item.id)}
                                        className="h-4 w-4 accent-[#5C1429] rounded cursor-pointer"
                                      />
                                      <span
                                        className={`text-xs font-medium ${
                                          item.status ? "text-[#5C1429]" : "text-[#6B7280]"
                                        }`}
                                      >
                                        {item.status ? "Xong" : "Chưa làm"}
                                      </span>
                                    </label>
                                  </td>
                                  {editMode && (
                                    <td className="py-3.5 px-4 text-right align-top">
                                      {isEditing ? (
                                        <div className="inline-flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={saveEditItem}
                                            className="p-1.5 rounded-lg bg-[#5C1429] text-white cursor-pointer"
                                            title="Lưu"
                                          >
                                            <Check className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setEditingItem(null)}
                                            className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#4B5563] cursor-pointer"
                                            title="Huỷ"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      ) : (
                                        <div className="inline-flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setEditingItem({
                                                gIdx,
                                                cIdx: cat.cIdx,
                                                id: item.id,
                                                label: item.label,
                                              })
                                            }
                                            className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#4B5563] hover:text-[#5C1429] cursor-pointer"
                                            title="Sửa tên"
                                          >
                                            <Pencil className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => deleteItem(gIdx, cat.cIdx, item.id)}
                                            className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#4B5563] hover:text-rose-600 cursor-pointer"
                                            title="Xoá hạng mục"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      )}
                                    </td>
                                  )}
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="md:hidden p-4 space-y-5">
                      {filteredCats.map((cat) => (
                        <div key={cat.name} className="space-y-2">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C1429]">
                            {cat.name}
                          </h3>
                          <div className="space-y-2">
                            {cat.items.map((item) => (
                              <div
                                key={item.id}
                                className={`flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                                  item.status
                                    ? "bg-[#F6F6F6] border-[#E5E7EB]"
                                    : "bg-white border-[#E5E7EB]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={item.status}
                                  onChange={() => toggleItem(gIdx, cat.cIdx, item.id)}
                                  className="mt-1 h-4 w-4 accent-[#5C1429] rounded shrink-0 cursor-pointer"
                                />
                                <div className="flex-1 min-w-0">
                                  <span
                                    onClick={() => toggleItem(gIdx, cat.cIdx, item.id)}
                                    className={`block text-sm whitespace-pre-line leading-relaxed cursor-pointer ${
                                      item.status ? "line-through text-[#6B7280]" : "text-[#1F1A1C]"
                                    }`}
                                  >
                                    {item.label}
                                  </span>
                                </div>
                                {editMode && (
                                  <button
                                    type="button"
                                    onClick={() => deleteItem(gIdx, cat.cIdx, item.id)}
                                    className="p-1 text-[#6B7280] hover:text-rose-600 shrink-0 cursor-pointer"
                                    aria-label="Xoá"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Cross-link & Guide Section (matching Miwedi structure) */}
        <section className="rounded-2xl bg-[#F6F6F6] border border-[#E5E7EB] p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5C1429]">
            <BookOpen className="w-4 h-4" />
            Hướng dẫn chuẩn bị đám cưới
          </div>
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#1F1A1C]">
            Những việc cần chuẩn bị trước đám cưới
          </h2>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            Checklist chia công việc theo từng mốc thời gian từ 6 tháng trước đám cưới đến ngày cuối cùng: sức khoẻ, nghi lễ truyền thống, chụp ảnh cưới, trang phục, thiệp mời và khách mời. Đánh dấu việc đã xong để theo dõi tiến độ từng giai đoạn; thêm, sửa hoặc xoá hạng mục cho hợp với kế hoạch riêng của hai bạn.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/du-tru-chi-phi-dam-cuoi"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#5C1429] hover:bg-[#7A1C34] px-5 py-2.5 text-xs font-semibold text-white transition-colors"
            >
              Mở Bảng dự trù chi phí đám cưới
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/blogs/bai-viet/checklist-chuan-bi-dam-cuoi-theo-moc-thoi-gian-6-thang-3-thang-va-1-tuan-truoc-ngay-cuoi"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1F1A1C] bg-white px-5 py-2.5 text-xs font-semibold text-[#1F1A1C] hover:bg-[#1F1A1C] hover:text-white transition-colors"
            >
              Đọc bài: Checklist chuẩn bị đám cưới theo mốc thời gian
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
