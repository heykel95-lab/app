import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated, Easing, Keyboard, KeyboardAvoidingView,
  Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { router } from "expo-router";
import { useGameStore } from "../stores/game-store";
import { useSystemTheme } from "../hooks/use-system-theme";
import { useTutorial } from "../components/TutorialOverlay";
import { Ionicons } from "@expo/vector-icons";
import AriseLogo from "../components/AriseLogo";

const FOCUS_OPTIONS = ["Discipline", "Fitness", "Study", "Recovery", "Confidence"] as const;
const FOCUS_ICONS: Record<string, React.ComponentProps<typeof Ionicons>["name"]> = { Discipline:"time-outline", Fitness:"barbell-outline", Study:"book-outline", Recovery:"leaf-outline", Confidence:"sunny-outline" };
const FOCUS_DESC: Record<string, string> = {
  Discipline: "Routines, deep work and fewer distractions",
  Fitness: "Movement, training and healthy habits",
  Study: "Learning, reading and practice",
  Recovery: "Rest, sleep and time to recharge",
  Confidence: "Speaking up, social courage and self-trust",
};
const FOCUS_STATS: Record<string, string> = {
  Discipline: "Grows Focus · leads to the Ranger class",
  Fitness: "Grows Strength · leads to the Warrior class",
  Study: "Grows Intelligence · leads to the Sage class",
  Recovery: "Grows Wellbeing · leads to the Guardian class",
  Confidence: "Grows Wellbeing · leads to the Guardian class",
};

const steps = ["welcome", "profile", "focus", "ready"] as const;
type Step = typeof steps[number];

export default function OnboardingScreen() {
  const theme = useSystemTheme();
  const { updateProfile, profile, setSystemFocus, generateDailyQuestFromFocus, completeOnboarding } = useGameStore();
  const { startTutorial } = useTutorial();

  const [step, setStep] = useState<Step>("welcome");
  const [name, setName] = useState(profile.name || "");
  const [selectedFocuses, setSelectedFocuses] = useState<string[]>(["Discipline"]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;
  const styles = createStyles(theme);

  const animateIn = useCallback(() => {
    fadeAnim.setValue(0); slideAnim.setValue(28);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 420, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 420, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  useEffect(() => { animateIn(); }, [animateIn, step]);

  useEffect(() => {
    const glowLoop = Animated.loop(Animated.sequence([
      Animated.timing(glowAnim, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(glowAnim, { toValue: 0.4, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    glowLoop.start();
    return () => glowLoop.stop();
  }, [glowAnim]);

  function goNext() {
    const idx = steps.indexOf(step);
    if (idx < steps.length - 1) setStep(steps[idx + 1]);
  }

  function handleFinish() {
    if (name.trim()) updateProfile("name", name.trim());
    const focusStr = selectedFocuses.join(", ");
    setSystemFocus(focusStr);
    generateDailyQuestFromFocus(focusStr);
    completeOnboarding();
    router.replace("/(tabs)/" as any);
    // Start in-app tutorial after a short delay so the tabs load first
    setTimeout(() => startTutorial(), 600);
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>

      {/* Progress dots */}
      <View style={styles.dotsRow}>
        {steps.map((s, i) => (
          <View key={s} style={[styles.dot, step === s && styles.dotActive, steps.indexOf(step) > i && styles.dotDone]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

          {/* ── Step 1: Welcome ─────────────────────────────────── */}
          {step === "welcome" && (
            <View style={styles.stepWrap}>
              <AriseLogo size={72} />
              <Text style={styles.bigLogo}>ARISE</Text>
              <Text style={styles.logoSub}>Daily habits, built like a game</Text>
              <View style={styles.divider} />
              <Text style={styles.welcomeBody}>
                Turn the things you want to do every day into small challenges. Finish them, earn XP and watch your progress add up.
              </Text>
              <View style={styles.featureList}>
                {[
                  ["flash-outline", "Daily challenges matched to your goals"],
                  ["stats-chart-outline", "Stats that grow with what you actually do"],
                  ["flame-outline", "Streaks that boost your XP up to 2x"],
                  ["notifications-outline", "Reminders before the day runs out"],
                ].map(([icon, text]) => (
                  <View key={text} style={styles.featureRow}>
                    <Ionicons name={icon as any} size={20} color={theme.glow} style={{ width: 28 }} />
                    <Text style={styles.featureText}>{text}</Text>
                  </View>
                ))}
              </View>
              <Pressable style={styles.primaryBtn} onPress={goNext}>
                <Text style={styles.primaryBtnText}>Get started</Text>
              </Pressable>
            </View>
          )}

          {/* ── Step 2: Profile ─────────────────────────────────── */}
          {step === "profile" && (
            <View style={styles.stepWrap}>
              <Text style={styles.systemTag}>Step 1 of 3</Text>
              <Text style={styles.stepTitle}>What should we call you?</Text>
              <Text style={styles.stepSub}>Your name appears on your profile and to friends you add.</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                  placeholderTextColor={theme.textDim}
                  style={styles.input}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                  maxLength={40}
                />
              </View>
              <Pressable
                style={[styles.primaryBtn, !name.trim() && styles.btnDisabled]}
                onPress={() => { if (name.trim()) goNext(); }}
                disabled={!name.trim()}
              >
                <Text style={styles.primaryBtnText}>Continue</Text>
              </Pressable>
              <Pressable onPress={goNext} style={styles.skipBtn}>
                <Text style={styles.skipText}>Skip for now</Text>
              </Pressable>
            </View>
          )}

          {/* ── Step 3: Focus ────────────────────────────────────── */}
          {step === "focus" && (
            <View style={styles.stepWrap}>
              <Text style={styles.systemTag}>Step 2 of 3</Text>
              <Text style={styles.stepTitle}>What do you want to work on?</Text>
              <Text style={styles.stepSub}>Pick one or more areas. Your daily challenges mix them, and you can change this any time.</Text>
              <View style={styles.focusGrid}>
                {FOCUS_OPTIONS.map((opt) => {
                  const active = selectedFocuses.includes(opt);
                  return (
                    <Pressable key={opt} onPress={() => setSelectedFocuses(prev => prev.includes(opt) ? (prev.length > 1 ? prev.filter(f => f !== opt) : prev) : [...prev, opt])} style={[styles.focusCard, active && styles.focusCardActive]}>
                      <View style={styles.focusCardInner}>
                        <View style={styles.focusMark}><Ionicons name={FOCUS_ICONS[opt]} size={20} color={active ? theme.glow : theme.textMuted} /></View>
                        <View style={styles.focusTextWrap}>
                          <Text style={[styles.focusName, active && styles.focusNameActive]}>{opt}</Text>
                          <Text style={styles.focusDesc}>{FOCUS_DESC[opt]}</Text>
                          {active && <Text style={[styles.focusStat, { color: theme.glow }]}>{FOCUS_STATS[opt]}</Text>}
                        </View>
                      </View>
                      {active && <View style={styles.activeIndicator} />}
                    </Pressable>
                  );
                })}
              </View>
              <Pressable style={styles.primaryBtn} onPress={goNext}>
                <Text style={styles.primaryBtnText}>Continue</Text>
              </Pressable>
            </View>
          )}

          {/* ── Step 4: Ready ────────────────────────────────────── */}
          {step === "ready" && (
            <View style={styles.stepWrap}>
              <Text style={styles.systemTag}>Step 3 of 3</Text>
              <Text style={styles.readyName}>{name.trim() ? `You are all set, ${name.trim()}` : "You are all set"}</Text>
              <Text style={styles.readySub}>Here is how you start.</Text>

              <View style={styles.readyCard}>
                {[
                  ["Focus", selectedFocuses.join(", "), theme.text],
                  ["Starting class", "Beginner", theme.text],
                  ["XP boost", "1.0x", theme.text],
                ].map(([label, val, color]) => (
                  <View key={label as string} style={styles.readyRow}>
                    <Text style={styles.readyLabel}>{label as string}</Text>
                    <Text style={[styles.readyVal, { color: color as string }]}>{val as string}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.howToCard}>
                <Text style={styles.howToTitle}>How it works</Text>
                {[
                  "Your first 4 challenges are ready in the Challenges tab",
                  "Finish them within 24 hours",
                  "Claim your XP to level up",
                  "Keep a streak to boost XP, up to 2x",
                  "At 120 XP you can choose a class",
                ].map((tip, i) => (
                  <View key={i} style={styles.tipRow}>
                    <Text style={styles.tipBullet}>›</Text>
                    <Text style={styles.tipText}>{tip}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.tutorialNote}>A short tour shows you around next.</Text>

              <Pressable style={styles.primaryBtn} onPress={handleFinish}>
                <Text style={styles.primaryBtnText}>Start</Text>
              </Pressable>
            </View>
          )}

        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  bgGlow1: { display: "none" },
  bgGlow2: { display: "none" },
  dotsRow: { flexDirection: "row", justifyContent: "center", gap: 8, paddingTop: 64, paddingBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.borderStrong },
  dotActive: { backgroundColor: theme.glow, width: 24 },
  dotDone: { backgroundColor: theme.glow },
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 22, paddingBottom: 60 },
  stepWrap: { alignItems: "center" },
  systemTag: { fontSize: 13, fontWeight: "600", color: theme.textMuted, marginBottom: 12 },
  bigLogo: { fontSize: 40, fontWeight: "800", color: theme.text, letterSpacing: 1, marginTop: 16 },
  logoSub: { color: theme.textMuted, fontSize: 16, marginTop: 4, marginBottom: 20 },
  divider: { display: "none" },
  welcomeBody: { color: theme.textMuted, fontSize: 16, lineHeight: 26, textAlign: "center", marginBottom: 24 },
  featureList: { alignSelf: "stretch", backgroundColor: theme.panelStrong, borderRadius: 16, padding: 18, marginBottom: 24, borderWidth: 1, borderColor: theme.border, gap: 14 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureIcon: { fontSize: 18, width: 24, textAlign: "center" },
  featureText: { color: theme.textSoft, fontSize: 15, lineHeight: 21, flex: 1 },
  primaryBtn: { backgroundColor: theme.glow, borderRadius: 14, paddingVertical: 16, paddingHorizontal: 32, alignSelf: "stretch", alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.4 },
  primaryBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  skipBtn: { marginTop: 14, padding: 10 },
  skipText: { color: theme.textDim, fontSize: 13 },
  stepTitle: { fontSize: 28, fontWeight: "700", color: theme.text, textAlign: "center", marginBottom: 10 },
  stepSub: { color: theme.textMuted, fontSize: 15, textAlign: "center", lineHeight: 22, marginBottom: 24 },
  inputGroup: { alignSelf: "stretch", marginBottom: 24 },
  inputLabel: { fontSize: 13, fontWeight: "600", color: theme.textMuted, marginBottom: 8 },
  input: { backgroundColor: theme.panelStrong, color: theme.text, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1.5, borderColor: theme.borderStrong, fontSize: 17 },
  focusGrid: { alignSelf: "stretch", gap: 10, marginBottom: 24 },
  focusCard: { backgroundColor: theme.panelStrong, borderRadius: 16, borderWidth: 1.5, borderColor: theme.border, overflow: "hidden" },
  focusCardActive: { borderColor: theme.glow, backgroundColor: theme.chipBg },
  focusCardInner: { flexDirection: "row", alignItems: "flex-start", padding: 16, gap: 14 },
  focusMark: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: theme.panelSoft, borderWidth: 1, borderColor: theme.border },
  focusIcon: { color: theme.cyan, fontSize: 14, fontWeight: "700" },
  focusTextWrap: { flex: 1 },
  focusName: { fontSize: 17, fontWeight: "700", color: theme.text, marginBottom: 3 },
  focusNameActive: { color: theme.text },
  focusDesc: { fontSize: 13, color: theme.textMuted, lineHeight: 18 },
  focusStat: { fontSize: 12, fontWeight: "600", color: theme.glow, marginTop: 6 },
  activeIndicator: { display: "none" },
  readyName: { fontSize: 26, fontWeight: "700", color: theme.text, marginBottom: 4, textAlign: "center" },
  readySub: { color: theme.textMuted, fontSize: 15, marginBottom: 20 },
  readyCard: { alignSelf: "stretch", backgroundColor: theme.panelStrong, borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: theme.border, gap: 12 },
  readyRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  readyLabel: { color: theme.textMuted, fontSize: 14 },
  readyVal: { fontWeight: "700", fontSize: 15 },
  howToCard: { alignSelf: "stretch", backgroundColor: theme.panelStrong, borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: theme.border },
  howToTitle: { color: theme.text, fontWeight: "700", fontSize: 15, marginBottom: 12 },
  tipRow: { flexDirection: "row", gap: 10, marginBottom: 8 },
  tipBullet: { color: theme.glow, fontWeight: "700", fontSize: 16, lineHeight: 20 },
  tipText: { color: theme.textMuted, fontSize: 14, lineHeight: 20, flex: 1 },
  tutorialNote: { color: theme.textDim, fontSize: 12, textAlign: "center", marginBottom: 20, lineHeight: 18 },
});
