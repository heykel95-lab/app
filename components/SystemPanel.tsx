import React from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { useSystemTheme } from "../hooks/use-system-theme";

type Props = {
  title?: string;
  children: React.ReactNode;
  style?: ViewStyle;
};

export default function SystemPanel({ title, children, style }: Props) {
  const theme = useSystemTheme();
  const styles = createStyles(theme);

  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.outerGlow} />
      <View style={styles.panel}>
        <View style={styles.innerBorder} />
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
        <View style={styles.circuitLineTop} />
        <View style={styles.circuitLineBottom} />
        <View style={styles.sideGlowLeft} />
        <View style={styles.sideGlowRight} />

        {title ? (
          <View style={styles.topTag}>
            <Text style={styles.topTagText}>{title}</Text>
          </View>
        ) : null}

        {children}
      </View>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useSystemTheme>) =>
  StyleSheet.create({
    wrap: { position: "relative" },
    outerGlow: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: 24,
      backgroundColor: theme.glowSoft,
    },
    panel: {
      backgroundColor: theme.panel,
      borderRadius: 22,
      padding: 18,
      borderWidth: 1.4,
      borderColor: theme.borderStrong,
      overflow: "hidden",
      shadowColor: theme.glow,
      shadowOpacity: theme.mode === "dark" ? 0.22 : 0.12,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 0 },
    },
    innerBorder: {
      position: "absolute",
      top: 10,
      left: 10,
      right: 10,
      bottom: 10,
      borderWidth: 1,
      borderColor: theme.borderSoft,
      borderRadius: 14,
    },
    corner: {
      position: "absolute",
      width: 22,
      height: 22,
      borderColor: theme.cyan,
    },
    cornerTL: { top: 8, left: 8, borderTopWidth: 2, borderLeftWidth: 2 },
    cornerTR: { top: 8, right: 8, borderTopWidth: 2, borderRightWidth: 2 },
    cornerBL: { bottom: 8, left: 8, borderBottomWidth: 2, borderLeftWidth: 2 },
    cornerBR: { bottom: 8, right: 8, borderBottomWidth: 2, borderRightWidth: 2 },
    sideGlowLeft: {
      position: "absolute", left: 0, top: 26, bottom: 26, width: 2, backgroundColor: theme.borderStrong,
    },
    sideGlowRight: {
      position: "absolute", right: 0, top: 26, bottom: 26, width: 2, backgroundColor: theme.borderStrong,
    },
    circuitLineTop: {
      position: "absolute", top: 12, left: 42, width: 44, height: 2, backgroundColor: theme.cyan,
    },
    circuitLineBottom: {
      position: "absolute", bottom: 12, right: 42, width: 44, height: 2, backgroundColor: theme.cyan,
    },
    topTag: {
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderWidth: 1,
      borderColor: theme.cyan,
      borderRadius: 8,
      backgroundColor: theme.panelStrong,
      marginBottom: 14,
    },
    topTagText: {
      color: theme.cyanBright,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 1,
    },
  });
