import React, { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import PackAvatar from "../../components/PackAvatar";
import GoalTracker from "../../components/GoalTracker";
import RewardBurst from "../../components/RewardBurst";
import GradientHero from "../../components/GradientHero";
import ProgressRing from "../../components/ProgressRing";
import { fonts } from "../../constants/typography";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { useStoreReady } from "../../hooks/use-store-ready";
import { useGameStore, getLevel, getXpIntoLevel, getXpForNextLevel } from "../../stores/game-store";
import { summarizeWeek } from "../../lib/week";

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function Home() {
  const theme = useSystemTheme();
  const ready = useStoreReady();
  const store = useGameStore();
  const [reward, setReward] = useState(0);
  const s = styles(theme);
  if (!ready) return <ActivityIndicator style={s.screen} color={theme.glow} accessibilityLabel="Loading your progress" />;
  if (!store.onboardingComplete) return <Redirect href="/onboarding" />;

  const { dailyChallenges, dailyRewardClaimed, penaltyActive, avatar, playerClass, xp, profile, missions, streak } = store;
  const completed = dailyChallenges.filter(c => c.done).length;
  const next = dailyChallenges.find(c => !c.done);
  const allDone = dailyChallenges.length > 0 && completed === dailyChallenges.length;
  const level = getLevel(xp);
  const into = getXpIntoLevel(xp);
  const need = getXpForNextLevel(xp);
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = profile.name.trim().split(" ")[0];
  const dateLine = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const todayTasks = missions.filter(m => m.dueAt && sameDay(new Date(m.dueAt), now));
  const openTasks = todayTasks.filter(m => !m.done);
  const week = summarizeWeek({ questHistory: store.questHistory, missions, goals: store.goals });
  const reviewDay = now.getDay() === 0 || now.getDay() === 1;
  const todayKey = now.toDateString();

  function claimReward() {
    store.checkDailyQuestState();
    const before = useGameStore.getState().xp;
    useGameStore.getState().claimDailyQuestReward();
    const gained = useGameStore.getState().xp - before;
    if (gained > 0) setReward(gained);
  }

  const heroEyebrow = penaltyActive ? "A fresh start" : dailyRewardClaimed ? "Day complete" : allDone ? "All done" : "Today's focus";
  const heroTitle = penaltyActive ? "Ease back into your routine." : dailyRewardClaimed ? "Your progress is adding up." : allDone ? "Collect your well-earned XP." : next?.title || "Make room for one small win.";
  const heroCta = penaltyActive ? "Open recovery challenges" : dailyRewardClaimed ? "Plan my next task" : allDone ? "Collect reward" : next ? "Open challenges" : "Create a challenge";

  const stats: { icon: keyof typeof Ionicons.glyphMap; tint: string; value: string; label: string }[] = [
    { icon: "flame", tint: "#f97316", value: String(streak.currentStreak), label: "Day streak" },
    { icon: "ribbon", tint: theme.glow, value: String(level), label: "Level" },
    { icon: "flash", tint: "#eab308", value: String(xp), label: "Total XP" },
  ];

  return <View style={s.screen}>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.topRow}>
        <View style={s.flex}>
          <Text style={s.date}>{dateLine}</Text>
          <Text accessibilityRole="header" style={s.greeting}>{greeting}{firstName ? `, ${firstName}` : ""}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open your profile" onPress={() => router.push("/(tabs)/profile")} style={s.avatarBtn}>
          <PackAvatar avatar={avatar} size={46} playerClass={playerClass} />
        </Pressable>
      </View>

      <GradientHero>
        <View style={s.heroRow}>
          <View style={s.flex}>
            <View style={s.heroPill}><Text style={s.heroPillText}>{heroEyebrow}</Text></View>
            <Text style={s.heroTitle} numberOfLines={3}>{heroTitle}</Text>
          </View>
          <ProgressRing value={completed} max={dailyChallenges.length} caption="done" />
        </View>
        <Pressable accessibilityRole="button" onPress={() => {
          if (!penaltyActive && allDone && !dailyRewardClaimed) claimReward();
          else router.push(dailyRewardClaimed ? "/(tabs)/missions" : "/(tabs)/quests");
        }} style={({ pressed }) => [s.heroBtn, pressed && s.pressed]}>
          <Text style={s.heroBtnText}>{heroCta}</Text>
          <Ionicons name={allDone && !dailyRewardClaimed ? "sparkles" : "arrow-forward"} size={18} color={theme.heroTo} />
        </Pressable>
      </GradientHero>

      <View style={s.stats}>
        {stats.map(st => <View key={st.label} style={s.stat}>
          <View style={[s.statIcon, { backgroundColor: st.tint + "1f" }]}><Ionicons name={st.icon} size={18} color={st.tint} /></View>
          <Text style={s.statValue}>{st.value}</Text>
          <Text style={s.statLabel}>{st.label}</Text>
        </View>)}
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel="Open your weekly review" onPress={() => router.push("/weekly-review")} style={({ pressed }) => [s.card, pressed && s.pressed]}>
        <View style={s.rowHead}>
          <View style={s.flex}>
            <Text style={s.title}>{reviewDay ? "Your weekly review is ready" : "Your week"}</Text>
            <Text style={s.muted}>{week.daysWon} {week.daysWon === 1 ? "day" : "days"} won · {week.tasksDone} {week.tasksDone === 1 ? "task" : "tasks"} done</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.textDim} />
        </View>
        <View style={s.weekRow}>
          {week.days.map(day => <View key={day.key} style={s.weekCol}>
            <View style={[s.weekDot, day.won && s.weekDotWon, day.date.toDateString() === todayKey && !day.won && s.weekDotToday]}>
              {day.won ? <Ionicons name="checkmark" size={13} color="#fff" /> : day.tasks ? <Text style={s.weekCount}>{day.tasks}</Text> : null}
            </View>
            <Text style={[s.weekLabel, day.date.toDateString() === todayKey && { color: theme.glow }]}>{day.label}</Text>
          </View>)}
        </View>
      </Pressable>

      <View style={s.card}>
        <View style={s.rowHead}>
          <Text style={s.title}>Today’s challenges</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/quests")} hitSlop={8} style={s.editBtn}><Ionicons name="create-outline" size={15} color={theme.glow} /><Text style={s.link}>Edit</Text></Pressable>
        </View>
        <View style={s.list}>
          {dailyChallenges.map(challenge => <Pressable key={challenge.id} accessibilityRole="checkbox" accessibilityLabel={challenge.title} accessibilityState={{ checked: challenge.done, disabled: dailyRewardClaimed || penaltyActive }} disabled={dailyRewardClaimed || penaltyActive} onPress={() => { store.checkDailyQuestState(); store.toggleDailyChallenge(challenge.id); }} style={({ pressed }) => [s.challenge, challenge.done && s.challengeDone, pressed && s.pressed]}>
            <View style={[s.check, challenge.done && s.checkOn]}>{challenge.done && <Ionicons name="checkmark" size={15} color="#fff" />}</View>
            <Text style={[s.challengeText, challenge.done && s.done]}>{challenge.title}</Text>
          </Pressable>)}
        </View>
        {!dailyChallenges.length && <Text style={s.body}>Choose a challenge that fits your day.</Text>}
      </View>

      <View style={s.card}>
        <View style={s.rowHead}>
          <Text style={s.title}>Today’s tasks</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/missions")} hitSlop={8}><Text style={s.link}>Open</Text></Pressable>
        </View>
        {openTasks.length ? <View style={s.list}>
          {openTasks.slice(0, 3).map(task => <View key={task.id} style={s.taskRow}>
            <View style={[s.taskDot, { backgroundColor: task.color || theme.glow }]} />
            <Text style={s.taskText} numberOfLines={1}>{task.title}</Text>
            {task.dueAt ? <Text style={s.taskTime}>{new Date(task.dueAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</Text> : null}
          </View>)}
          {openTasks.length > 3 && <Text style={s.muted}>+{openTasks.length - 3} more</Text>}
        </View> : <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/missions")} style={({ pressed }) => [s.empty, pressed && s.pressed]}>
          <View style={s.emptyIcon}><Ionicons name="add" size={20} color={theme.glow} /></View>
          <View style={s.flex}>
            <Text style={s.emptyTitle}>{todayTasks.length ? "Everything for today is done" : "Nothing planned yet"}</Text>
            <Text style={s.muted}>{todayTasks.length ? "Add another task or enjoy the free time." : "Add a task for today in Tasks."}</Text>
          </View>
        </Pressable>}
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/profile")} style={({ pressed }) => [s.card, s.character, pressed && s.pressed]}>
        <PackAvatar avatar={avatar} size={72} playerClass={playerClass} />
        <View style={s.flex}>
          <View style={s.rowHead}>
            <Text style={s.title}>Level {level}</Text>
            <Text style={s.muted}>{into} / {need} XP</Text>
          </View>
          <View style={s.track}><View style={[s.fill, { width: `${need ? Math.min(100, into / need * 100) : 0}%` }]} /></View>
          <Text style={s.muted}>{xp >= 120 && playerClass === "Unawakened" ? "You can choose your class now" : streak.currentStreak > 0 ? `${streak.currentStreak}-day streak, keep it going` : "Every finished day moves you forward"}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.textDim} />
      </Pressable>

      <GoalTracker />
    </ScrollView>
    <RewardBurst visible={reward > 0} xpGained={reward} avatar={avatar} playerClass={playerClass} statReward={store.lastStatReward} onDone={() => setReward(0)} />
  </View>;
}

const styles = (t: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { padding: 20, paddingBottom: 40, width: "100%", maxWidth: 640, alignSelf: "center", gap: 16 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4, marginBottom: 2 },
  date: { color: t.textMuted, fontSize: 14, fontFamily: fonts.medium },
  greeting: { color: t.text, fontSize: 27, lineHeight: 34, fontFamily: fonts.extrabold, letterSpacing: -0.6 },
  avatarBtn: { width: 52, height: 52, borderRadius: 26, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: t.panel, borderWidth: 2, borderColor: t.chipBorder },
  heroRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  heroPill: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10 },
  heroPillText: { color: "#fff", fontSize: 12, fontFamily: fonts.bold, letterSpacing: 0.2 },
  heroTitle: { color: "#fff", fontSize: 22, lineHeight: 29, fontFamily: fonts.bold, letterSpacing: -0.3 },
  heroBtn: { marginTop: 20, backgroundColor: "#fff", borderRadius: 16, minHeight: 50, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  heroBtnText: { color: t.heroTo, fontSize: 15, fontFamily: fonts.bold },
  stats: { flexDirection: "row", gap: 12 },
  stat: { flex: 1, backgroundColor: t.panel, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: t.border, boxShadow: t.shadow, gap: 2 },
  statIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statValue: { color: t.text, fontSize: 22, fontFamily: fonts.extrabold, letterSpacing: -0.4 },
  statLabel: { color: t.textMuted, fontSize: 12, fontFamily: fonts.medium },
  card: { backgroundColor: t.panel, borderRadius: 24, padding: 20, borderWidth: 1, borderColor: t.border, boxShadow: t.shadow },
  rowHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { color: t.text, fontSize: 18, fontFamily: fonts.bold, letterSpacing: -0.2 },
  muted: { color: t.textMuted, fontSize: 13, lineHeight: 20 },
  body: { color: t.textMuted, fontSize: 15, lineHeight: 23, marginTop: 10 },
  link: { color: t.glow, fontSize: 14, fontFamily: fonts.semibold },
  editBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: t.chipBg },
  list: { marginTop: 14, gap: 8 },
  challenge: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, backgroundColor: t.panelSoft, borderWidth: 1, borderColor: t.borderSoft },
  challengeDone: { backgroundColor: t.glowSoft2 },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: t.borderStrong, alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: t.success, borderColor: t.success },
  challengeText: { color: t.text, flex: 1, fontSize: 15, lineHeight: 21 },
  done: { color: t.textMuted, textDecorationLine: "line-through" },
  taskRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 36 },
  taskDot: { width: 8, height: 8, borderRadius: 4 },
  taskText: { flex: 1, color: t.text, fontSize: 15 },
  taskTime: { color: t.textMuted, fontSize: 13, fontFamily: fonts.medium },
  empty: { marginTop: 14, flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: t.chipBorder, backgroundColor: t.glowSoft2 },
  emptyIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: t.chipBg },
  emptyTitle: { color: t.text, fontSize: 15, fontFamily: fonts.semibold },
  track: { height: 8, backgroundColor: t.borderSoft, borderRadius: 4, overflow: "hidden", marginVertical: 8 },
  fill: { height: "100%", borderRadius: 4, backgroundColor: t.glow },
  weekRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  weekCol: { alignItems: "center", gap: 6, flex: 1 },
  weekDot: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: t.borderSoft, backgroundColor: t.panelSoft, alignItems: "center", justifyContent: "center" },
  weekDotWon: { backgroundColor: t.action, borderColor: t.action },
  weekDotToday: { borderColor: t.glow },
  weekCount: { color: t.textSoft, fontSize: 11, fontFamily: fonts.bold },
  weekLabel: { color: t.textMuted, fontSize: 12, fontFamily: fonts.semibold },
  character: { flexDirection: "row", alignItems: "center", gap: 16 }, flex: { flex: 1 }, pressed: { opacity: 0.8 },
});
