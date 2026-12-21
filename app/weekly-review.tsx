import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import GradientHero from "../components/GradientHero";
import { fonts } from "../constants/typography";
import { useSystemTheme } from "../hooks/use-system-theme";
import { useGameStore } from "../stores/game-store";
import { summarizeWeek, weekHeadline } from "../lib/week";

function range(start: Date, end: Date) {
  const last = new Date(end);
  last.setDate(last.getDate() - 1);
  const f = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${f(start)} – ${f(last)}`;
}

function diff(now: number, before: number) {
  if (now === before) return "same as last week";
  return now > before ? `${now - before} more than last week` : `${before - now} fewer than last week`;
}

export default function WeeklyReview() {
  const theme = useSystemTheme();
  const insets = useSafeAreaInsets();
  const s = styles(theme);
  const [offset, setOffset] = useState(0);
  const questHistory = useGameStore(st => st.questHistory);
  const missions = useGameStore(st => st.missions);
  const goals = useGameStore(st => st.goals);
  const streak = useGameStore(st => st.streak);
  const source = { questHistory, missions, goals };
  const week = summarizeWeek(source, offset);
  const previous = summarizeWeek(source, offset - 1);
  const maxTasks = Math.max(1, ...week.days.map(d => d.tasks));
  const todayKey = new Date().toDateString();

  const tiles: { icon: keyof typeof Ionicons.glyphMap; tint: string; value: number; label: string; note: string }[] = [
    { icon: "trophy", tint: theme.glow, value: week.daysWon, label: "Days won", note: diff(week.daysWon, previous.daysWon) },
    { icon: "checkmark-done", tint: theme.success, value: week.tasksDone, label: "Tasks done", note: diff(week.tasksDone, previous.tasksDone) },
    { icon: "flag", tint: "#a855f7", value: week.goalSteps, label: "Goal steps", note: diff(week.goalSteps, previous.goalSteps) },
    { icon: "flame", tint: "#f97316", value: streak.currentStreak, label: "Current streak", note: `best ${streak.longestStreak} days` },
  ];

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.topBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/")} style={s.iconBtn}>
            <Ionicons name="chevron-back" size={20} color={theme.text} />
          </Pressable>
          <View style={s.weekSwitch}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous week" onPress={() => setOffset(o => o - 1)} style={s.iconBtn}>
              <Ionicons name="chevron-back" size={18} color={theme.textSoft} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Next week" disabled={offset >= 0} onPress={() => setOffset(o => Math.min(0, o + 1))} style={[s.iconBtn, offset >= 0 && { opacity: 0.35 }]}>
              <Ionicons name="chevron-forward" size={18} color={theme.textSoft} />
            </Pressable>
          </View>
        </View>

        <Text accessibilityRole="header" style={s.title}>{offset === 0 ? "This week" : offset === -1 ? "Last week" : "Weekly review"}</Text>
        <Text style={s.caption}>{range(week.start, week.end)}</Text>

        <GradientHero style={{ marginTop: 18 }}>
          <Text style={s.heroLabel}>Your week in one line</Text>
          <Text style={s.heroText}>{weekHeadline(week, previous)}</Text>
          <View style={s.bars}>
            {week.days.map(day => (
              <View key={day.key} style={s.barCol}>
                <View style={s.barTrack}>
                  <View style={[s.barFill, { height: `${Math.max(day.tasks ? 18 : 0, (day.tasks / maxTasks) * 100)}%` }]} />
                </View>
                <View style={[s.dayDot, day.won && s.dayDotWon, day.date.toDateString() === todayKey && s.dayDotToday]}>
                  {day.won ? <Ionicons name="checkmark" size={12} color={theme.heroTo} /> : null}
                </View>
                <Text style={s.dayLabel}>{day.label}</Text>
              </View>
            ))}
          </View>
          <Text style={s.legend}>Bars show finished tasks. A filled circle is a day with every challenge done.</Text>
        </GradientHero>

        <View style={s.grid}>
          {tiles.map(t => (
            <View key={t.label} style={s.tile}>
              <View style={[s.tileIcon, { backgroundColor: t.tint + "1f" }]}><Ionicons name={t.icon} size={18} color={t.tint} /></View>
              <Text style={s.tileValue}>{t.value}</Text>
              <Text style={s.tileLabel}>{t.label}</Text>
              <Text style={s.tileNote}>{t.note}</Text>
            </View>
          ))}
        </View>

        {week.bestDay ? (
          <View style={s.card}>
            <Ionicons name="star" size={20} color="#eab308" />
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>Best day: {week.bestDay.date.toLocaleDateString("en-GB", { weekday: "long" })}</Text>
              <Text style={s.cardText}>{week.bestDay.won ? "All challenges done" : "Challenges not finished"}{week.bestDay.tasks ? ` and ${week.bestDay.tasks} task${week.bestDay.tasks === 1 ? "" : "s"} finished.` : "."}</Text>
            </View>
          </View>
        ) : null}

        <Pressable accessibilityRole="button" onPress={() => router.push("/(tabs)/missions")} style={({ pressed }) => [s.primary, pressed && { opacity: 0.85 }]}>
          <Ionicons name="calendar-outline" size={18} color="#fff" />
          <Text style={s.primaryText}>Plan the next days</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = (t: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { padding: 20, paddingBottom: 48, width: "100%", maxWidth: 640, alignSelf: "center" },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  weekSwitch: { flexDirection: "row", gap: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: t.panel, borderWidth: 1, borderColor: t.border },
  title: { color: t.text, fontSize: 30, fontFamily: fonts.extrabold, letterSpacing: -0.6 },
  caption: { color: t.textMuted, fontSize: 14, marginTop: 2 },
  heroLabel: { color: "rgba(255,255,255,0.8)", fontSize: 12, fontFamily: fonts.semibold, marginBottom: 6 },
  heroText: { color: "#fff", fontSize: 20, lineHeight: 27, fontFamily: fonts.bold, letterSpacing: -0.2 },
  bars: { flexDirection: "row", justifyContent: "space-between", marginTop: 22, gap: 6 },
  barCol: { flex: 1, alignItems: "center", gap: 8 },
  barTrack: { width: 14, height: 70, borderRadius: 7, backgroundColor: "rgba(255,255,255,0.16)", justifyContent: "flex-end", overflow: "hidden" },
  barFill: { width: "100%", borderRadius: 7, backgroundColor: "#fff" },
  dayDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: "rgba(255,255,255,0.45)", alignItems: "center", justifyContent: "center" },
  dayDotWon: { backgroundColor: "#fff", borderColor: "#fff" },
  dayDotToday: { borderColor: "#fff" },
  dayLabel: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontFamily: fonts.semibold },
  legend: { color: "rgba(255,255,255,0.7)", fontSize: 12, lineHeight: 17, marginTop: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 16 },
  tile: { flexGrow: 1, flexBasis: "45%", backgroundColor: t.panel, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: t.border, boxShadow: t.shadow },
  tileIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  tileValue: { color: t.text, fontSize: 26, fontFamily: fonts.extrabold, letterSpacing: -0.5 },
  tileLabel: { color: t.text, fontSize: 14, fontFamily: fonts.semibold },
  tileNote: { color: t.textMuted, fontSize: 12, marginTop: 4 },
  card: { flexDirection: "row", gap: 14, alignItems: "center", marginTop: 16, backgroundColor: t.panel, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: t.border, boxShadow: t.shadow },
  cardTitle: { color: t.text, fontSize: 15, fontFamily: fonts.bold },
  cardText: { color: t.textMuted, fontSize: 14, marginTop: 2 },
  primary: { marginTop: 20, backgroundColor: t.action, borderRadius: 16, minHeight: 54, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: t.shadowStrong },
  primaryText: { color: "#fff", fontSize: 16, fontFamily: fonts.bold },
});
