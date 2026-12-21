import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSystemTheme } from "../hooks/use-system-theme";
import { fonts } from "../constants/typography";

type Props = {
  /** The page title, e.g. "Tasks". */
  subtitle: string;
  /** One short line under the title. */
  caption?: string;
  right?: React.ReactNode;
  /** Shows a round back button before the title. */
  onBack?: () => void;
};

export default function ScreenHeader({ subtitle, caption, right, onBack }: Props) {
  const theme = useSystemTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4, marginBottom: 18, minHeight: 44, gap: 12 }}>
      {onBack ? (
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8}
          style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: theme.panel, borderWidth: 1, borderColor: theme.border }}>
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </Pressable>
      ) : null}
      <View style={{ flexShrink: 1, flexGrow: 1 }}>
        <Text accessibilityRole="header" style={{ fontSize: 30, fontFamily: fonts.extrabold, color: theme.text, letterSpacing: -0.6 }}>{subtitle}</Text>
        {caption ? <Text style={{ color: theme.textMuted, fontSize: 14, marginTop: 2 }}>{caption}</Text> : null}
      </View>
      {right}
    </View>
  );
}
