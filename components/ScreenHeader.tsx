import React from "react";
import { Text, View } from "react-native";
import { useSystemTheme } from "../hooks/use-system-theme";

type Props = {
  /** The page title, e.g. "Home". */
  subtitle: string;
  right?: React.ReactNode;
};

export default function ScreenHeader({ subtitle, right }: Props) {
  const theme = useSystemTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16, minHeight: 44 }}>
      <Text style={{ fontSize: 28, fontWeight: "700", color: theme.text, letterSpacing: -0.3 }}>{subtitle}</Text>
      {right}
    </View>
  );
}
