/**
 * Questwell colour tokens. One blue accent on neutral surfaces, in dark and light.
 * Key names are kept from the first theme so every screen picks these up.
 */
export type AppThemeMode = "dark" | "light";

export const darkSystemTheme = {
  mode: "dark" as const,
  bg:           "#0d0f16",
  bgSecondary:  "#121520",
  panel:        "#161a26",
  panelStrong:  "#1b2030",
  panelSoft:    "#1d2231",
  border:       "rgba(255,255,255,0.08)",
  borderStrong: "rgba(255,255,255,0.16)",
  borderSoft:   "rgba(255,255,255,0.07)",
  glow:         "#60a5fa",
  action:       "#2563eb",
  glowSoft:     "rgba(96,165,250,0.12)",
  glowSoft2:    "rgba(96,165,250,0.06)",
  purpleGlow:   "rgba(96,165,250,0.16)",
  text:         "#f2f3f7",
  textSoft:     "#d3d6e0",
  textMuted:    "#9aa0b2",
  textDim:      "#6c7286",
  cyan:         "#93c5fd",
  cyanBright:   "#bfdbfe",
  blue:         "#2563eb",
  success:      "#34c38f",
  warning:      "#f2b04a",
  danger:       "#f06c7a",
  chipBg:       "rgba(96,165,250,0.14)",
  chipBorder:   "rgba(96,165,250,0.30)",
};

export const lightSystemTheme = {
  mode: "light" as const,
  bg:           "#f5f6fa",
  bgSecondary:  "#eef0f5",
  panel:        "#ffffff",
  panelStrong:  "#ffffff",
  panelSoft:    "#f7f8fb",
  border:       "#e4e6ee",
  borderStrong: "#cfd3df",
  borderSoft:   "#eceef4",
  glow:         "#2563eb",
  action:       "#2563eb",
  glowSoft:     "rgba(37,99,235,0.08)",
  glowSoft2:    "rgba(37,99,235,0.04)",
  purpleGlow:   "rgba(37,99,235,0.10)",
  text:         "#161925",
  textSoft:     "#33384a",
  textMuted:    "#646a7e",
  textDim:      "#969bad",
  cyan:         "#1d4ed8",
  cyanBright:   "#1e40af",
  blue:         "#2563eb",
  success:      "#17915f",
  warning:      "#c27a12",
  danger:       "#d63a4e",
  chipBg:       "rgba(37,99,235,0.08)",
  chipBorder:   "rgba(37,99,235,0.22)",
};

export type SystemTheme = typeof darkSystemTheme | typeof lightSystemTheme;

export function getSystemTheme(mode: AppThemeMode): SystemTheme {
  return mode === "light" ? lightSystemTheme : darkSystemTheme;
}

export const systemTheme = darkSystemTheme;
