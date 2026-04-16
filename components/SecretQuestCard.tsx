import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  unlocked: boolean;
  ready: boolean;
  rewardClaimed: boolean;
  onClaim: () => void;
};

export default function SecretQuestCard({
  unlocked,
  ready,
  rewardClaimed,
  onClaim,
}: Props) {
  return (
    <View style={[styles.card, !unlocked && styles.lockedCard]}>
      <Text style={styles.title}>
        {unlocked ? "Secret Quest: The Awakening" : "Secret Quest Locked"}
      </Text>

      <Text style={styles.info}>
        {unlocked
          ? "Complete 3 missions and finish the full Daily Quest."
          : "Reach 60 XP to unlock this prototype secret quest."}
      </Text>

      {unlocked && (
        <>
          <View style={styles.objectiveBox}>
            <Text style={styles.objectiveText}>• Complete 3 missions</Text>
            <Text style={styles.objectiveText}>• Complete the full Daily Quest</Text>
          </View>

          <Text style={[styles.status, ready ? styles.ready : styles.notReady]}>
            {ready ? "Ready to claim" : "Not ready yet"}
          </Text>

          <Pressable
            onPress={onClaim}
            disabled={!ready || rewardClaimed}
            style={[
              styles.button,
              (!ready || rewardClaimed) && styles.buttonDisabled,
            ]}
          >
            <Text style={styles.buttonText}>
              {rewardClaimed ? "Secret Reward Claimed" : "Claim Secret Reward (100 XP)"}
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#17142a",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#6d28d9",
  },
  lockedCard: {
    backgroundColor: "#111827",
    borderColor: "#334155",
  },
  title: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  info: {
    color: "#cbd5e1",
    marginBottom: 12,
  },
  objectiveBox: {
    backgroundColor: "#0f172a",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  objectiveText: {
    color: "#e9d5ff",
    marginBottom: 8,
    fontSize: 15,
  },
  status: {
    fontWeight: "700",
    marginBottom: 12,
  },
  ready: {
    color: "#22c55e",
  },
  notReady: {
    color: "#f59e0b",
  },
  button: {
    backgroundColor: "#7c3aed",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonDisabled: {
    backgroundColor: "#334155",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
});