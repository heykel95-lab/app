import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";

type Props = {
  title: string;
  done: boolean;
  onPress: () => void;
};

export default function DailyChallengeItem({ title, done, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={[styles.card, done && styles.cardDone]}>
      <Text style={[styles.text, done && styles.doneText]}>
        {done ? "✓ " : ""}
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#111827",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#1f2937",
  },
  cardDone: {
    backgroundColor: "#132a1c",
    borderColor: "#22c55e",
  },
  text: {
    color: "#e5e7eb",
    fontSize: 15,
  },
  doneText: {
    color: "#86efac",
    fontWeight: "600",
  },
});