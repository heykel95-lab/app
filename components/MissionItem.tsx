import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";

type Props = {
  title: string;
  done: boolean;
  onPress: () => void;
};

export default function MissionItem({ title, done, onPress }: Props) {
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
    backgroundColor: "#0f172a",
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  cardDone: {
    borderColor: "#22c55e",
    backgroundColor: "#132a1c",
  },
  text: {
    color: "#ffffff",
    fontSize: 15,
  },
  doneText: {
    color: "#86efac",
    fontWeight: "600",
  },
});