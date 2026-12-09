"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  Plus,
  RotateCcw,
  Pencil,
  Download,
  Printer,
  ChevronDown,
  ChevronUp,
  Search,
  Trash2,
  Check,
  X,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { PlannerRingProgress } from "./PlannerRingProgress";
import { downloadCsv, loadPlannerStorage, savePlannerStorage } from "@/lib/planner-utils";

export interface BudgetGroup {
  time: string;
  items: Array<{
    id: number;
    label: string;
    status: boolean;
    planned?: number;
    actual?: number;
  }>;
}

const STORAGE_KEY = "wedding_budget_v2";
const LEGACY_KEY = "miwedi_budget_v1";

export function BudgetClient({ initialGroups }: { initialGroups: BudgetGroup[] }) {
  const [groups, setGroups] = useState<BudgetGroup[]>(initialGroups);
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
    id: number;
    label: string;
  } | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "todo" | "done" | "over">("all");
  const [newItem, setNewItem] = useState({ groupIdx: 0, label: "", planned: "", actual: "" });

  useEffect(() => {
    setGroups(loadPlannerStorage(STORAGE_KEY, LEGACY_KEY, initialGroups));
  }, [initialGroups]);

  const persist = (next: BudgetGroup[]) => {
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
    const el = document.getElementById(`budget-stage-${gIdx}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updateItem = (
    gIdx: number,
    itemId: number,
    patch: Partial<{ label: string; status: boolean; planned: number; actual: number }>
  ) => {
    const cleanPatch = { ...patch };
    if (cleanPatch.planned !== undefined) {
      cleanPatch.planned = Math.max(0, Number(cleanPatch.planned) || 0);
    }
    if (cleanPatch.actual !== undefined) {
      cleanPatch.actual = Math.max(0, Number(cleanPatch.actual) || 0);
    }
    const next = groups.map((g, gi) =>
      gi !== gIdx
        ? g
        : {
            ...g,
            items: g.items.map((it) => (it.id === itemId ? { ...it, ...cleanPatch } : it)),
          }
    );
    persist(next);
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.label.trim()) return;
    const next = groups.map((g, gi) =>
      gi !== newItem.groupIdx
        ? g
        : {
            ...g,
            items: [
              ...g.items,
              {
                id: Date.now(),
                label: newItem.label.trim(),
                status: false,
                planned: Math.max(0, Number(newItem.planned || 0) || 0),
                actual: Math.max(0, Number(newItem.actual || 0) || 0),
              },
            ],
          }
    );
    persist(next);
    setOpenStages((prev) => ({ ...prev, [newItem.groupIdx]: true }));
    setNewItem({ ...newItem, label: "", planned: "", actual: "" });
  };

  const saveEditLabel = () => {
    if (!editingItem || !editingItem.label.trim()) return;
    updateItem(editingItem.gIdx, editingItem.id, { label: editingItem.label.trim() });
    setEditingItem(null);
  };

  const deleteItem = (gIdx: number, itemId: number) => {
    const next = groups.map((g, gi) =>
      gi !== gIdx ? g : { ...g, items: g.items.filter((it) => it.id !== itemId) }
    );
    persist(next);
  };

  const resetAll = () => {
    setEditingItem(null);
    persist(initialGroups);
  };

  const exportCsv = () => {
    const rows: string[][] = [
      ["STT", "Giai đoạn / Sự kiện", "Công việc", "Ngân sách dự kiến (VNĐ)", "Chi phí thực tế (VNĐ)", "Trạng thái"],
    ];
    let stt = 1;
    groups.forEach((g) => {
      g.items.forEach((it) => {
        rows.push([
          String(stt++),
          g.time,
          it.label,
          String(Number(it.planned || 0)),
          String(Number(it.actual || 0)),
          it.status ? "Đã xong" : "Chưa xong",
        ]);
      });
    });
    downloadCsv("du-tru-chi-phi-dam-cuoi.csv", rows);
  };

  const summary = useMemo(() => {
    let planned = 0;
    let actual = 0;
    let totalCount = 0;
    let doneCount = 0;
    const stageStats = groups.map((g) => {
      let gp = 0;
      let ga = 0;
      let gd = 0;
      g.items.forEach((it) => {
        gp += Number(it.planned || 0);
        ga += Number(it.actual || 0);
        totalCount++;
        if (it.status) {
          gd++;
          doneCount++;
        }
      });
      planned += gp;
      actual += ga;
      return {
        time: g.time,
        total: g.items.length,
        done: gd,
        planned: gp,
        actual: ga,
        pct: g.items.length ? Math.round((gd / g.items.length) * 100) : 0,
      };
    });
    return {
      planned,
      actual,
      diff: planned - actual,
      totalCount,
      doneCount,
      pct: totalCount ? Math.round((doneCount / totalCount) * 100) : 0,
      spendPct: planned > 0 ? Math.min(100, Math.round((actual / planned) * 100)) : 0,
      stageStats,
    };
  }, [groups]);

  const query = search.trim().toLowerCase();
  let runningRowNumber = 0;

  return (
    <div className="bg-white min-h-screen">
      {/* Clean White Header */}
      <section className="bg-white border-b border-[#E5E7EB]">
        <div className="container mx-auto max-w-6xl px-4 lg:px-8 py-8 md:py-10">
          <nav className="text-xs text-[#6B7280] flex items-center gap-2 mb-4">
            <Link href="/" className="hover:text-[#5C1429]">Trang chủ</Link>
            <span>›</span>
            <span className="text-[#1F1A1C] font-medium">Bảng dự trù chi phí đám cưới</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C1429]">
                <Wallet className="w-3.5 h-3.5" />
                Quản lý ngân sách cưới
              </span>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#1F1A1C] mt-1.5">
                Bảng dự trù chi phí đám cưới
              </h1>
              <p className="text-sm sm:text-base text-[#4B5563] mt-2 max-w-2xl">
                Theo dõi ngân sách dự kiến và chi phí thực tế cho {summary.totalCount} hạng mục theo từng nghi lễ. Hệ thống tự động cộng tổng, báo chênh lệch và lưu trên trình duyệt.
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
        {/* 3 Money KPI Cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[#E5E7EB] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Tổng ngân sách dự kiến
            </p>
            <p className="font-heading text-2xl sm:text-3xl font-bold text-[#1F1A1C] mt-1.5">
              {summary.planned.toLocaleString("vi-VN")} ₫
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E5E7EB] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Tổng chi phí thực tế
            </p>
            <p className="font-heading text-2xl sm:text-3xl font-bold text-[#5C1429] mt-1.5">
              {summary.actual.toLocaleString("vi-VN")} ₫
            </p>
          </div>
          <div className="rounded-2xl bg-[#F6F6F6] border border-[#E5E7EB] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              {summary.diff >= 0 ? "Còn dư" : "Vượt ngân sách"}
            </p>
            <p
              className={`font-heading text-2xl sm:text-3xl font-bold mt-1.5 ${
                summary.diff >= 0 ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {summary.diff < 0 ? "-" : ""}
              {Math.abs(summary.diff).toLocaleString("vi-VN")} ₫
            </p>
          </div>
        </div>

        {/* Progress Overview */}
        <div className="rounded-2xl bg-white border border-[#E5E7EB] p-6 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 flex flex-col items-center text-center lg:border-r lg:border-[#E5E7EB] lg:pr-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-3">
              Tổng quan tiến độ
            </p>
            <PlannerRingProgress percent={summary.pct} />
            <p className="text-sm text-[#4B5563] mt-3">
              Đã xong <strong className="text-[#1F1A1C]">{summary.doneCount}</strong> / {summary.totalCount} hạng mục
            </p>
          </div>

          <div className="lg:col-span-8">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Chi tiết theo giai đoạn
              </p>
              <span className="text-xs text-[#6B7280]">Bấm vào sự kiện để cuộn xuống bảng</span>
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {summary.stageStats.map((st, idx) => (
                <button
                  key={st.time}
                  type="button"
                  onClick={() => jumpToStage(idx)}
                  className="text-left rounded-xl bg-[#F6F6F6] border border-[#E5E7EB] hover:border-[#5C1429]/40 p-3.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1F1A1C] mb-1.5">
                    <span className="truncate">{st.time}</span>
                    <span className="text-[#5C1429] font-bold shrink-0">{st.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white overflow-hidden border border-[#E5E7EB]">
                    <div
                      className="h-full bg-[#5C1429] transition-all duration-300"
                      style={{ width: `${st.pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#6B7280] mt-1.5 truncate">
                    Dự kiến: {st.planned.toLocaleString("vi-VN")}₫ · Chi: {st.actual.toLocaleString("vi-VN")}₫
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
                placeholder="Tìm hạng mục chi phí, ví dụ: váy cưới, tráp, nhà hàng..."
                className="w-full rounded-full border border-[#E5E7EB] bg-white pl-10 pr-4 py-2 text-sm text-[#1F1A1C] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#5C1429]/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {([
                { id: "all", label: `Tất cả (${summary.totalCount})` },
                { id: "todo", label: `Chưa xong (${summary.totalCount - summary.doneCount})` },
                { id: "done", label: `Đã xong (${summary.doneCount})` },
                { id: "over", label: "Vượt dự kiến" },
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

          <form onSubmit={addItem} className="grid sm:grid-cols-12 gap-2.5 pt-2 border-t border-[#E5E7EB]">
            <select
              value={newItem.groupIdx}
              onChange={(e) => setNewItem({ ...newItem, groupIdx: Number(e.target.value) })}
              className="sm:col-span-3 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#1F1A1C]"
            >
              {groups.map((g, i) => (
                <option key={g.time} value={i}>
                  {g.time}
                </option>
              ))}
            </select>
            <input
              value={newItem.label}
              onChange={(e) => setNewItem({ ...newItem, label: e.target.value })}
              placeholder="Tên hạng mục chi phí mới..."
              className="sm:col-span-3 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm text-[#1F1A1C] placeholder:text-[#6B7280]"
            />
            <input
              type="number"
              min={0}
              step={100000}
              value={newItem.planned}
              onChange={(e) => setNewItem({ ...newItem, planned: e.target.value })}
              placeholder="Ngân sách (₫)"
              className="sm:col-span-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#1F1A1C] placeholder:text-[#6B7280]"
            />
            <input
              type="number"
              min={0}
              step={100000}
              value={newItem.actual}
              onChange={(e) => setNewItem({ ...newItem, actual: e.target.value })}
              placeholder="Thực tế (₫)"
              className="sm:col-span-2 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#1F1A1C] placeholder:text-[#6B7280]"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#5C1429] hover:bg-[#7A1C34] px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm
            </button>
          </form>
        </div>

        {/* Budget Tables per Stage */}
        <div className="space-y-4">
          {groups.map((g, gIdx) => {
            const st = summary.stageStats[gIdx];
            const filteredItems = g.items.filter((it) => {
              if (statusFilter === "todo" && it.status) return false;
              if (statusFilter === "done" && !it.status) return false;
              if (statusFilter === "over" && (Number(it.actual || 0) <= Number(it.planned || 0))) {
                return false;
              }
              if (query && !it.label.toLowerCase().includes(query) && !g.time.toLowerCase().includes(query)) {
                return false;
              }
              return true;
            });

            if ((query || statusFilter !== "all") && filteredItems.length === 0) return null;

            const isOpen = query || statusFilter !== "all" ? true : Boolean(openStages[gIdx]);

            return (
              <div
                key={g.time}
                id={`budget-stage-${gIdx}`}
                className="rounded-2xl bg-white border border-[#E5E7EB] overflow-hidden scroll-mt-24"
              >
                <button
                  type="button"
                  onClick={() => toggleStageOpen(gIdx)}
                  className="w-full px-5 sm:px-6 py-4 bg-[#F6F6F6] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#F3F4F6] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#5C1429] text-xs font-bold text-white">
                      {gIdx + 1}
                    </span>
                    <div>
                      <h2 className="font-heading text-base sm:text-lg font-bold text-[#1F1A1C]">
                        {g.time}
                      </h2>
                      <p className="text-xs text-[#6B7280]">
                        {st.done}/{st.total} xong ({st.pct}%)
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium text-[#4B5563]">
                    <span>
                      Dự kiến: <strong className="text-[#1F1A1C]">{st.planned.toLocaleString("vi-VN")} ₫</strong>
                    </span>
                    <span>
                      Thực tế: <strong className="text-[#5C1429]">{st.actual.toLocaleString("vi-VN")} ₫</strong>
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#4B5563]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#4B5563]" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-white border-b border-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                        <tr>
                          <th className="py-3 px-4 text-center w-12">STT</th>
                          <th className="py-3 px-4 text-left">Công việc / Hạng mục</th>
                          <th className="py-3 px-4 text-right w-40">Ngân sách (₫)</th>
                          <th className="py-3 px-4 text-right w-40">Thực tế (₫)</th>
                          <th className="py-3 px-4 text-right w-32 hidden md:table-cell">Chênh lệch</th>
                          <th className="py-3 px-4 text-center w-24">Xong</th>
                          {editMode && <th className="py-3 px-4 text-right w-24">Sửa/Xoá</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {filteredItems.map((it) => {
                          runningRowNumber++;
                          const rowDiff = Number(it.planned || 0) - Number(it.actual || 0);
                          const isEditing = editingItem?.gIdx === gIdx && editingItem?.id === it.id;
                          return (
                            <tr
                              key={it.id}
                              className={`transition-colors ${
                                it.status ? "bg-[#FAFAFA]" : "bg-white hover:bg-[#F6F6F6]/60"
                              }`}
                            >
                              <td className="py-3 px-4 text-center text-xs font-medium text-[#6B7280] align-top">
                                {runningRowNumber}
                              </td>
                              <td className="py-3 px-4 align-top">
                                {isEditing ? (
                                  <textarea
                                    rows={2}
                                    value={editingItem.label}
                                    onChange={(e) =>
                                      setEditingItem({ ...editingItem, label: e.target.value })
                                    }
                                    className="w-full rounded-lg border border-[#5C1429] px-2.5 py-1 text-sm text-[#1F1A1C]"
                                  />
                                ) : (
                                  <span
                                    onClick={() => updateItem(gIdx, it.id, { status: !it.status })}
                                    className={`block whitespace-pre-line cursor-pointer ${
                                      it.status ? "line-through text-[#6B7280]" : "text-[#1F1A1C]"
                                    }`}
                                  >
                                    {it.label}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-right align-top">
                                <input
                                  type="number"
                                  min={0}
                                  step={100000}
                                  value={it.planned || ""}
                                  placeholder="0"
                                  onChange={(e) =>
                                    updateItem(gIdx, it.id, { planned: Number(e.target.value || 0) })
                                  }
                                  className="w-32 text-right rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-sm text-[#1F1A1C] focus:outline-none focus:ring-2 focus:ring-[#5C1429]/20"
                                />
                              </td>
                              <td className="py-2.5 px-4 text-right align-top">
                                <input
                                  type="number"
                                  min={0}
                                  step={100000}
                                  value={it.actual || ""}
                                  placeholder="0"
                                  onChange={(e) =>
                                    updateItem(gIdx, it.id, { actual: Number(e.target.value || 0) })
                                  }
                                  className="w-32 text-right rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-sm text-[#5C1429] font-medium focus:outline-none focus:ring-2 focus:ring-[#5C1429]/20"
                                />
                              </td>
                              <td
                                className={`py-3 px-4 text-right text-xs font-semibold hidden md:table-cell align-top ${
                                  rowDiff < 0
                                    ? "text-rose-600"
                                    : rowDiff > 0
                                    ? "text-emerald-700"
                                    : "text-[#6B7280]"
                                }`}
                              >
                                {it.planned || it.actual
                                  ? `${rowDiff > 0 ? "+" : ""}${rowDiff.toLocaleString("vi-VN")} ₫`
                                  : "—"}
                              </td>
                              <td className="py-3 px-4 text-center align-top">
                                <input
                                  type="checkbox"
                                  checked={it.status}
                                  onChange={() => updateItem(gIdx, it.id, { status: !it.status })}
                                  className="h-4 w-4 accent-[#5C1429] rounded cursor-pointer"
                                />
                              </td>
                              {editMode && (
                                <td className="py-2.5 px-4 text-right align-top">
                                  {isEditing ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={saveEditLabel}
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
                                          setEditingItem({ gIdx, id: it.id, label: it.label })
                                        }
                                        className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#4B5563] hover:text-[#5C1429] cursor-pointer"
                                        title="Sửa tên"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => deleteItem(gIdx, it.id)}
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
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Cross-link & Guide Section (matching Miwedi structure) */}
        <section className="rounded-2xl bg-[#F6F6F6] border border-[#E5E7EB] p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5C1429]">
            <BookOpen className="w-4 h-4" />
            Hướng dẫn quản lý ngân sách cưới
          </div>
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#1F1A1C]">
            Lập dự trù kinh phí đám cưới
          </h2>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            Bảng chia chi phí theo từng phần việc: thống nhất hai gia đình, sửa chữa nhà cửa, chụp ảnh cưới, lễ dạm ngõ, lễ ăn hỏi và lễ thành hôn. Với mỗi hạng mục, nhập ngân sách dự kiến và số tiền đã chi thực tế; hệ thống tự cộng tổng và báo còn dư hay đã vượt ngân sách.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/checklist-chuan-bi-dam-cuoi"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#5C1429] hover:bg-[#7A1C34] px-5 py-2.5 text-xs font-semibold text-white transition-colors"
            >
              Xem Checklist chuẩn bị đám cưới
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/blogs/bai-viet/lap-ngan-sach-khi-chuan-bi-dam-cuoi-nhu-the-nao-de-khong-bi-vuot-chi"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1F1A1C] bg-white px-5 py-2.5 text-xs font-semibold text-[#1F1A1C] hover:bg-[#1F1A1C] hover:text-white transition-colors"
            >
              Đọc bài: Lập ngân sách khi chuẩn bị đám cưới
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
