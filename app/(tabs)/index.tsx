import React from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { Redirect, router } from "expo-router";
import StatusWindow from "../../components/StatusWindow";
import GoalTracker from "../../components/GoalTracker";
import ScreenHeader from "../../components/ScreenHeader";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { useGameStore, getLevel } from "../../stores/game-store";

export default function Home() {
  const theme = useSystemTheme();
  const { xp, profile, avatar, stats, playerClass, onboardingComplete, dailyChallenges, dailyRewardClaimed, penaltyActive } = useGameStore();
  const level = getLevel(xp);
  const styles = createStyles(theme);
  const completedCount = dailyChallenges.filter((challenge) => challenge.done).length;

  if (!onboardingComplete) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <ScreenHeader subtitle="Hunter HUD" right={
          <View style={styles.systemChip}><View style={styles.onlineDot}/><Text style={styles.systemChipText}>ONLINE</Text></View>
        }/>

        <StatusWindow level={level} name={profile.name} playerClass={playerClass} xp={xp} avatar={avatar} stats={stats} />
        <View style={styles.sectionSpacer} />
        <ChallengesWindow
          completed={completedCount}
          total={dailyChallenges.length}
          challenges={dailyChallenges}
          claimed={dailyRewardClaimed}
          penaltyActive={penaltyActive}
        />
        <View style={styles.sectionSpacer} />
        <GoalTracker />
        <View style={styles.sectionSpacer} />

        {xp >= 120 && playerClass === "Unawakened" && (
          <Pressable style={styles.classUnlockCard} onPress={() => router.push("/(tabs)/profile")}>
            <Text style={styles.classUnlockIcon}>⭐</Text>
            <View style={styles.classUnlockText}>
              <Text style={styles.classUnlockTitle}>Class Unlock Available!</Text>
              <Text style={styles.classUnlockSub}>Visit Profile to choose your Hunter Class</Text>
            </View>
            <Text style={styles.classUnlockArrow}>→</Text>
          </Pressable>
        )}

      </ScrollView>
    </View>
  );
}

function ChallengesWindow({ completed, total, challenges, claimed, penaltyActive }: {
  completed: number;
  total: number;
  challenges: { id: number; title: string; done: boolean }[];
  claimed: boolean;
  penaltyActive: boolean;
}) {
  const theme = useSystemTheme();
  const styles = createStyles(theme);
  const isLight = (theme.mode as string) === "light";
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const rail = isLight ? "#7c3aed" : "#a855f7";
  const coreBg = isLight ? "rgba(255,255,255,0.98)" : "rgba(4,4,15,0.98)";
  const outerBg = isLight ? "#f5f0ff" : "#08081a";
  const panelBg = isLight ? "rgba(245,240,255,0.95)" : "rgba(8,5,20,0.95)";
  const statusColor = penaltyActive ? theme.danger : claimed ? theme.success : theme.cyan;

  return (
    <Pressable onPress={() => router.push("/quests")} style={[styles.challengeShell, { backgroundColor: outerBg, borderColor: theme.borderSoft }]}>
      <View style={[styles.challengeRailTop, { backgroundColor: rail }]} />
      <View style={[styles.challengeRailBottom, { backgroundColor: rail }]} />
      <View style={[styles.challengeCore, { backgroundColor: coreBg, borderColor: isLight ? theme.glow : "#c4b5fd" }]}>
        <View style={[styles.challengeFrame, { borderColor: isLight ? theme.glow : "#c4b5fd" }]} />
        <View style={styles.challengeHeader}>
          <View style={[styles.challengeOrb, { backgroundColor: `${statusColor}22`, borderColor: statusColor }]}>
            <Text style={[styles.challengeOrbText, { color: statusColor }]}>{completed}</Text>
          </View>
          <View style={styles.challengeTitleBlock}>
            <Text style={styles.challengeLabel}>TODAY&apos;S CHALLENGES</Text>
            <Text style={styles.challengeTitle}>{completed} / {total} complete</Text>
          </View>
          <Text style={[styles.challengeOpen, { color: statusColor }]}>OPEN</Text>
        </View>

        <View style={[styles.challengeTrack, { backgroundColor: theme.borderSoft }]}>
          <View style={[styles.challengeFill, { width: `${pct}%` as any, backgroundColor: statusColor }]} />
        </View>

        <View style={[styles.challengeList, { backgroundColor: panelBg, borderColor: theme.borderSoft }]}>
          {challenges.slice(0, 4).map((challenge) => (
            <View key={challenge.id} style={styles.challengeRow}>
              <View style={[styles.challengeCheck, {
                backgroundColor: challenge.done ? statusColor : "transparent",
                borderColor: challenge.done ? statusColor : theme.borderStrong,
              }]}>
                {challenge.done && <Text style={styles.challengeCheckText}>✓</Text>}
              </View>
              <Text numberOfLines={1} style={[styles.challengeRowText, {
                color: challenge.done ? theme.textDim : theme.text,
                textDecorationLine: challenge.done ? "line-through" : "none",
              }]}>
                {challenge.title || "Empty quest slot"}
              </Text>
            </View>
          ))}
          {total === 0 && <Text style={styles.challengeEmpty}>Generate quests to start today&apos;s loop.</Text>}
        </View>
      </View>
    </Pressable>
  );
}

const createStyles = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { flex: 1 },
  container: { padding: 18, paddingBottom: 140 },

  // ── Header
  heroRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  logo: { color: "#a855f7", fontSize: 36, fontWeight: "900", letterSpacing: 4, textShadowColor: "rgba(168,85,247,0.6)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 12 },
  systemChip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.chipBg, borderWidth: 1, borderColor: "rgba(139,92,246,0.4)", borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.success },
  systemChipText: { color: "#c4b5fd", fontSize: 9, fontWeight: "800", letterSpacing: 2 },

  // ── Class unlock
  classUnlockCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(250,204,21,0.06)", borderWidth: 1, borderColor: "rgba(250,204,21,0.30)", borderRadius: 10, padding: 14, marginBottom: 14 },
  classUnlockIcon: { fontSize: 22 },
  classUnlockText: { flex: 1 },
  classUnlockTitle: { color: "#fbbf24", fontWeight: "900", fontSize: 14 },
  classUnlockSub: { color: theme.textMuted, fontSize: 11, marginTop: 2 },
  classUnlockArrow: { color: "#fbbf24", fontSize: 16, fontWeight: "700" },

  sectionSpacer: { height: 16 },
  challengeShell: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 18, overflow: "hidden", borderWidth: 1 },
  challengeRailTop: { position: "absolute", top: 10, left: 30, right: 30, height: 8, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
  challengeRailBottom: { position: "absolute", bottom: 10, left: 30, right: 30, height: 8, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
  challengeCore: { minHeight: 246, padding: 18, overflow: "hidden", borderWidth: 2 },
  challengeFrame: { position: "absolute", top: 4, left: 4, right: 4, bottom: 4, borderWidth: 2 },
  challengeHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  challengeOrb: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  challengeOrbText: { fontSize: 16, fontWeight: "900" },
  challengeTitleBlock: { flex: 1 },
  challengeLabel: { color: theme.cyan, fontSize: 9, letterSpacing: 2, fontWeight: "900", marginBottom: 4 },
  challengeTitle: { color: theme.text, fontSize: 18, fontWeight: "900" },
  challengeOpen: { fontSize: 10, fontWeight: "900", letterSpacing: 1.5 },
  challengeTrack: { height: 7, borderRadius: 999, overflow: "hidden", marginBottom: 12 },
  challengeFill: { height: "100%", borderRadius: 999 },
  challengeList: { borderRadius: 12, borderWidth: 1, padding: 10, gap: 8 },
  challengeRow: { flexDirection: "row", alignItems: "center", gap: 9, minHeight: 25 },
  challengeCheck: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  challengeCheckText: { color: "#fff", fontSize: 11, fontWeight: "900" },
  challengeRowText: { flex: 1, fontSize: 13, fontWeight: "700" },
  challengeEmpty: { color: theme.textDim, fontSize: 13, textAlign: "center", paddingVertical: 12 },
});
