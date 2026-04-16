import React from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  label: string;
  value: number;
};

export default function StatCard({ label, value }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "48%",
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  label: {
    color: "#94a3b8",
    fontSize: 14,
  },
  value: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "700",
    marginTop: 8,
  },
});