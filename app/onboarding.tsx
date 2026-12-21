import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGameStore } from "../stores/game-store";
import { useSystemTheme } from "../hooks/use-system-theme";
import { useStoreReady } from "../hooks/use-store-ready";

const focuses = [
  { name: "Discipline", icon: "time-outline", detail: "Make space for what matters." },
  { name: "Study", icon: "book-outline", detail: "Learn a little, regularly." },
  { name: "Fitness", icon: "barbell-outline", detail: "Build a movement habit." },
  { name: "Recovery", icon: "leaf-outline", detail: "Make time to recharge." },
  { name: "Confidence", icon: "chatbubble-outline", detail: "Practice expressing yourself." },
] as const;
const suggestions: Record<string, (minutes: number) => string> = {
  Discipline: minutes => `Work on one important task for ${minutes} minutes`,
  Study: minutes => `Review one topic for ${minutes} minutes`,
  Fitness: minutes => `Move at a comfortable pace for ${minutes} minutes`,
  Recovery: minutes => `Take a quiet screen-free break for ${minutes} minutes`,
  Confidence: minutes => `Practice explaining an idea out loud for ${minutes} minutes`,
};

export default function OnboardingScreen() {
  const theme = useSystemTheme();
  const insets = useSafeAreaInsets();
  const ready = useStoreReady();
  const complete = useGameStore(s => s.onboardingComplete);
  const [step, setStep] = useState<"focus" | "quest">("focus");
  const [focus, setFocus] = useState("Discipline");
  const [minutes, setMinutes] = useState(10);
  const [title, setTitle] = useState(suggestions.Discipline(10));
  const s = styles(theme);
  if (!ready) return <ActivityIndicator style={s.screen} color={theme.glow} accessibilityLabel="Loading your progress" />;
  if (complete) return <Redirect href="/(tabs)" />;

  function finish() {
    const store = useGameStore.getState();
    if (!title.trim() || store.onboardingComplete) return;
    store.setDailyQuestCount(1);
    store.setManualDailyChallenges(focus, [title.trim()]);
    store.completeOnboarding();
    router.replace("/(tabs)");
  }

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}>
        <View style={s.top}><Text style={s.brand}>Questwell</Text><Text style={s.muted}>{step === "focus" ? "1" : "2"} of 2</Text></View>
        {step === "focus" ? <>
          <Text accessibilityRole="header" style={s.title}>Start with one small win.</Text>
          <Text style={s.description}>What would you like to make time for? Pick a focus for your first challenge.</Text>
          <View style={s.options} accessibilityRole="radiogroup">
            {focuses.map(item => <Pressable key={item.name} accessibilityRole="radio" accessibilityState={{ checked: focus === item.name }} onPress={() => setFocus(item.name)} style={({ pressed }) => [s.option, focus === item.name && s.selected, pressed && s.pressed]}>
              <Ionicons name={item.icon} size={24} color={focus === item.name ? theme.glow : theme.textMuted} />
              <View style={s.flex}><Text style={s.optionTitle}>{item.name}</Text><Text style={s.muted}>{item.detail}</Text></View>
              <Ionicons name={focus === item.name ? "checkmark-circle" : "ellipse-outline"} size={22} color={focus === item.name ? theme.glow : theme.textMuted} />
            </Pressable>)}
          </View>
          <Pressable accessibilityRole="button" onPress={() => { setTitle(suggestions[focus](minutes)); setStep("quest"); }} style={s.primary}><Text style={s.primaryText}>Choose my first challenge</Text><Ionicons name="arrow-forward" size={19} color="#fff" /></Pressable>
          <Text style={s.note}>No account needed. Change your focus any time.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push("/backups")} style={s.secondary}><Text style={s.link}>Already use Questwell? Restore a backup</Text></Pressable>
        </> : <>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to focus selection" onPress={() => setStep("focus")} style={s.back}><Ionicons name="arrow-back" size={20} color={theme.textMuted} /><Text style={s.muted}>Change focus</Text></Pressable>
          <Text accessibilityRole="header" style={s.title}>Make it fit your day.</Text>
          <Text style={s.description}>Choose a little time, then make this challenge your own.</Text>
          <View style={s.times} accessibilityRole="radiogroup">{[5, 10, 20].map(value => <Pressable accessibilityRole="radio" accessibilityState={{ checked: minutes === value }} key={value} onPress={() => { setMinutes(value); setTitle(suggestions[focus](value)); }} style={[s.time, minutes === value && s.selected]}><Text style={s.optionTitle}>{value} min</Text></Pressable>)}</View>
          <Text style={s.label}>Your first challenge</Text>
          <TextInput accessibilityLabel="Your first challenge" value={title} onChangeText={setTitle} maxLength={200} multiline style={s.input} placeholder="Something small you can do today" placeholderTextColor={theme.textMuted} />
          <Text style={s.muted}>Finish it, mark it done, and collect your first XP. You can add more challenges later.</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !title.trim() }} disabled={!title.trim()} onPress={finish} style={[s.primary, !title.trim() && s.disabled]}><Text style={s.primaryText}>Start my day</Text><Ionicons name="arrow-forward" size={19} color="#fff" /></Pressable>
          <Text style={s.note}>Explore at your own pace. An optional tour is in Profile settings.</Text>
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = (t: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.bg },
  content: { flexGrow: 1, paddingHorizontal: 24, width: "100%", maxWidth: 560, alignSelf: "center" },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  brand: { color: t.text, fontSize: 18, fontWeight: "800", letterSpacing: 2 },
  title: { color: t.text, fontSize: 32, fontWeight: "700", lineHeight: 39, marginBottom: 12 },
  description: { color: t.textMuted, fontSize: 16, lineHeight: 24, marginBottom: 24 },
  muted: { color: t.textMuted, fontSize: 14, lineHeight: 21 },
  options: { gap: 10, marginBottom: 16 }, option: { flexDirection: "row", gap: 14, alignItems: "center", borderWidth: 1, borderColor: t.border, backgroundColor: t.panel, borderRadius: 16, padding: 16 },
  selected: { borderColor: t.glow, backgroundColor: t.chipBg }, flex: { flex: 1 },
  optionTitle: { fontSize: 16, color: t.text, fontWeight: "600", marginBottom: 3 },
  primary: { backgroundColor: t.action, borderRadius: 14, padding: 17, minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 20 },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "700", flexShrink: 1 },
  note: { color: t.textMuted, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 16 },
  secondary: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 8 }, link: { color: t.glow, fontSize: 14, textAlign: "center" },
  back: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, marginBottom: 16 },
  times: { flexDirection: "row", gap: 10, marginBottom: 24 }, time: { flex: 1, alignItems: "center", paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: t.border, backgroundColor: t.panel },
  label: { color: t.text, fontSize: 15, fontWeight: "600", marginBottom: 10 },
  input: { color: t.text, backgroundColor: t.panel, borderWidth: 1, borderColor: t.borderStrong, borderRadius: 16, padding: 16, minHeight: 110, textAlignVertical: "top", fontSize: 18, lineHeight: 27, marginBottom: 14 },
  disabled: { opacity: 0.5 }, pressed: { opacity: 0.8 },
});
