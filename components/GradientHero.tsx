import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSystemTheme } from "../hooks/use-system-theme";

type Props = { children: React.ReactNode; style?: StyleProp<ViewStyle> };

/** Blue gradient card with soft light shapes, used for the main card of a screen. */
export default function GradientHero({ children, style }: Props) {
  const theme = useSystemTheme();
  return (
    <View style={[s.wrap, { boxShadow: theme.shadowStrong }, style]}>
      <LinearGradient colors={[theme.heroFrom, theme.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[s.orb, s.orbOne]} />
      <View pointerEvents="none" style={[s.orb, s.orbTwo]} />
      <View style={s.inner}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { borderRadius: 26, overflow: "hidden" },
  inner: { padding: 22 },
  orb: { position: "absolute", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.08)" },
  orbOne: { width: 220, height: 220, top: -90, right: -70 },
  orbTwo: { width: 140, height: 140, bottom: -70, right: 60, backgroundColor: "rgba(255,255,255,0.06)" },
});
