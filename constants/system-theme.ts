export type AppThemeMode = "dark" | "light";

export const darkSystemTheme = {
  mode: "dark" as const,
  bg: "#020817",
  bgSecondary: "#07111f",
  panel: "rgba(9, 25, 48, 0.82)",
  panelStrong: "rgba(6, 18, 34, 0.92)",
  panelSoft: "rgba(8, 22, 42, 0.88)",

  border: "rgba(103, 232, 249, 0.28)",
  borderStrong: "rgba(103, 232, 249, 0.52)",
  borderSoft: "rgba(147, 197, 253, 0.16)",

  glow: "#38bdf8",
  glowSoft: "rgba(56, 189, 248, 0.10)",
  glowSoft2: "rgba(59, 130, 246, 0.08)",
  purpleGlow: "rgba(168, 85, 247, 0.10)",

  text: "#f8fbff",
  textSoft: "#c3ddf5",
  textMuted: "#87a7c7",
  textDim: "#6d8dad",

  cyan: "#67e8f9",
  cyanBright: "#c9f7ff",
  blue: "#0ea5e9",

  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#f87171",
  chipBg: "rgba(14, 165, 233, 0.12)",
  chipBorder: "rgba(125, 211, 252, 0.28)",
};

export const lightSystemTheme = {
  mode: "light" as const,
  bg: "#eef6ff",
  bgSecondary: "#f7fbff",
  panel: "rgba(255, 255, 255, 0.92)",
  panelStrong: "rgba(255, 255, 255, 0.98)",
  panelSoft: "rgba(248, 252, 255, 0.96)",

  border: "rgba(14, 165, 233, 0.18)",
  borderStrong: "rgba(14, 165, 233, 0.40)",
  borderSoft: "rgba(59, 130, 246, 0.12)",

  glow: "#0ea5e9",
  glowSoft: "rgba(14, 165, 233, 0.08)",
  glowSoft2: "rgba(59, 130, 246, 0.05)",
  purpleGlow: "rgba(147, 51, 234, 0.06)",

  text: "#0f172a",
  textSoft: "#1e293b",
  textMuted: "#475569",
  textDim: "#64748b",

  cyan: "#0284c7",
  cyanBright: "#075985",
  blue: "#0ea5e9",

  success: "#16a34a",
  warning: "#d97706",
  danger: "#dc2626",
  chipBg: "rgba(14, 165, 233, 0.08)",
  chipBorder: "rgba(14, 165, 233, 0.18)",
};

export type SystemTheme = {
  mode: AppThemeMode;
  bg: string;
  bgSecondary: string;
  panel: string;
  panelStrong: string;
  panelSoft: string;
  border: string;
  borderStrong: string;
  borderSoft: string;
  glow: string;
  glowSoft: string;
  glowSoft2: string;
  purpleGlow: string;
  text: string;
  textSoft: string;
  textMuted: string;
  textDim: string;
  cyan: string;
  cyanBright: string;
  blue: string;
  success: string;
  warning: string;
  danger: string;
  chipBg: string;
  chipBorder: string;
};

export function getSystemTheme(mode: AppThemeMode): SystemTheme {
  return mode === "light" ? lightSystemTheme : darkSystemTheme;
}

export const systemTheme = darkSystemTheme;
