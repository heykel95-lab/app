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
  const { xp, profile, avatar, stats, playerClass, onboardingComplete } = useGameStore();
  const level = getLevel(xp);
  const styles = createStyles(theme);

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
});
