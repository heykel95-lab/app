import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated, Easing, Keyboard, KeyboardAvoidingView,
  Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { router } from "expo-router";
import { useGameStore } from "../stores/game-store";
import { useSystemTheme } from "../hooks/use-system-theme";
import { useTutorial } from "../components/TutorialOverlay";

const FOCUS_OPTIONS = ["Discipline", "Fitness", "Study", "Recovery", "Confidence"] as const;
const FOCUS_ICONS: Record<string, string> = { Discipline:"D", Fitness:"F", Study:"S", Recovery:"R", Confidence:"C" };
const FOCUS_DESC: Record<string, string> = {
  Discipline: "Build iron willpower and laser daily focus",
  Fitness: "Transform your body through consistent action",
  Study: "Master knowledge and sharpen your intellect",
  Recovery: "Restore energy and optimize your wellbeing",
  Confidence: "Build bold presence and unshakeable confidence",
};
const FOCUS_STATS: Record<string, string> = {
  Discipline: "→ Builds Focus stat · Path to Ranger class",
  Fitness: "→ Builds Strength stat · Path to Warrior class",
  Study: "→ Builds Intelligence stat · Path to Sage class",
  Recovery: "→ Builds Happiness stat · Path to Guardian class",
  Confidence: "→ Builds Happiness stat · Path to Guardian class",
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
      <Animated.View style={[styles.bgGlow1, { opacity: glowAnim }]} />
      <Animated.View style={[styles.bgGlow2, { opacity: glowAnim }]} />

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
              <Text style={styles.systemTag}>SYSTEM INITIALIZED</Text>
              <Text style={styles.bigLogo}>ARISE</Text>
              <Text style={styles.logoSub}>Solo Productivity System</Text>
              <View style={styles.divider} />
              <Text style={styles.welcomeBody}>
                You have been selected by the System.{"\n\n"}Every day is a dungeon. Every task is a quest.{"\n"}Complete them. Level up. Become the strongest version of yourself.
              </Text>
              <View style={styles.featureList}>
                {[
                  ["01", "Daily challenges tailored to your current focus"],
                  ["02", "Real stat growth from real-world tasks"],
                  ["03", "Streak system with XP multipliers up to ×2.0"],
                  ["04", "Class evolution through consistent progress"],
                  ["05", "Smart reminders before your quest timer expires"],
                ].map(([icon, text]) => (
                  <View key={text} style={styles.featureRow}>
                    <Text style={styles.featureIcon}>{icon}</Text>
                    <Text style={styles.featureText}>{text}</Text>
                  </View>
                ))}
              </View>
              <Pressable style={styles.primaryBtn} onPress={goNext}>
                <Text style={styles.primaryBtnText}>BEGIN AWAKENING →</Text>
              </Pressable>
            </View>
          )}

          {/* ── Step 2: Profile ─────────────────────────────────── */}
          {step === "profile" && (
            <View style={styles.stepWrap}>
              <Text style={styles.systemTag}>STEP 1 OF 3</Text>
              <Text style={styles.stepTitle}>Identify Yourself</Text>
              <Text style={styles.stepSub}>The System needs your designation, Hunter. This shows on your Hunter HUD.</Text>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>YOUR NAME</Text>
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
                <Text style={styles.primaryBtnText}>CONFIRM IDENTITY →</Text>
              </Pressable>
              <Pressable onPress={goNext} style={styles.skipBtn}>
                <Text style={styles.skipText}>Skip for now</Text>
              </Pressable>
            </View>
          )}

          {/* ── Step 3: Focus ────────────────────────────────────── */}
          {step === "focus" && (
            <View style={styles.stepWrap}>
              <Text style={styles.systemTag}>STEP 2 OF 3</Text>
              <Text style={styles.stepTitle}>Choose Your Path</Text>
              <Text style={styles.stepSub}>Choose one or more focus areas — your challenges will blend all selected. You can change this anytime.</Text>
              <View style={styles.focusGrid}>
                {FOCUS_OPTIONS.map((opt) => {
                  const active = selectedFocuses.includes(opt);
                  return (
                    <Pressable key={opt} onPress={() => setSelectedFocuses(prev => prev.includes(opt) ? (prev.length > 1 ? prev.filter(f => f !== opt) : prev) : [...prev, opt])} style={[styles.focusCard, active && styles.focusCardActive]}>
                      <View style={styles.focusCardInner}>
                        <View style={styles.focusMark}><Text style={styles.focusIcon}>{FOCUS_ICONS[opt]}</Text></View>
                        <View style={styles.focusTextWrap}>
                          <Text style={[styles.focusName, active && styles.focusNameActive]}>{opt}</Text>
                          <Text style={styles.focusDesc}>{FOCUS_DESC[opt]}</Text>
                          {active && <Text style={[styles.focusStat, { color: "#38bdf8" }]}>{FOCUS_STATS[opt]}</Text>}
                        </View>
                      </View>
                      {active && <View style={styles.activeIndicator} />}
                    </Pressable>
                  );
                })}
              </View>
              <Pressable style={styles.primaryBtn} onPress={goNext}>
                <Text style={styles.primaryBtnText}>LOCK IN PATH →</Text>
              </Pressable>
            </View>
          )}

          {/* ── Step 4: Ready ────────────────────────────────────── */}
          {step === "ready" && (
            <View style={styles.stepWrap}>
              <Text style={styles.systemTag}>AWAKENING COMPLETE</Text>
              <Text style={styles.bigLogo}>✦</Text>
              <Text style={styles.readyName}>{name.trim() || "Hunter"}</Text>
              <Text style={styles.readySub}>The System acknowledges you.</Text>

              <View style={styles.readyCard}>
                {[
                  ["Focus Path", selectedFocuses.join(", "), theme.cyan],
                  ["Starting Class", "Unawakened", theme.textMuted],
                  ["Status", "ACTIVE", theme.success],
                  ["XP Multiplier", "×1.00", "#fb923c"],
                ].map(([label, val, color]) => (
                  <View key={label as string} style={styles.readyRow}>
                    <Text style={styles.readyLabel}>{label as string}</Text>
                    <Text style={[styles.readyVal, { color: color as string }]}>{val as string}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.howToCard}>
                <Text style={styles.howToTitle}>🗡️  How it works</Text>
                {[
                  "Go to Challenges and create your first challenge",
                  "Complete all 4 before the 24-hour timer expires",
                  "Claim your XP reward to level up",
                  "Build your streak to multiply XP (up to ×2.0)",
                  "Reach 120 XP to unlock your Hunter Class",
                ].map((tip, i) => (
                  <View key={i} style={styles.tipRow}>
                    <Text style={styles.tipBullet}>›</Text>
                    <Text style={styles.tipText}>{tip}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.tutorialNote}>A quick in-app tutorial will guide you through everything once you enter.</Text>

              <Pressable style={styles.primaryBtn} onPress={handleFinish}>
                <Text style={styles.primaryBtnText}>ENTER THE SYSTEM →</Text>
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
  bgGlow1: { position: "absolute", top: -80, left: -80, width: 340, height: 340, borderRadius: 170, backgroundColor: theme.glowSoft },
  bgGlow2: { position: "absolute", bottom: -40, right: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: theme.purpleGlow },
  dotsRow: { flexDirection: "row", justifyContent: "center", gap: 8, paddingTop: 64, paddingBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.textDim },
  dotActive: { backgroundColor: theme.cyan, width: 26 },
  dotDone: { backgroundColor: theme.success },
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 22, paddingBottom: 60 },
  stepWrap: { alignItems: "center" },
  systemTag: { fontFamily: "monospace", fontSize: 10, letterSpacing: 3, color: theme.cyan, textTransform: "uppercase", marginBottom: 16 },
  bigLogo: { fontSize: 80, fontWeight: "900", color: theme.text, letterSpacing: 8, textShadowColor: theme.cyan, textShadowRadius: 30, textShadowOffset: { width: 0, height: 0 } },
  logoSub: { color: theme.textMuted, fontSize: 14, letterSpacing: 2, marginTop: 6, marginBottom: 24 },
  divider: { width: 60, height: 2, backgroundColor: theme.cyan, marginBottom: 24 },
  welcomeBody: { color: theme.textMuted, fontSize: 16, lineHeight: 26, textAlign: "center", marginBottom: 24 },
  featureList: { alignSelf: "stretch", backgroundColor: theme.panelStrong, borderRadius: 16, padding: 20, marginBottom: 28, borderWidth: 1, borderColor: theme.border, gap: 10 },
  featureRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  featureIcon: { fontSize: 18, width: 24, textAlign: "center" },
  featureText: { color: theme.textSoft, fontSize: 14, lineHeight: 20, flex: 1 },
  primaryBtn: { backgroundColor: theme.blue, borderRadius: 14, paddingVertical: 16, paddingHorizontal: 32, alignSelf: "stretch", alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.4 },
  primaryBtnText: { color: "#fff", fontWeight: "900", fontSize: 15, letterSpacing: 1 },
  skipBtn: { marginTop: 14, padding: 10 },
  skipText: { color: theme.textDim, fontSize: 13 },
  stepTitle: { fontSize: 28, fontWeight: "900", color: theme.text, textAlign: "center", marginBottom: 10 },
  stepSub: { color: theme.textMuted, fontSize: 15, textAlign: "center", lineHeight: 22, marginBottom: 24 },
  inputGroup: { alignSelf: "stretch", marginBottom: 24 },
  inputLabel: { fontFamily: "monospace", fontSize: 10, letterSpacing: 2, color: theme.cyan, textTransform: "uppercase", marginBottom: 8 },
  input: { backgroundColor: theme.panelStrong, color: theme.text, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1.5, borderColor: theme.borderStrong, fontSize: 17 },
  focusGrid: { alignSelf: "stretch", gap: 10, marginBottom: 24 },
  focusCard: { backgroundColor: theme.panelStrong, borderRadius: 16, borderWidth: 1.5, borderColor: theme.border, overflow: "hidden" },
  focusCardActive: { borderColor: theme.cyan, backgroundColor: theme.chipBg },
  focusCardInner: { flexDirection: "row", alignItems: "flex-start", padding: 16, gap: 14 },
  focusMark: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: theme.chipBg, borderWidth: 1, borderColor: theme.border },
  focusIcon: { color: theme.cyan, fontSize: 14, fontWeight: "900" },
  focusTextWrap: { flex: 1 },
  focusName: { fontSize: 17, fontWeight: "800", color: theme.text, marginBottom: 3 },
  focusNameActive: { color: theme.cyan },
  focusDesc: { fontSize: 13, color: theme.textMuted, lineHeight: 18 },
  focusStat: { fontSize: 12, color: theme.cyan, marginTop: 6, fontFamily: "monospace" },
  activeIndicator: { height: 3, backgroundColor: theme.cyan, marginTop: -1 },
  readyName: { fontSize: 32, fontWeight: "900", color: theme.text, marginBottom: 4 },
  readySub: { color: theme.textMuted, fontSize: 15, marginBottom: 20 },
  readyCard: { alignSelf: "stretch", backgroundColor: theme.panelStrong, borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: theme.border, gap: 12 },
  readyRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  readyLabel: { color: theme.textMuted, fontSize: 14 },
  readyVal: { fontWeight: "800", fontSize: 15 },
  howToCard: { alignSelf: "stretch", backgroundColor: theme.panelStrong, borderRadius: 16, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: theme.border },
  howToTitle: { color: theme.text, fontWeight: "800", fontSize: 15, marginBottom: 12 },
  tipRow: { flexDirection: "row", gap: 10, marginBottom: 8 },
  tipBullet: { color: theme.cyan, fontWeight: "900", fontSize: 16, lineHeight: 20 },
  tipText: { color: theme.textMuted, fontSize: 14, lineHeight: 20, flex: 1 },
  tutorialNote: { color: theme.textDim, fontSize: 12, textAlign: "center", marginBottom: 20, fontStyle: "italic", lineHeight: 18 },
});
