/**
 * ARISE — Solo Leveling System Theme
 * Deep void black + electric purple + cyan glows
 * Sharp, dangerous, otherworldly
 */
export type AppThemeMode = "dark" | "light";

export const darkSystemTheme = {
  mode: "dark" as const,

  // Backgrounds — deep void
  bg:           "#04040f",
  bgSecondary:  "#08081a",

  // Panels — semi-transparent dark glass
  panel:        "rgba(12, 8, 28, 0.90)",
  panelStrong:  "rgba(8, 5, 20, 0.96)",
  panelSoft:    "rgba(15, 10, 35, 0.85)",

  // Borders — purple/cyan glow edges
  border:       "rgba(139, 92, 246, 0.30)",
  borderStrong: "rgba(139, 92, 246, 0.60)",
  borderSoft:   "rgba(99, 102, 241, 0.18)",

  // Glow effects
  glow:         "#a855f7",
  glowSoft:     "rgba(168, 85, 247, 0.12)",
  glowSoft2:    "rgba(99, 102, 241, 0.08)",
  purpleGlow:   "rgba(168, 85, 247, 0.20)",

  // Text
  text:         "#f0e8ff",
  textSoft:     "#c4b5fd",
  textMuted:    "#8b7fc7",
  textDim:      "#5b5280",

  // Accent colors
  cyan:         "#67e8f9",
  cyanBright:   "#c9f7ff",
  blue:         "#6366f1",

  // Status
  success:      "#10b981",
  warning:      "#f59e0b",
  danger:       "#f43f5e",

  // Chips
  chipBg:       "rgba(139, 92, 246, 0.12)",
  chipBorder:   "rgba(139, 92, 246, 0.30)",
};

export const lightSystemTheme = {
  mode: "light" as const,
  bg:           "#f5f0ff",
  bgSecondary:  "#ede8ff",
  panel:        "rgba(255,255,255,0.92)",
  panelStrong:  "rgba(255,255,255,0.98)",
  panelSoft:    "rgba(248,245,255,0.96)",
  border:       "rgba(139,92,246,0.18)",
  borderStrong: "rgba(139,92,246,0.40)",
  borderSoft:   "rgba(99,102,241,0.12)",
  glow:         "#7c3aed",
  glowSoft:     "rgba(124,58,237,0.08)",
  glowSoft2:    "rgba(99,102,241,0.05)",
  purpleGlow:   "rgba(124,58,237,0.10)",
  text:         "#1a0533",
  textSoft:     "#2e1065",
  textMuted:    "#5b21b6",
  textDim:      "#7c3aed",
  cyan:         "#0891b2",
  cyanBright:   "#0e7490",
  blue:         "#4f46e5",
  success:      "#059669",
  warning:      "#d97706",
  danger:       "#e11d48",
  chipBg:       "rgba(124,58,237,0.08)",
  chipBorder:   "rgba(124,58,237,0.20)",
};

export type SystemTheme = typeof darkSystemTheme | typeof lightSystemTheme;

export function getSystemTheme(mode: AppThemeMode): SystemTheme {
  return mode === "light" ? lightSystemTheme : darkSystemTheme;
}

export const systemTheme = darkSystemTheme;
