import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import StatusWindow from "../../components/StatusWindow";
import GoalTracker from "../../components/GoalTracker";
import ScreenHeader from "../../components/ScreenHeader";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { useGameStore, getLevel } from "../../stores/game-store";

function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function Home() {
  const theme = useSystemTheme();
  const { xp, profile, avatar, stats, playerClass, onboardingComplete, dailyChallenges, dailyRewardClaimed, penaltyActive } = useGameStore();
  const level = getLevel(xp);
  const styles = createStyles(theme);
  const completedCount = dailyChallenges.filter((challenge) => challenge.done).length;

  if (!onboardingComplete) {
    return <Redirect href="/onboarding" />;
  }

  const firstName = profile.name?.trim().split(" ")[0];

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.greeting}>{greeting()}{firstName ? `, ${firstName}` : ""}</Text>
        <ScreenHeader subtitle="Today" />

        {xp >= 120 && playerClass === "Unawakened" && (
          <Pressable style={styles.unlockCard} onPress={() => router.push("/(tabs)/profile")}>
            <View style={styles.unlockIcon}>
              <Ionicons name="ribbon-outline" size={20} color={theme.warning} />
            </View>
            <View style={styles.unlockText}>
              <Text style={styles.unlockTitle}>You can choose a class</Text>
              <Text style={styles.unlockSub}>Open your profile to pick one.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </Pressable>
        )}

        <StatusWindow level={level} name={profile.name} playerClass={playerClass} xp={xp} avatar={avatar} stats={stats} />
        <View style={styles.sectionSpacer} />
        <ChallengesCard
          completed={completedCount}
          total={dailyChallenges.length}
          challenges={dailyChallenges}
          claimed={dailyRewardClaimed}
          penaltyActive={penaltyActive}
        />
        <View style={styles.sectionSpacer} />
        <GoalTracker />
      </ScrollView>
    </View>
  );
}

function ChallengesCard({ completed, total, challenges, claimed, penaltyActive }: {
  completed: number;
  total: number;
  challenges: { id: number; title: string; done: boolean }[];
  claimed: boolean;
  penaltyActive: boolean;
}) {
  const theme = useSystemTheme();
  const styles = createStyles(theme);
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const statusColor = penaltyActive ? theme.danger : claimed ? theme.success : theme.glow;
  const status = penaltyActive ? "Missed yesterday" : claimed ? "Reward claimed" : `${completed} of ${total} done`;

  return (
    <Pressable onPress={() => router.push("/quests")} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      <View style={styles.cardHead}>
        <View>
          <Text style={styles.cardTitle}>Today&apos;s challenges</Text>
          <Text style={[styles.cardSub, { color: statusColor }]}>{status}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: statusColor }]} />
      </View>

      <View style={styles.list}>
        {challenges.slice(0, 4).map((challenge) => (
          <View key={challenge.id} style={styles.row}>
            <Ionicons
              name={challenge.done ? "checkmark-circle" : "ellipse-outline"}
              size={20}
              color={challenge.done ? statusColor : theme.borderStrong}
            />
            <Text numberOfLines={1} style={[styles.rowText, challenge.done && styles.rowDone]}>
              {challenge.title || "Empty slot"}
            </Text>
          </View>
        ))}
        {total === 0 && <Text style={styles.empty}>Create today&apos;s challenges to get started.</Text>}
      </View>
    </Pressable>
  );
}

const createStyles = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { flex: 1 },
  container: { padding: 18, paddingBottom: 120 },
  greeting: { color: theme.textMuted, fontSize: 15, fontWeight: "500", marginTop: 4 },
  sectionSpacer: { height: 14 },

  unlockCard: {
    flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: theme.panel,
    borderWidth: 1, borderColor: theme.border, borderRadius: 16, padding: 14, marginBottom: 14,
  },
  unlockIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: theme.glowSoft },
  unlockText: { flex: 1 },
  unlockTitle: { color: theme.text, fontWeight: "700", fontSize: 15 },
  unlockSub: { color: theme.textMuted, fontSize: 13, marginTop: 2 },

  card: { backgroundColor: theme.panel, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: theme.border },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  cardTitle: { color: theme.text, fontSize: 17, fontWeight: "700" },
  cardSub: { fontSize: 13, fontWeight: "600", marginTop: 2 },
  track: { height: 6, borderRadius: 999, backgroundColor: theme.borderSoft, overflow: "hidden", marginBottom: 12 },
  fill: { height: "100%", borderRadius: 999 },
  list: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowText: { flex: 1, fontSize: 15, color: theme.text },
  rowDone: { color: theme.textDim, textDecorationLine: "line-through" },
  empty: { color: theme.textDim, fontSize: 14, textAlign: "center", paddingVertical: 8 },
});
