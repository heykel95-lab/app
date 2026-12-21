import React from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { useSystemTheme } from "../hooks/use-system-theme";
import { fonts } from "../constants/typography";

type Props = {
  title?: string;
  children: React.ReactNode;
  style?: ViewStyle;
};

export default function SystemPanel({ title, children, style }: Props) {
  const theme = useSystemTheme();
  const styles = createStyles(theme);
  return (
    <View style={[styles.panel, style]}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {children}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useSystemTheme>) =>
  StyleSheet.create({
    panel: {
      backgroundColor: theme.panel,
      borderRadius: 24,
      padding: 20,
      borderWidth: 1,
      borderColor: theme.border,
      boxShadow: theme.shadow,
    },
    title: {
      color: theme.text,
      fontSize: 18,
      fontFamily: fonts.bold,
      letterSpacing: -0.2,
      marginBottom: 12,
    },
  });
