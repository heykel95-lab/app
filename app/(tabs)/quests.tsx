import RewardBurst from "../../components/RewardBurst";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator, Keyboard, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ScreenHeader from "../../components/ScreenHeader";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { generateAiDailyQuestSuggestions, checkBackendHealth } from "../../lib/ai";
import { scheduleQuestReminderNotifications, sendPenaltyActivatedNotification } from "../../lib/notifications";
import { useGameStore } from "../../stores/game-store";

const FOCUS_OPTIONS = ["Discipline", "Fitness", "Study", "Recovery", "Confidence"] as const;
const FOCUS_COLORS: Record<string, string> = {
  Discipline: "#8b5cf6",
  Fitness: "#ef4444",
  Study: "#3b82f6",
  Recovery: "#22c55e",
  Confidence: "#f59e0b",
};
const STYLE_OPTIONS = ["Short tasks", "Hard mode", "Outdoor", "Quiet focus", "Health", "Social"] as const;
const SLOT_COLORS = ["#38bdf8", "#a78bfa", "#4ade80", "#f59e0b", "#f472b6", "#fb923c"];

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

function fitLocks(values: boolean[], count: number) {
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
  // lockedSlots: true = user wants to keep this quest, don't replace with AI
  const [lockedSlots, setLockedSlots] = useState<boolean[]>(Array(dailyQuestCount).fill(false));
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [showPenaltyPopup, setShowPenaltyPopup] = useState(false);
  const [showBurst, setShowBurst] = useState(false);
  const [showPenaltyBurst, setShowPenaltyBurst] = useState(false);
  const [lastXpGained, setLastXpGained] = useState(40);
  const penaltyNotificationSentRef = useRef(false);
  const scrollRef = useRef<ScrollView | null>(null);
  const styles = createStyles(theme);

  useEffect(() => {
    const timer = setInterval(() => { setNow(Date.now()); checkDailyQuestState(); }, 1000);
    return () => clearInterval(timer);
  }, [checkDailyQuestState]);

  useEffect(() => {
    const incoming = systemFocus ? systemFocus.split(",").map((s) => s.trim()).filter(Boolean) : [];
    if (incoming.length) setSelectedFocuses(incoming);
  }, [systemFocus]);

  // Sync slot text from store ONLY on first mount (not on every re-render after generate)
  const didInitRef = useRef(false);
  useEffect(() => {
    if (!didInitRef.current && dailyChallenges.some((c) => c.title)) {
      didInitRef.current = true;
      setQuestEdits(fitToCount(dailyChallenges.map((challenge) => challenge.title), dailyQuestCount));
    }
  }, [dailyChallenges, dailyQuestCount]);

  useEffect(() => {
    setQuestEdits((current) => fitToCount(current, dailyQuestCount));
    setLockedSlots((current) => fitLocks(current, dailyQuestCount));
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

  useEffect(() => { checkBackendHealth().then(setBackendOnline); }, []);

  const dailyQuestCompleted = useMemo(() => dailyChallenges.every((c) => c.done), [dailyChallenges]);
  const completedCount = useMemo(() => dailyChallenges.filter((c) => c.done).length, [dailyChallenges]);
  const penaltyQuestCompleted = useMemo(() => penaltyChallenges.every((c) => c.done), [penaltyChallenges]);
  const penaltyCompletedCount = useMemo(() => penaltyChallenges.filter((c) => c.done).length, [penaltyChallenges]);

  const remainingMs = Math.max(0, dailyQuestStartedAt + dailyQuestDurationMs - now);
  const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
  const remainingMinutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
  const isCritical = remainingMs < 30 * 60 * 1000 && remainingMs > 0;
  const isUrgent = remainingMs < 2 * 60 * 60 * 1000 && remainingMs > 0;
  const composedFocus = useMemo(() => {
    const parts = [...selectedFocuses, ...selectedStyles];
    if (isUsefulNote(optionalNote)) parts.push(optionalNote.trim());
    return parts.join(" | ");
  }, [selectedFocuses, selectedStyles, optionalNote]);

  function toggleFocus(focus: string) {
    setSelectedFocuses((prev) =>
      prev.includes(focus) ? (prev.length === 1 ? prev : prev.filter((f) => f !== focus)) : [...prev, focus]
    );
  }
  function toggleStyle(style: string) {
    setSelectedStyles((prev) => prev.includes(style) ? prev.filter((s) => s !== style) : [...prev, style]);
  }
  function toggleLock(index: number) {
    setLockedSlots((prev) => prev.map((l, i) => i === index ? !l : l));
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
    const slotLocks = fitLocks(lockedSlots, dailyQuestCount);

    // Locked slots = keep existing quest. Unlocked = ask AI.
    const lockedTitles = slotTexts
      .map((q, i) => slotLocks[i] ? q.trim() : "")
      .filter((q) => q.length > 0 && isSensibleQuestTitle(q));

    const unlockedCount = slotLocks.filter((l) => !l).length;

    try {
      let finalQuests: string[];

      if (unlockedCount === 0) {
        // All 4 locked — keep everything
        finalQuests = slotTexts.map((q) => q.trim());
        setAiMessage("All slots locked — challenges unchanged.");
      } else {
        // Generate only for unlocked slots
        const generated = await generateAiDailyQuestSuggestions({
          focus: composedFocus || focusString,
          styles: selectedStyles,
          note: optionalNote.trim() || undefined,
          userProvidedTitles: lockedTitles,  // let AI know what's already locked so it avoids duplicates
          count: unlockedCount,
          userName: profile.name || undefined,
        });

        // Merge: locked slots keep their value, unlocked get AI
        let aiIdx = 0;
        finalQuests = slotTexts.map((q, i) => {
          if (slotLocks[i]) return q.trim();
          return generated[aiIdx++] ?? q.trim();
        });

        const lockedCount = dailyQuestCount - unlockedCount;
        if (lockedCount > 0) {
          setAiMessage(`${lockedCount} quest${lockedCount > 1 ? "s" : ""} kept · ${unlockedCount} refreshed.`);
        } else {
          setAiMessage(backendOnline ? "Challenges generated for you." : "Using smart suggestions.");
        }
      }

      finalQuests = fitToCount(finalQuests, dailyQuestCount);
      setManualDailyChallenges(focusString, finalQuests.filter(Boolean));
      // Update the slot display to reflect generated quests
      setQuestEdits(finalQuests);
      Keyboard.dismiss();
    } catch {
      // Fallback: keep locked, use local for unlocked
      const slots = slotTexts.map((q, i) => slotLocks[i] ? q.trim() : "").filter(Boolean);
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
        <View style={styles.bgGlow1} /><View style={styles.bgGlow2} />

        <View style={styles.header}>
          <View>
            <ScreenHeader subtitle="Daily Challenges"/>
          </View>
          <View style={styles.headerRight}>
            {backendOnline !== null && (
              <View style={[styles.statusDot, { backgroundColor: backendOnline ? theme.success : theme.warning }]} />
            )}
            {streak.currentStreak > 0 && (
              <Text style={styles.streakText}>{streak.currentStreak}d ×{xpMultiplier.toFixed(1)}</Text>
            )}
          </View>
        </View>

        {showPenaltyPopup && penaltyActive && (
          <View style={styles.penaltyPopup}>
            <View style={styles.penaltyRow}>
              <Text style={styles.penaltyTitle}>Penalty Active</Text>
              <Pressable onPress={() => setShowPenaltyPopup(false)}>
                <Text style={styles.penaltyClose}>×</Text>
              </Pressable>
            </View>
            <Text style={styles.penaltyText}>Complete recovery tasks below to restore momentum.</Text>
          </View>
        )}

        <View style={[styles.panel, isCritical && styles.panelCritical]}>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>{penaltyActive ? "PENALTY CHALLENGES" : "DAILY CHALLENGES"}</Text>
            <View style={[styles.timeBox, isCritical && { borderColor: theme.danger }, isUrgent && !isCritical && { borderColor: theme.warning }]}>
              <Text style={[styles.timeValue, isCritical && { color: theme.danger }, isUrgent && !isCritical && { color: theme.warning }]}>
                {remainingHours}h {remainingMinutes}m
              </Text>
            </View>
          </View>

          {!penaltyActive && (
            <>
              {/* Focus chips */}
              <View style={styles.chipRow}>
                {FOCUS_OPTIONS.map((opt) => {
                  const active = selectedFocuses.includes(opt);
                  return (
                    <Pressable key={opt} onPress={() => toggleFocus(opt)} style={[styles.chip, active && styles.chipActive]}>
                      <View style={[styles.chipDot, { backgroundColor: FOCUS_COLORS[opt] }]} />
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
                    placeholder="Context note (e.g. 30 min · traveling)"
                    placeholderTextColor={theme.textDim}
                    style={styles.noteInput}
                  />
                </View>
              )}

              <View style={styles.divider} />

              {/* Count stepper + AI Suggest button inline */}
              <View style={styles.countRow}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={styles.countLabel}>CHALLENGES</Text>
                  <View style={styles.countStepper}>
                    <Pressable onPress={() => {
                      if (dailyQuestCount > 1) {
                        const next = dailyQuestCount - 1;
                        setDailyQuestCount(next);
                        setQuestEdits(q => fitToCount(q, next));
                        setLockedSlots(l => fitLocks(l, next));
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
                        setLockedSlots(l => fitLocks(l, next));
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
              <Text style={styles.slotsHint}>Hold a challenge to edit. Lock any item you want to keep.</Text>
              {Array.from({ length: dailyQuestCount }, (_, i) => i).map((i) => {
                const slotText = questEdits[i] ?? "";
                const slotLocked = lockedSlots[i] ?? false;
                const slotChallenge = dailyChallenges[i] ?? null;
                return (
                <View key={i} style={[styles.questSlot, { borderLeftColor: SLOT_COLORS[i % SLOT_COLORS.length] }, slotLocked && styles.questSlotLocked]}>
                  {editingSlot === i ? (
                    <TextInput
                      value={slotText}
                      onChangeText={(t) => setQuestEdits((prev) => { const next = [...prev]; next[i] = t; return next; })}
                      onSubmitEditing={() => saveSlotEdit(i)}
                      onBlur={() => saveSlotEdit(i)}
                      autoFocus
                      returnKeyType="done"
                      placeholder={`Quest ${i + 1} · leave blank for AI`}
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
                        {slotText || `Quest ${i + 1} · hold to edit`}
                      </Text>
                      <View style={styles.slotActions}>
                        {slotChallenge && (
                          <Pressable onPress={() => toggleDailyChallenge(slotChallenge.id)} style={[styles.slotCheck, slotChallenge.done && styles.slotCheckDone]}>
                            {slotChallenge.done && <Text style={styles.checkMark}>✓</Text>}
                          </Pressable>
                        )}
                        <Pressable onPress={() => toggleLock(i)} style={[styles.lockBtn, slotLocked && styles.lockBtnActive]}>
                          <Ionicons name={slotLocked ? "lock-closed" : "lock-open-outline"} size={14} color={slotLocked ? theme.cyan : theme.textMuted}/>
                        </Pressable>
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
              <Text style={styles.boardTitle}>{penaltyActive ? "RECOVERY MODE" : "PROGRESS"}</Text>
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
                  ? (penaltyQuestCompleted ? "✓ Penalty Complete" : "○ Penalty Incomplete")
                  : (dailyQuestCompleted ? "✓ All Challenges Done" : "○ Challenges In Progress")}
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
                  ? "✓ XP CLAIMED"
                  : penaltyActive ? "CLAIM PENALTY REWARD (20 XP)" : `CLAIM CHALLENGE REWARD (${Math.round(40 * xpMultiplier)} XP)`}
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
  container: { padding: 16, paddingBottom: 120 },
  bgGlow1: { position: "absolute", top: 40, left: -40, width: 200, height: 200, borderRadius: 100, backgroundColor: theme.glowSoft },
  bgGlow2: { position: "absolute", top: 300, right: -40, width: 200, height: 200, borderRadius: 100, backgroundColor: theme.purpleGlow },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  streakText: { color: "#fb923c", fontWeight: "800", fontSize: 13 },
  penaltyPopup: { backgroundColor: theme.mode === "dark" ? "rgba(127,29,29,0.92)" : "rgba(254,226,226,0.98)", borderWidth: 1, borderColor: theme.danger, borderRadius: 14, padding: 12, marginBottom: 12 },
  penaltyRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  penaltyTitle: { color: theme.danger, fontWeight: "900", fontSize: 15 },
  penaltyClose: { color: theme.danger, fontSize: 22, fontWeight: "800" },
  penaltyText: { color: theme.textSoft, fontSize: 13, lineHeight: 18 },
  panel: { backgroundColor: theme.panel, borderRadius: 20, borderWidth: 1.4, borderColor: theme.borderStrong, padding: 16, overflow: "hidden" },
  panelCritical: { borderColor: theme.danger },
  panelHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  panelTitle: { color: theme.cyanBright, fontSize: 12, fontWeight: "900", letterSpacing: 1.2 },
  timeBox: { borderWidth: 1, borderColor: theme.borderStrong, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  timeValue: { color: theme.text, fontSize: 14, fontWeight: "900" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 10 },
  chip: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: theme.chipBg, borderColor: theme.chipBorder, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  chipActive: { backgroundColor: theme.blue, borderColor: theme.blue },
  chipSecondary: { backgroundColor: theme.cyan, borderColor: theme.cyan },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { color: theme.text, fontWeight: "700", fontSize: 12 },
  chipTextActive: { color: "#fff" },
  filtersBox: { backgroundColor: theme.panelSoft, borderRadius: 12, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: theme.borderSoft },
  noteInput: { backgroundColor: theme.panelStrong, color: theme.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: theme.borderSoft, fontSize: 13, marginTop: 4 },
  divider: { height: 1, backgroundColor: theme.borderSoft, marginVertical: 10 },
  countRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  countLabel: { color: theme.cyan, fontWeight: "800", fontSize: 11, letterSpacing: 1.2 },
  countStepper: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: theme.chipBg, borderRadius: 999, paddingHorizontal: 4, paddingVertical: 2, borderWidth: 1, borderColor: theme.chipBorder },
  countBtn: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  countBtnText: { color: theme.text, fontSize: 20, fontWeight: "900", lineHeight: 24 },
  countNum: { color: theme.text, fontWeight: "900", fontSize: 16, minWidth: 20, textAlign: "center" },
  slotsHint: { color: theme.textDim, fontSize: 11, marginBottom: 8, fontStyle: "italic" },
  questSlot: { borderLeftWidth: 3, borderRadius: 10, marginBottom: 8, backgroundColor: theme.panelStrong, borderWidth: 1, borderColor: theme.borderSoft, overflow: "hidden" },
  questSlotLocked: { borderColor: theme.cyan, backgroundColor: (theme.mode as string) === "light" ? "rgba(2,132,199,0.04)" : "rgba(103,232,249,0.06)" },
  slotPressable: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 11, gap: 8 },
  slotText: { flex: 1, color: theme.text, fontSize: 14, lineHeight: 20 },
  slotPlaceholder: { color: theme.textDim, fontStyle: "italic" },
  slotInput: { color: theme.text, fontSize: 14, paddingHorizontal: 12, paddingVertical: 11, flex: 1 },
  slotActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  slotCheck: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: theme.blue, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  slotCheckDone: { backgroundColor: theme.success, borderColor: theme.success },
  checkMark: { color: "#fff", fontSize: 12, fontWeight: "900" },
  lockBtn: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: theme.chipBg, borderWidth: 1, borderColor: theme.chipBorder },
  lockBtnActive: { backgroundColor: (theme.mode as string) === "light" ? "rgba(2,132,199,0.12)" : "rgba(103,232,249,0.12)", borderColor: theme.cyan },
  lockBtnText: { fontSize: 13 },
  aiMsg: { color: theme.textMuted, fontSize: 12, marginBottom: 8, textAlign: "center" },
  generateBtn: { backgroundColor: theme.blue, borderRadius: 12, paddingVertical: 13, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  generateBtnInline: { backgroundColor: theme.blue, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, alignItems: "center", justifyContent: "center" },
  generateBtnText: { color: "#fff", fontWeight: "900", fontSize: 14 },
  boardWrap: { marginTop: 14, borderTopWidth: 1, borderTopColor: theme.borderSoft, paddingTop: 12 },
  boardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  boardTitle: { color: theme.textMuted, fontSize: 11, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  boardProgress: { color: theme.cyan, fontWeight: "900", fontSize: 14 },
  penaltyItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: theme.borderSoft },
  miniCheck: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: theme.danger, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  miniCheckDone: { backgroundColor: theme.success, borderColor: theme.success },
  miniCheckMark: { color: "#fff", fontSize: 12, fontWeight: "900" },
  penaltyItemText: { flex: 1, color: theme.textSoft, fontSize: 14 },
  penaltyItemDone: { textDecorationLine: "line-through", color: theme.textDim },
  statusRow: { marginTop: 8, marginBottom: 10, alignItems: "center" },
  statusGood: { color: theme.success, fontWeight: "800", fontSize: 14 },
  statusBad: { color: theme.textMuted, fontWeight: "700", fontSize: 14 },
  claimBtn: { backgroundColor: theme.blue, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  claimBtnDone: { backgroundColor: theme.success },
  claimBtnDisabled: { opacity: 0.45 },
  claimBtnText: { color: "#fff", fontWeight: "900", fontSize: 13 },
});
