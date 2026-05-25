import React from "react";
import { Text, View } from "react-native";
import AriseLogo from "./AriseLogo";
import { useSystemTheme } from "../hooks/use-system-theme";

type Props = {
  subtitle: string;
  right?: React.ReactNode;
};

export default function ScreenHeader({ subtitle, right }: Props) {
  const theme = useSystemTheme();
  return (
    <View style={{
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 18,
    }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <AriseLogo size={38} />
        <View>
          <Text style={{
            fontSize: 24,
            fontWeight: "900",
            letterSpacing: 1.5,
            color: theme.text,
            lineHeight: 28,
          }}>
            ARISE
          </Text>
          <Text style={{
            fontSize: 10,
            fontWeight: "800",
            letterSpacing: 1.8,
            color: theme.textMuted,
            textTransform: "uppercase",
            marginTop: 1,
          }}>
            {subtitle}
          </Text>
        </View>
      </View>
      {right}
    </View>
  );
}
