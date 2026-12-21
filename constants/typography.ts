/**
 * Brand typeface for headings and numbers (Plus Jakarta Sans). Body text keeps the
 * platform font, which reads best at small sizes. Each weight is its own family so
 * Android does not fake bold on top of an already bold file.
 */
export const fonts = {
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
} as const;
