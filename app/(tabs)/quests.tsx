import RewardBurst from "../../components/RewardBurst";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator, Keyboard, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import type { ScrollViewInstance } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import ScreenHeader from "../../components/ScreenHeader";
import GradientHero from "../../components/GradientHero";
import ProgressRing from "../../components/ProgressRing";
import { fonts } from "../../constants/typography";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { generateAiDailyQuestSuggestions } from "../../lib/ai";
import { scheduleQuestReminderNotifications, sendPenaltyActivatedNotification } from "../../lib/notifications";
import { useGameStore } from "../../stores/game-store";

const FOCUS_OPTIONS = ["Discipline", "Fitness", "Study", "Recovery", "Confidence"] as const;
const FOCUS_COLORS: Record<string, string> = {
  Discipline: "#2563eb",
  Fitness: "#ef4444",
  Study: "#3b82f6",
  Recovery: "#22c55e",
  Confidence: "#f59e0b",
};
const STYLE_OPTIONS = ["Short tasks", "Hard mode", "Outdoor", "Quiet focus", "Health", "Social"] as const;
const SLOT_COLORS = ["#38bdf8", "#2563eb", "#4ade80", "#f59e0b", "#f472b6", "#fb923c"];

function isSensibleQuestTitle(title: string) {
  const cleaned = title.trim();
  if (cleaned.length < 6) return false;
  return cleaned.split(/\s+/).filter(Boolean).length >= 2 && (cleaned.match(/[a-zA-Z]/g) || []).length >= 5;
}
function isUsefulNote(note: string) {
  const cleaned = note.trim();
  return cleaned.length >= 4 && (cleaned.match(/[a-zA-Z]/g) || []).length >= 4;
}

function fitToCount(values: string[], count: number) {
  const next = values.slice(0, count);
  while (next.length < count) next.push("");
  return next;
}

function fitFlags(values: boolean[], count: number) {
  const next = values.slice(0, count);
  while (next.length < count) next.push(false);
  return next;
}

export default function QuestsScreen() {
  const theme = useSystemTheme();
  const {
    dailyChallenges, penaltyChallenges, systemFocus, profile,
    dailyQuestStartedAt, dailyQuestDurationMs, dailyRewardClaimed,
    penaltyRewardClaimed, penaltyActive, xpMultiplier, streak,
    toggleDailyChallenge, togglePenaltyChallenge,
    claimDailyQuestReward, claimPenaltyQuestReward,
    checkDailyQuestState, setSystemFocus,
    setManualDailyChallenges,
    fillDailyChallengesWithSuggestions, dailyQuestCount: _dailyQuestCount, setDailyQuestCount,
    avatar, playerClass, lastStatReward,
  } = useGameStore();
  const dailyQuestCount = _dailyQuestCount ?? 4;

  const [now, setNow] = useState(Date.now());
  const [selectedFocuses, setSelectedFocuses] = useState<string[]>(
    systemFocus ? systemFocus.split(",").map((s) => s.trim()).filter(Boolean) : ["Discipline"]
  );
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [optionalNote, setOptionalNote] = useState("");
  // questEdits: what's shown in each slot text field
  const [questEdits, setQuestEdits] = useState<string[]>(Array(dailyQuestCount).fill(""));
  // ownSlots: true = the user wrote this challenge, so Generate keeps it
  const [ownSlots, setOwnSlots] = useState<boolean[]>(Array(dailyQuestCount).fill(false));
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [showPenaltyPopup, setShowPenaltyPopup] = useState(false);
  const [showBurst, setShowBurst] = useState(false);
  const [showPenaltyBurst, setShowPenaltyBurst] = useState(false);
  const [lastXpGained, setLastXpGained] = useState(40);
  const penaltyNotificationSentRef = useRef(false);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const styles = createStyles(theme);

  useEffect(() => {
    const timer = setInterval(() => { setNow(Date.now()); checkDailyQuestState(); }, 1000);
    return () => clearInterval(timer);
  }, [checkDailyQuestState]);

  useEffect(() => {
    const incoming = systemFocus ? systemFocus.split(",").map((s) => s.trim()).filter(Boolean) : [];
    if (incoming.length) setSelectedFocuses(incoming);
  }, [systemFocus]);

  // Reload edits on a new cycle or restored titles, preserving in-progress typing.
  const didInitRef = useRef<string | null>(null);
  useEffect(() => {
    const revision = JSON.stringify([dailyQuestStartedAt, dailyChallenges.map(challenge => challenge.title)]);
    if (didInitRef.current !== revision) {
      didInitRef.current = revision;
      setOwnSlots(Array(dailyQuestCount).fill(false));
      setQuestEdits(fitToCount(dailyChallenges.map((challenge) => challenge.title), dailyQuestCount));
    }
  }, [dailyChallenges, dailyQuestCount, dailyQuestStartedAt]);

  useEffect(() => {
    setQuestEdits((current) => fitToCount(current, dailyQuestCount));
    setOwnSlots((current) => fitFlags(current, dailyQuestCount));
  }, [dailyQuestCount]);

  useEffect(() => {
    scheduleQuestReminderNotifications({ systemFocus, dailyChallenges, dailyQuestStartedAt, dailyQuestDurationMs }).catch(() => {});
  }, [systemFocus, dailyChallenges, dailyQuestStartedAt, dailyQuestDurationMs]);

  useEffect(() => {
    if (penaltyActive) {
      setShowPenaltyPopup(true);
      if (!penaltyNotificationSentRef.current) {
        penaltyNotificationSentRef.current = true;
        sendPenaltyActivatedNotification({ penaltyChallenges }).catch(() => {});
      }
    } else {
      penaltyNotificationSentRef.current = false;
      setShowPenaltyPopup(false);
    }
  }, [penaltyActive, penaltyChallenges]);


  const dailyQuestCompleted = useMemo(() => dailyChallenges.every((c) => c.done), [dailyChallenges]);
  const completedCount = useMemo(() => dailyChallenges.filter((c) => c.done).length, [dailyChallenges]);
  const penaltyQuestCompleted = useMemo(() => penaltyChallenges.every((c) => c.done), [penaltyChallenges]);
  const penaltyCompletedCount = useMemo(() => penaltyChallenges.filter((c) => c.done).length, [penaltyChallenges]);

  const remainingMs = Math.max(0, dailyQuestStartedAt + dailyQuestDurationMs - now);
  const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
  const remainingMinutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
  const isCritical = remainingMs < 30 * 60 * 1000 && remainingMs > 0;
  const isUrgent = remainingMs < 2 * 60 * 60 * 1000 && remainingMs > 0;

  function toggleFocus(focus: string) {
    setSelectedFocuses((prev) =>
      prev.includes(focus) ? (prev.length === 1 ? prev : prev.filter((f) => f !== focus)) : [...prev, focus]
    );
  }
  function toggleStyle(style: string) {
    setSelectedStyles((prev) => prev.includes(style) ? prev.filter((s) => s !== style) : [...prev, style]);
  }
  function saveSlotEdit(index: number) {
    setEditingSlot(null);
    Keyboard.dismiss();
  }

  async function handleGenerate() {
    setAiMessage(null);
    setIsAiGenerating(true);
    const focusString = selectedFocuses.join(", ");
    setSystemFocus(focusString);
    const slotTexts = fitToCount(questEdits, dailyQuestCount);
    // Challenges the user wrote stay; every other slot gets a new suggestion.
    const slotKeep = fitFlags(ownSlots, dailyQuestCount).map((own, i) => own && slotTexts[i].trim().length > 0);
    const keptTitles = slotTexts
      .map((q, i) => slotKeep[i] ? q.trim() : "")
      .filter((q) => q.length > 0 && isSensibleQuestTitle(q));

    const freshCount = slotKeep.filter((k) => !k).length;

    try {
      let finalQuests: string[];

      if (freshCount === 0) {
        // Every slot was written by the user: save them as today's challenges
        finalQuests = slotTexts.map((q) => q.trim());
        setAiMessage("Your challenges are saved.");
      } else {
        const generated = await generateAiDailyQuestSuggestions({
          focus: focusString,
          styles: selectedStyles,
          note: isUsefulNote(optionalNote) ? optionalNote.trim() : undefined,
          userProvidedTitles: keptTitles, // so the suggestions do not repeat them
          count: freshCount,
          userName: profile.name || undefined,
        });

        let aiIdx = 0;
        finalQuests = slotTexts.map((q, i) => {
          if (slotKeep[i]) return q.trim();
          return generated.quests[aiIdx++] ?? q.trim();
        });

        const keptCount = dailyQuestCount - freshCount;
        if (keptCount > 0) {
          setAiMessage(`Kept your ${keptCount} challenge${keptCount > 1 ? "s" : ""}, ${freshCount} new.`);
        } else {
          setAiMessage(generated.source === "ai" ? "Suggestions ready. Edit any challenge to fit your day." : generated.source === "mixed" ? "Suggestions ready, with some ideas from the built-in library." : "Using the built-in challenge library. You can edit any suggestion.");
        }
      }

      finalQuests = fitToCount(finalQuests, dailyQuestCount);
      setManualDailyChallenges(focusString, finalQuests.filter(Boolean));
      // Update the slot display to reflect generated quests
      setQuestEdits(finalQuests);
      Keyboard.dismiss();
    } catch {
      // Fallback: keep the user's own challenges, fill the rest locally
      const slots = slotTexts.map((q, i) => slotKeep[i] ? q.trim() : "").filter(Boolean);
      if (slots.length) setManualDailyChallenges(focusString, slots);
      else fillDailyChallengesWithSuggestions(focusString, []);
      setAiMessage("Using local suggestions.");
    } finally {
      setIsAiGenerating(false);
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="none" showsVerticalScrollIndicator={false}>

        <ScreenHeader subtitle="Challenges" caption="Small daily wins add up" onBack={() => router.canGoBack() ? router.back() : router.replace("/")}/>

        <GradientHero style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
            <ProgressRing
              value={penaltyActive ? penaltyCompletedCount : completedCount}
              max={penaltyActive ? penaltyChallenges.length : dailyChallenges.length}
              caption="done"
            />
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={styles.heroTitle}>{penaltyActive ? "Catch-up day" : dailyRewardClaimed ? "Day complete" : dailyQuestCompleted ? "Reward ready" : "Today's progress"}</Text>
              <View style={styles.heroMeta}>
                <Ionicons name="time-outline" size={15} color="#fff" />
                <Text style={[styles.heroMetaText, isUrgent && { color: "#fff", fontFamily: fonts.bold }]}>{remainingHours}h {remainingMinutes}m left today</Text>
              </View>
              <View style={styles.heroMeta}>
                <Ionicons name="flame-outline" size={15} color="#fff" />
                <Text style={styles.heroMetaText}>{streak.currentStreak > 0 ? `${streak.currentStreak}-day streak · ${xpMultiplier.toFixed(2).replace(/0$/, "")}x XP` : "Finish today to start a streak"}</Text>
              </View>
            </View>
          </View>
        </GradientHero>

        {showPenaltyPopup && penaltyActive && (
          <View style={styles.penaltyPopup}>
            <View style={styles.penaltyRow}>
              <Text style={styles.penaltyTitle}>Catch-up day</Text>
              <Pressable onPress={() => setShowPenaltyPopup(false)}>
                <Text style={styles.penaltyClose}>×</Text>
              </Pressable>
            </View>
            <Text style={styles.penaltyText}>Complete recovery tasks below to restore momentum.</Text>
          </View>
        )}

        <View style={[styles.panel, isCritical && styles.panelCritical]}>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>{penaltyActive ? "Catch-up challenges" : "Daily challenges"}</Text>

          </View>

          {!penaltyActive && (
            <>
              {/* Focus chips */}
              <View style={styles.chipRow}>
                {FOCUS_OPTIONS.map((opt) => {
                  const active = selectedFocuses.includes(opt);
                  return (
                    <Pressable key={opt} onPress={() => toggleFocus(opt)} style={[styles.chip, active && styles.chipActive]}>
                      <View style={[styles.chipDot, { backgroundColor: active ? "#fff" : FOCUS_COLORS[opt] }]} />
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt}</Text>
                    </Pressable>
                  );
                })}
                <Pressable onPress={() => setShowFilters((p) => !p)} style={[styles.chip, showFilters && styles.chipSecondary]}>
                  <Ionicons name="options-outline" size={14} color={showFilters ? "#fff" : theme.textMuted}/>
                  <Text style={[styles.chipText, showFilters && styles.chipTextActive]}>Filters</Text>
                </Pressable>
              </View>

              {showFilters && (
                <View style={styles.filtersBox}>
                  <View style={styles.chipRow}>
                    {STYLE_OPTIONS.map((opt) => {
                      const active = selectedStyles.includes(opt);
                      return (
                        <Pressable key={opt} onPress={() => toggleStyle(opt)} style={[styles.chip, active && styles.chipSecondary]}>
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <TextInput
                    value={optionalNote}
                    onChangeText={setOptionalNote}
                    placeholder="For example: 10 minutes to practice German"
                    maxLength={300}
                    placeholderTextColor={theme.textDim}
                    style={styles.noteInput}
                  />
                </View>
              )}

              <View style={styles.divider} />

              {/* Count stepper + AI Suggest button inline */}
              <View style={styles.countRow}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={styles.countLabel}>Challenges</Text>
                  <View style={styles.countStepper}>
                    <Pressable onPress={() => {
                      if (dailyQuestCount > 1) {
                        const next = dailyQuestCount - 1;
                        setDailyQuestCount(next);
                        setQuestEdits(q => fitToCount(q, next));
                        setOwnSlots(l => fitFlags(l, next));
                      }
                    }} style={styles.countBtn}>
                      <Text style={styles.countBtnText}>−</Text>
                    </Pressable>
                    <Text style={styles.countNum}>{dailyQuestCount}</Text>
                    <Pressable onPress={() => {
                      if (dailyQuestCount < 6) {
                        const next = dailyQuestCount + 1;
                        setDailyQuestCount(next);
                        setQuestEdits(q => fitToCount(q, next));
                        setOwnSlots(l => fitFlags(l, next));
                      }
                    }} style={styles.countBtn}>
                      <Text style={styles.countBtnText}>+</Text>
                    </Pressable>
                  </View>
                </View>
                <Pressable onPress={handleGenerate} disabled={isAiGenerating} style={styles.generateBtnInline}>
                  {isAiGenerating
                    ? <ActivityIndicator color="#fff" size="small" style={{ paddingHorizontal: 12 }}/>
                    : <Text style={styles.generateBtnText}>Generate</Text>}
                </Pressable>
              </View>

              {/* Quest slots */}
              <Text style={styles.slotsHint}>Hold a challenge to write your own. Generate keeps yours and refreshes the rest.</Text>
              {Array.from({ length: dailyQuestCount }, (_, i) => i).map((i) => {
                const slotText = questEdits[i] ?? "";
                const slotChallenge = dailyChallenges[i] ?? null;
                return (
                <View key={i} style={[styles.questSlot, { borderLeftColor: SLOT_COLORS[i % SLOT_COLORS.length] }]}>
                  {editingSlot === i ? (
                    <TextInput
                      value={slotText}
                      onChangeText={(t) => {
                        setQuestEdits((prev) => { const next = [...prev]; next[i] = t; return next; });
                        setOwnSlots((prev) => { const next = fitFlags(prev, dailyQuestCount); next[i] = t.trim().length > 0; return next; });
                      }}
                      onSubmitEditing={() => saveSlotEdit(i)}
                      onBlur={() => saveSlotEdit(i)}
                      autoFocus
                      returnKeyType="done"
                      placeholder={`Challenge ${i + 1} · leave blank for a suggestion`}
                      placeholderTextColor={theme.textDim}
                      style={styles.slotInput}
                      onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 220)}
                    />
                  ) : (
                    <Pressable onLongPress={() => {
                      setEditingSlot(i);
                      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 220);
                    }} style={styles.slotPressable}>
                      <Text style={[styles.slotText, !slotText && styles.slotPlaceholder]} numberOfLines={2}>
                        {slotText || `Challenge ${i + 1} · hold to edit`}
                      </Text>
                      <View style={styles.slotActions}>
                        {slotChallenge && (
                          <Pressable onPress={() => toggleDailyChallenge(slotChallenge.id)} style={[styles.slotCheck, slotChallenge.done && styles.slotCheckDone]}>
                            {slotChallenge.done && <Text style={styles.checkMark}>✓</Text>}
                          </Pressable>
                        )}
                      </View>
                    </Pressable>
                  )}
                </View>
                );
              })}

              {aiMessage && <Text style={styles.aiMsg}>{aiMessage}</Text>}
            </>
          )}

          {/* Progress section */}
          <View style={styles.boardWrap}>
            <View style={styles.boardHeader}>
              <Text style={styles.boardTitle}>{penaltyActive ? "Catch-up mode" : "Progress"}</Text>
              <Text style={styles.boardProgress}>
                {penaltyActive ? `${penaltyCompletedCount}/${penaltyChallenges.length}` : `${completedCount}/${dailyChallenges.length}`}
              </Text>
            </View>

            {penaltyActive && penaltyChallenges.map((item) => (
              <Pressable key={item.id} onPress={() => togglePenaltyChallenge(item.id)} style={styles.penaltyItem}>
                <View style={[styles.miniCheck, item.done && styles.miniCheckDone]}>
                  {item.done && <Text style={styles.miniCheckMark}>✓</Text>}
                </View>
                <Text style={[styles.penaltyItemText, item.done && styles.penaltyItemDone]}>{item.title}</Text>
              </Pressable>
            ))}

            <View style={styles.statusRow}>
              <Text style={(dailyQuestCompleted || penaltyQuestCompleted) ? styles.statusGood : styles.statusBad}>
                {penaltyActive
                  ? (penaltyQuestCompleted ? "Catch-up challenges done" : "Catch-up challenges in progress")
                  : (dailyQuestCompleted ? "All challenges done" : "Challenges in progress")}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                if (penaltyActive) { claimPenaltyQuestReward(); setShowPenaltyBurst(true); }
                else { setLastXpGained(Math.round(40 * xpMultiplier)); claimDailyQuestReward(); setShowBurst(true); }
              }}
              disabled={penaltyActive ? (!penaltyQuestCompleted || penaltyRewardClaimed) : (!dailyQuestCompleted || dailyRewardClaimed)}
              style={[
                styles.claimBtn,
                (penaltyActive ? penaltyRewardClaimed : dailyRewardClaimed) && styles.claimBtnDone,
                (penaltyActive ? (!penaltyQuestCompleted || penaltyRewardClaimed) : (!dailyQuestCompleted || dailyRewardClaimed)) && styles.claimBtnDisabled,
              ]}
            >
              <Text style={styles.claimBtnText}>
                {(penaltyActive ? penaltyRewardClaimed : dailyRewardClaimed)
                  ? "XP claimed"
                  : penaltyActive ? "Claim catch-up reward (20 XP)" : `Claim reward (${Math.round(40 * xpMultiplier)} XP)`}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <RewardBurst visible={showBurst} xpGained={lastXpGained} statReward={lastStatReward} playerClass={playerClass ?? "Unawakened"} avatar={avatar} onDone={() => setShowBurst(false)} />
      <RewardBurst visible={showPenaltyBurst} xpGained={20} playerClass={playerClass ?? "Unawakened"} avatar={avatar} onDone={() => setShowPenaltyBurst(false)} isPenalty/>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { flex: 1 },
  container: { padding: 20, paddingBottom: 120, width: "100%", maxWidth: 640, alignSelf: "center" },
  heroTitle: { color: "#fff", fontSize: 21, fontFamily: fonts.bold, letterSpacing: -0.3 },
  heroMeta: { flexDirection: "row", alignItems: "center", gap: 6 },
  heroMetaText: { color: "rgba(255,255,255,0.88)", fontSize: 13, fontFamily: fonts.medium },
  bgGlow1: { display: "none" },
  bgGlow2: { display: "none" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  streakText: { color: "#fb923c", fontWeight: "700", fontSize: 13 },
  penaltyPopup: { backgroundColor: theme.mode === "dark" ? "rgba(127,29,29,0.92)" : "rgba(254,226,226,0.98)", borderWidth: 1, borderColor: theme.danger, borderRadius: 14, padding: 12, marginBottom: 12 },
  penaltyRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  penaltyTitle: { color: theme.danger, fontWeight: "700", fontSize: 15 },
  penaltyClose: { color: theme.danger, fontSize: 22, fontWeight: "700" },
  penaltyText: { color: theme.textSoft, fontSize: 13, lineHeight: 18 },
  panel: { backgroundColor: theme.panel, borderRadius: 24, borderWidth: 1, borderColor: theme.border, padding: 20, boxShadow: theme.shadow },
  panelCritical: { borderColor: theme.danger },
  panelHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  panelTitle: { color: theme.text, fontSize: 18, fontFamily: fonts.bold, letterSpacing: -0.2 },
  timeBox: { borderWidth: 1, borderColor: theme.chipBorder, backgroundColor: theme.chipBg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  timeValue: { color: theme.glow, fontSize: 13, fontFamily: fonts.bold },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.panelSoft, borderColor: theme.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 },
  chipActive: { backgroundColor: theme.blue, borderColor: theme.blue },
  chipSecondary: { backgroundColor: theme.action, borderColor: theme.action },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { color: theme.textSoft, fontFamily: fonts.semibold, fontSize: 13 },
  chipTextActive: { color: "#fff" },
  filtersBox: { backgroundColor: theme.panelSoft, borderRadius: 12, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: theme.borderSoft },
  noteInput: { backgroundColor: theme.panelStrong, color: theme.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: theme.borderSoft, fontSize: 13, marginTop: 4 },
  divider: { height: 1, backgroundColor: theme.borderSoft, marginVertical: 10 },
  countRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  countLabel: { color: theme.textMuted, fontFamily: fonts.semibold, fontSize: 13 },
  countStepper: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: theme.chipBg, borderRadius: 999, paddingHorizontal: 4, paddingVertical: 2, borderWidth: 1, borderColor: theme.chipBorder },
  countBtn: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  countBtnText: { color: theme.text, fontSize: 20, fontWeight: "700", lineHeight: 24 },
  countNum: { color: theme.text, fontWeight: "700", fontSize: 16, minWidth: 20, textAlign: "center" },
  slotsHint: { color: theme.textDim, fontSize: 12, marginBottom: 8 },
  questSlot: { borderLeftWidth: 4, borderRadius: 16, marginBottom: 10, backgroundColor: theme.panelSoft, borderWidth: 1, borderColor: theme.borderSoft, overflow: "hidden" },
  slotPressable: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 14, gap: 10 },
  slotText: { flex: 1, color: theme.text, fontSize: 15, lineHeight: 21 },
  slotPlaceholder: { color: theme.textDim },
  slotInput: { color: theme.text, fontSize: 15, paddingHorizontal: 14, paddingVertical: 14, flex: 1 },
  slotActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  slotCheck: { width: 26, height: 26, borderRadius: 9, borderWidth: 2, borderColor: theme.borderStrong, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  slotCheckDone: { backgroundColor: theme.success, borderColor: theme.success },
  checkMark: { color: "#fff", fontSize: 12, fontWeight: "700" },
  aiMsg: { color: theme.textMuted, fontSize: 12, marginBottom: 8, textAlign: "center" },
  generateBtn: { backgroundColor: theme.blue, borderRadius: 14, paddingVertical: 14, boxShadow: theme.shadowStrong, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  generateBtnInline: { backgroundColor: theme.blue, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 11, alignItems: "center", justifyContent: "center" },
  generateBtnText: { color: "#fff", fontFamily: fonts.bold, fontSize: 14 },
  boardWrap: { marginTop: 14, borderTopWidth: 1, borderTopColor: theme.borderSoft, paddingTop: 12 },
  boardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  boardTitle: { color: theme.textMuted, fontSize: 13, fontFamily: fonts.semibold },
  boardProgress: { color: theme.glow, fontFamily: fonts.bold, fontSize: 14 },
  penaltyItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: theme.borderSoft },
  miniCheck: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: theme.danger, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  miniCheckDone: { backgroundColor: theme.success, borderColor: theme.success },
  miniCheckMark: { color: "#fff", fontSize: 12, fontWeight: "700" },
  penaltyItemText: { flex: 1, color: theme.textSoft, fontSize: 14 },
  penaltyItemDone: { textDecorationLine: "line-through", color: theme.textDim },
  statusRow: { marginTop: 8, marginBottom: 10, alignItems: "center" },
  statusGood: { color: theme.success, fontWeight: "700", fontSize: 14 },
  statusBad: { color: theme.textMuted, fontWeight: "700", fontSize: 14 },
  claimBtn: { backgroundColor: theme.blue, borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  claimBtnDone: { backgroundColor: theme.success },
  claimBtnDisabled: { opacity: 0.45 },
  claimBtnText: { color: "#fff", fontFamily: fonts.bold, fontSize: 15 },
});
