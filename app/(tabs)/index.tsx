import React from "react";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { Redirect, router } from "expo-router";
import StatusWindow from "../../components/StatusWindow";
import GoalTracker from "../../components/GoalTracker";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { useGameStore, getLevel, getXpIntoLevel, getXpForNextLevel, getLevelTitle } from "../../stores/game-store";

export default function Home() {
  const theme = useSystemTheme();
  const { xp, profile, avatar, stats, playerClass, onboardingComplete, streak, dailyChallenges, dailyRewardClaimed, penaltyActive, questHistory } = useGameStore();
  const level = getLevel(xp);
  const xpIntoLevel = getXpIntoLevel(xp);
  const xpForNext = getXpForNextLevel(xp);
  const levelTitle = getLevelTitle(level);
  const styles = createStyles(theme);


  const completedToday = dailyRewardClaimed;
  const questsDoneCount = dailyChallenges.filter((c) => c.done).length;
  const multiplier = streak.currentStreak >= 14 ? 2.0 : streak.currentStreak >= 7 ? 1.75 : streak.currentStreak >= 3 ? 1.5 : streak.currentStreak >= 1 ? 1.25 : 1.0;

  if (!onboardingComplete) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.heroRow}>
          <Text style={styles.logo}>ARISE</Text>
          <View style={styles.systemChip}><Text style={styles.systemChipText}>HUNTER HUD</Text></View>
        </View>

        {streak.currentStreak > 0 && (
          <View style={styles.streakBanner}>
            <Text style={styles.streakFire}>🔥</Text>
            <View style={styles.streakInfo}>
              <Text style={styles.streakNum}>{streak.currentStreak} Day Streak</Text>
              <Text style={styles.streakSub}>{streak.currentStreak >= 7 ? "Elite momentum!" : streak.currentStreak >= 3 ? "Building fast!" : "Keep going!"}</Text>
            </View>
            <View style={styles.multiplierBadge}>
              <Text style={styles.multiplierLabel}>XP</Text>
              <Text style={styles.multiplierValue}>×{multiplier.toFixed(2)}</Text>
            </View>
          </View>
        )}

        <View style={styles.todayCard}>
          <View style={styles.todayRow}>
            <View>
              <Text style={styles.todayLabel}>TODAY'S CHALLENGES</Text>
              <Text style={styles.todayProgress}>{questsDoneCount} / {dailyChallenges.length} complete</Text>
            </View>
            <View style={[styles.todayStatusDot, penaltyActive ? styles.dotPenalty : completedToday ? styles.dotDone : styles.dotPending]} />
          </View>
          <View style={styles.miniProgressTrack}>
            <View style={[styles.miniProgressFill, {
              width: `${(questsDoneCount / Math.max(dailyChallenges.length, 1)) * 100}%`,
              backgroundColor: penaltyActive ? theme.danger : completedToday ? theme.success : theme.cyan,
            }]} />
          </View>
          {penaltyActive && <Text style={styles.penaltyNote}>⚠ Penalty mode — complete recovery tasks in Quests</Text>}
          {completedToday && !penaltyActive && <Text style={styles.completedNote}>✓ Daily quests completed! XP claimed.</Text>}
        </View>

        <StatusWindow level={level} name={profile.name} playerClass={playerClass} xp={xp} avatar={avatar} stats={stats} />

        <View style={styles.xpCard}>
          <View style={styles.xpRow}>
            <Text style={styles.xpLabel}>{levelTitle} · LV {level}</Text>
            <Text style={styles.xpValue}>{xpIntoLevel} / {xpForNext}</Text>
          </View>
          <View style={styles.xpTrack}><View style={[styles.xpFill, { width: `${Math.round((xpIntoLevel / xpForNext) * 100)}%` }]} /></View>
          <Text style={styles.xpTotal}>Total XP: {xp} · Next: {xpForNext - xpIntoLevel} XP · Best streak: {streak.longestStreak}d</Text>
        </View>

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

        {questHistory.length > 0 && (
          <View style={styles.historyCard}>
            <Text style={styles.historyTitle}>RECENT ACTIVITY</Text>
            <View style={styles.historyDots}>
              {questHistory.slice(-14).map((h, i) => (
                <View key={i} style={[styles.historyDot, h.completed ? styles.historyDotDone : styles.historyDotMissed]} />
              ))}
            </View>
            <Text style={styles.historySub}>{questHistory.filter((h) => h.completed).length} / {questHistory.length} days completed</Text>
          </View>
        )}

        <View style={styles.statsQuickCard}>
          <Text style={styles.statsTitle}>STAT OVERVIEW</Text>
          <View style={styles.statsGrid}>
            {[
              { label: "STR", value: stats.strength, color: "#f87171" },
              { label: "INT", value: stats.intelligence, color: "#60a5fa" },
              { label: "FOC", value: stats.focus, color: theme.cyan },
              { label: "HAP", value: stats.happiness, color: "#4ade80" },
            ].map(({ label, value, color }) => (
              <View key={label} style={styles.statItem}>
                <Text style={[styles.statNum, { color }]}>{value}</Text>
                <Text style={styles.statLbl}>{label}</Text>
                <View style={styles.statBarTrack}><View style={[styles.statBarFill, { width: `${Math.min(100, value)}%`, backgroundColor: color }]} /></View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { flex: 1 },
  container: { padding: 20, paddingBottom: 140 },
  heroRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  logo: { color: theme.text, fontSize: 40, fontWeight: "900" },
  systemChip: { backgroundColor: theme.chipBg, borderWidth: 1, borderColor: theme.chipBorder, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  systemChipText: { color: theme.cyanBright, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  streakBanner: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(251,146,60,0.08)", borderWidth: 1, borderColor: "rgba(251,146,60,0.25)", borderRadius: 14, padding: 14, marginBottom: 14 },
  streakFire: { fontSize: 24 },
  streakInfo: { flex: 1 },
  streakNum: { color: "#fb923c", fontWeight: "900", fontSize: 16 },
  streakSub: { color: theme.textMuted, fontSize: 12, marginTop: 2 },
  multiplierBadge: { alignItems: "center", backgroundColor: "rgba(251,146,60,0.15)", borderRadius: 10, padding: 8, borderWidth: 1, borderColor: "rgba(251,146,60,0.3)" },
  multiplierLabel: { color: "#fb923c", fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  multiplierValue: { color: "#fb923c", fontSize: 16, fontWeight: "900" },
  todayCard: { backgroundColor: theme.panelStrong, borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: theme.border },
  todayRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  todayLabel: { fontFamily: "monospace", fontSize: 10, letterSpacing: 2, color: theme.cyan, textTransform: "uppercase", marginBottom: 4 },
  todayProgress: { color: theme.text, fontSize: 18, fontWeight: "800" },
  todayStatusDot: { width: 12, height: 12, borderRadius: 6 },
  dotPending: { backgroundColor: theme.textDim },
  dotDone: { backgroundColor: theme.success },
  dotPenalty: { backgroundColor: theme.danger },
  miniProgressTrack: { height: 6, backgroundColor: theme.border, borderRadius: 999, overflow: "hidden" },
  miniProgressFill: { height: "100%", borderRadius: 999 },
  penaltyNote: { color: theme.danger, fontSize: 12, marginTop: 8, fontWeight: "700" },
  completedNote: { color: theme.success, fontSize: 12, marginTop: 8, fontWeight: "700" },
  xpCard: { backgroundColor: theme.panelStrong, borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: theme.border },
  xpRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  xpLabel: { fontFamily: "monospace", fontSize: 10, letterSpacing: 2, color: theme.cyan, textTransform: "uppercase" },
  xpValue: { color: theme.text, fontWeight: "800", fontSize: 15 },
  xpTrack: { height: 8, backgroundColor: theme.border, borderRadius: 999, overflow: "hidden", marginBottom: 6 },
  xpFill: { height: "100%", backgroundColor: theme.blue, borderRadius: 999 },
  xpTotal: { color: theme.textDim, fontSize: 12 },
  classUnlockCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(255,215,0,0.07)", borderWidth: 1, borderColor: "rgba(255,215,0,0.25)", borderRadius: 14, padding: 16, marginBottom: 14 },
  classUnlockIcon: { fontSize: 24 },
  classUnlockText: { flex: 1 },
  classUnlockTitle: { color: "#ffd700", fontWeight: "900", fontSize: 15 },
  classUnlockSub: { color: theme.textMuted, fontSize: 12, marginTop: 2 },
  classUnlockArrow: { color: "#ffd700", fontSize: 18, fontWeight: "700" },
  historyCard: { backgroundColor: theme.panelStrong, borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: theme.border },
  historyTitle: { fontFamily: "monospace", fontSize: 10, letterSpacing: 2, color: theme.cyan, textTransform: "uppercase", marginBottom: 12 },
  historyDots: { flexDirection: "row", gap: 6, flexWrap: "wrap", marginBottom: 8 },
  historyDot: { width: 14, height: 14, borderRadius: 3 },
  historyDotDone: { backgroundColor: theme.success },
  historyDotMissed: { backgroundColor: theme.textDim },
  historySub: { color: theme.textMuted, fontSize: 12 },
  statsQuickCard: { backgroundColor: theme.panelStrong, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: theme.border },
  statsTitle: { fontFamily: "monospace", fontSize: 10, letterSpacing: 2, color: theme.cyan, textTransform: "uppercase", marginBottom: 14 },
  statsGrid: { flexDirection: "row", gap: 10 },
  statItem: { flex: 1, alignItems: "center" },
  statNum: { fontSize: 22, fontWeight: "900" },
  statLbl: { color: theme.textMuted, fontSize: 10, letterSpacing: 1, marginBottom: 6 },
  statBarTrack: { width: "100%", height: 4, backgroundColor: theme.border, borderRadius: 999, overflow: "hidden" },
  statBarFill: { height: "100%", borderRadius: 999 },
  sectionSpacer: { height: 20 },
});
