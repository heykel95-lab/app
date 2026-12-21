// ── helpers ───────────────────────────────────────────────────────────────────
export function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
export function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}
export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function fmtShort(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export const NOTE_COLORS = [
  "#ffffff", // white
  "#fef9c3", // yellow
  "#dbeafe", // blue
  "#dcfce7", // green
  "#fce7f3", // pink
  "#ede9fe", // purple
  "#ffedd5", // orange
  "#1e293b", // dark slate
  "#1e1a2e", // dark purple
  "#14291a", // dark green
];
export const NOTE_ACCENT = [
  "#2563eb", // white → blue
  "#ca8a04", // yellow → amber
  "#1d4ed8", // blue → deep blue
  "#16a34a", // green → emerald
  "#db2777", // pink → rose
  "#7c3aed", // purple → violet
  "#ea580c", // orange → burnt orange
  "#38bdf8", // dark slate → sky
  "#a78bfa", // dark purple → lavender
  "#4ade80", // dark green → lime
];
