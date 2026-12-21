import React, { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import PackAvatar from "../../components/PackAvatar";
import GoalTracker from "../../components/GoalTracker";
import ScreenHeader from "../../components/ScreenHeader";
import RewardBurst from "../../components/RewardBurst";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { useStoreReady } from "../../hooks/use-store-ready";
import { useGameStore, getLevel, getXpIntoLevel, getXpForNextLevel } from "../../stores/game-store";

export default function Home() {
  const theme = useSystemTheme();
  const ready = useStoreReady();
  const store = useGameStore();
  const [reward, setReward] = useState(0);
  const s = styles(theme);
  if (!ready) return <ActivityIndicator style={s.screen} color={theme.glow} accessibilityLabel="Loading your progress" />;
  if (!store.onboardingComplete) return <Redirect href="/onboarding" />;

  const { dailyChallenges, dailyRewardClaimed, penaltyActive, avatar, playerClass, xp, profile } = store;
  const completed = dailyChallenges.filter(c => c.done).length;
  const next = dailyChallenges.find(c => !c.done);
  const allDone = dailyChallenges.length > 0 && completed === dailyChallenges.length;
  const level = getLevel(xp);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = profile.name.trim().split(" ")[0];

  function claimReward() {
    store.checkDailyQuestState();
    const before = useGameStore.getState().xp;
    useGameStore.getState().claimDailyQuestReward();
    const gained = useGameStore.getState().xp - before;
    if (gained > 0) setReward(gained);
  }

  return <View style={s.screen}>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.greeting}>{greeting}{firstName ? `, ${firstName}` : ""}</Text>
      <ScreenHeader subtitle="Today" />
      <View style={s.hero}>
        <Text style={s.eyebrow}>{penaltyActive ? "A fresh start" : dailyRewardClaimed ? "Good work today" : allDone ? "You did it" : "Next up"}</Text>
        <Text accessibilityRole="header" style={s.heroTitle}>{penaltyActive ? "Ease back into your routine." : dailyRewardClaimed ? "Your progress is adding up." : allDone ? "Collect your well-earned XP." : next?.title || "Make room for one small win."}</Text>
        <Text style={s.body}>{penaltyActive ? "A missed day does not erase your progress. Open your recovery challenges when you are ready." : dailyRewardClaimed ? "Your reward is collected. Take a break, or plan what comes next." : allDone ? "Every challenge is complete. Your reward is ready." : "One action at a time. Mark it done when you finish."}</Text>
        <Pressable accessibilityRole="button" onPress={() => {
          if (!penaltyActive && allDone && !dailyRewardClaimed) claimReward();
          else router.push(dailyRewardClaimed ? "/(tabs)/missions" : "/(tabs)/quests");
        }} style={({ pressed }) => [s.primary, pressed && s.pressed]}>
          <Text style={s.primaryText}>{penaltyActive ? "Open recovery challenges" : dailyRewardClaimed ? "Plan my next task" : allDone ? "Collect reward" : next ? "View my challenge" : "Create a challenge"}</Text>
          <Ionicons name={allDone && !dailyRewardClaimed ? "sparkles-outline" : "arrow-forward"} size={20} color="#fff" />
        </Pressable>
      </View>

      <View style={s.card}>
        <View style={s.rowHead}><Text style={s.title}>Today’s challenges</Text><Text style={s.muted}>{completed} / {dailyChallenges.length}</Text></View>
        <View accessibilityRole="progressbar" accessibilityLabel="Today's challenges completed" accessibilityValue={{ min: 0, max: Math.max(1, dailyChallenges.length), now: completed }} style={s.track}><View style={[s.fill, { width: `${dailyChallenges.length ? completed / dailyChallenges.length * 100 : 0}%` }]} /></View>
        {dailyChallenges.map(challenge => <Pressable key={challenge.id} accessibilityRole="checkbox" accessibilityLabel={challenge.title} accessibilityState={{ checked: challenge.done, disabled: dailyRewardClaimed || penaltyActive }} disabled={dailyRewardClaimed || penaltyActive} onPress={() => { store.checkDailyQuestState(); store.toggleDailyChallenge(challenge.id); }} style={({ pressed }) => [s.challenge, pressed && s.pressed]}>
          <Ionicons name={challenge.done ? "checkmark-circle" : "ellipse-outline"} size={24} color={challenge.done ? theme.success : theme.textMuted} />
          <Text style={[s.challengeText, challenge.done && s.done]}>{challenge.title}</Text>
        </Pressable>)}
        {!dailyChallenges.length && <Text style={s.body}>Choose a challenge that fits your day.</Text>}
        <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/quests")} style={s.linkButton}><Text style={s.link}>Manage challenges</Text><Ionicons name="chevron-forward" size={16} color={theme.glow} /></Pressable>
      </View>

      <View style={[s.card, s.character]}>
        <PackAvatar avatar={avatar} size={88} playerClass={playerClass} reactOnTap />
        <View style={s.flex}>
          <Text style={s.title}>Level {level}</Text>
          <Text style={s.muted}>{getXpIntoLevel(xp)} / {getXpForNextLevel(xp)} XP to next level</Text>
          <Text style={s.muted}>{store.streak.currentStreak > 0 ? `${store.streak.currentStreak}-day streak` : "Your story starts with small steps."}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/profile")} style={s.linkButton}><Text style={s.link}>{xp >= 120 && playerClass === "Unawakened" ? "Choose your class" : "View character"}</Text><Ionicons name="chevron-forward" size={16} color={theme.glow} /></Pressable>
        </View>
      </View>
      <GoalTracker />
    </ScrollView>
    <RewardBurst visible={reward > 0} xpGained={reward} avatar={avatar} playerClass={playerClass} statReward={store.lastStatReward} onDone={() => setReward(0)} />
  </View>;
}

const styles = (t: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { padding: 20, paddingBottom: 32, width: "100%", maxWidth: 640, alignSelf: "center", gap: 16 },
  greeting: { color: t.textMuted, fontSize: 15, marginTop: 4, marginBottom: -12 },
  hero: { borderWidth: 1, borderColor: t.chipBorder, borderRadius: 22, padding: 22, backgroundColor: t.glowSoft, gap: 12 },
  eyebrow: { color: t.glow, fontSize: 14, fontWeight: "700" },
  heroTitle: { color: t.text, fontSize: 25, lineHeight: 33, fontWeight: "700" },
  body: { color: t.textMuted, fontSize: 15, lineHeight: 23 },
  primary: { marginTop: 6, backgroundColor: t.action, borderRadius: 14, padding: 16, minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "700", flexShrink: 1 },
  card: { backgroundColor: t.panel, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: t.border },
  rowHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { color: t.text, fontSize: 17, fontWeight: "700" },
  muted: { color: t.textMuted, fontSize: 13, lineHeight: 20 },
  track: { height: 6, backgroundColor: t.borderSoft, borderRadius: 3, overflow: "hidden", marginTop: 14, marginBottom: 8 },
  fill: { height: "100%", backgroundColor: t.glow },
  challenge: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  challengeText: { color: t.text, flex: 1, fontSize: 16, lineHeight: 23 },
  done: { color: t.textMuted, textDecorationLine: "line-through" },
  linkButton: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 4 },
  link: { color: t.glow, fontSize: 14, fontWeight: "600", flexShrink: 1 },
  character: { flexDirection: "row", alignItems: "center", gap: 16 }, flex: { flex: 1 }, pressed: { opacity: 0.75 },
});
