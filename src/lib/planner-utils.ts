"use client";

/** Escape a single CSV cell per RFC 4180 and prepend BOM on export for Vietnamese Excel support. */
export function downloadCsv(filename: string, rows: string[][]): void {
  const escapeCell = (cell: string) => {
    const clean = String(cell ?? "").replace(/\r?\n/g, " ");
    return /[",]/.test(clean) ? `"${clean.replace(/"/g, '""')}"` : clean;
  };
  const csv = "\uFEFF" + rows.map((row) => row.map(escapeCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Load a non-empty JSON array from localStorage, falling back to legacyKey or default items. */
export function loadPlannerStorage<T>(key: string, legacyKey: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as T[];
    }
    const legacy = localStorage.getItem(legacyKey);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as T[];
    }
  } catch {
    // Ignore storage read or parse errors in restricted browsing contexts.
  }
  return fallback;
}

export function savePlannerStorage<T>(key: string, value: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/storage errors.
  }
}
