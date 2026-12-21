import React from "react";
import { Text, View } from "react-native";
import { useSystemTheme } from "../hooks/use-system-theme";
import { fonts } from "../constants/typography";

type Props = {
  /** The page title, e.g. "Tasks". */
  subtitle: string;
  /** One short line under the title. */
  caption?: string;
  right?: React.ReactNode;
};

export default function ScreenHeader({ subtitle, caption, right }: Props) {
  const theme = useSystemTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4, marginBottom: 18, minHeight: 44, gap: 12 }}>
      <View style={{ flexShrink: 1 }}>
        <Text accessibilityRole="header" style={{ fontSize: 30, fontFamily: fonts.extrabold, color: theme.text, letterSpacing: -0.6 }}>{subtitle}</Text>
        {caption ? <Text style={{ color: theme.textMuted, fontSize: 14, marginTop: 2 }}>{caption}</Text> : null}
      </View>
      {right}
    </View>
  );
}
