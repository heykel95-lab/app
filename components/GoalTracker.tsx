import React, { useEffect, useRef, useState } from "react";
import { Alert, Animated, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSystemTheme } from "../hooks/use-system-theme";
import { useGameStore } from "../stores/game-store";

const GOAL_COLORS = [
  { key: "cyan", hex: "#38bdf8" },
  { key: "violet", hex: "#8b5cf6" },
  { key: "green", hex: "#22c55e" },
  { key: "coral", hex: "#fb7185" },
  { key: "amber", hex: "#f59e0b" },
  { key: "indigo", hex: "#6366f1" },
];

const MONTH_STEPS = 21;
const DAY_MS = 24 * 60 * 60 * 1000;

type GoalLike = {
  id: number;
  title: string;
  totalTriangles: number;
  filledTriangles: number;
  color: string;
  createdAt: number;
  completedAt: number | null;
  terminatedAt?: number | null;
  tapHistory?: number[];
  monthStart?: number;
  monthEnd?: number;
  monthlyTarget?: number;
};

function getMonthStart(goal: GoalLike) {
  const date = new Date(goal.monthStart ?? goal.createdAt);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function getMonthEnd(goal: GoalLike) {
  return goal.monthEnd ?? getMonthStart(goal) + 30 * DAY_MS;
}

function formatShortDate(timestamp: number) {
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function daysLeft(goal: GoalLike) {
  return Math.max(0, Math.ceil((getMonthEnd(goal) - Date.now()) / DAY_MS));
}

function isClosed(goal: GoalLike) {
  return !!goal.completedAt || !!goal.terminatedAt || Date.now() > getMonthEnd(goal);
}

function TriGrid({ filled, total = MONTH_STEPS, color, size = 11 }: {
  filled: number;
  total?: number;
  color: string;
  size?: number;
}) {
  const rows: boolean[][] = [];
  let n = 0;
  let r = 0;
  while (n < total) {
    const count = Math.min(r + 1, total - n);
    const row: boolean[] = [];
    for (let i = 0; i < count; i += 1) {
      row.push(n < filled);
      n += 1;
    }
    rows.push(row);
    r += 1;
  }
  return (
    <View style={{ alignItems: "center", gap: 2 }}>
      {rows.map((row, ri) => (
        <View key={ri} style={{ flexDirection: "row", gap: 2 }}>
          {row.map((on, ti) => (
            <View
              key={ti}
              style={{
                width: 0,
                height: 0,
                borderLeftWidth: size / 2,
                borderRightWidth: size / 2,
                borderBottomWidth: size * 0.86,
                borderLeftColor: "transparent",
                borderRightColor: "transparent",
                borderBottomColor: on ? color : `${color}22`,
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function AuraLevelUpToast({ level, visible, onDone }: { level: number; visible: boolean; onDone: () => void }) {
  const theme = useSystemTheme();
  const auraColors = ["#4a6080", "#38bdf8", "#4ade80", "#facc15", "#f97316", "#a78bfa"];
  const auraNames = ["Dormant", "Awakened", "Charged", "Golden", "Blazing", "Transcendent"];
  const slide = useRef(new Animated.Value(-80)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    slide.setValue(-80);
    fade.setValue(0);
    Animated.sequence([
      Animated.parallel([
        Animated.spring(slide, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 200 }),
        Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]),
      Animated.delay(2200),
      Animated.timing(fade, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => onDone());
  }, [fade, onDone, slide, visible]);

  if (!visible) return null;
  const color = auraColors[Math.min(level, 5)];
  return (
    <Animated.View style={[st(theme).toast, { backgroundColor: `${color}22`, borderColor: color, opacity: fade, transform: [{ translateY: slide }] }]}>
      <Ionicons name="sparkles-outline" size={20} color={color} />
      <View>
        <Text style={[st(theme).toastTitle, { color }]}>AURA LEVEL {level}</Text>
        <Text style={st(theme).toastText}>{auraNames[Math.min(level, 5)]} aura unlocked</Text>
      </View>
    </Animated.View>
  );
}

export default function GoalTracker() {
  const theme = useSystemTheme();
  const store = useGameStore();
  const goals = (store.goals ?? []) as GoalLike[];
  const auraLevel = store.auraLevel ?? 0;
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [prevAura, setPrevAura] = useState(auraLevel);
  const [showAuraUp, setShowAuraUp] = useState(false);
  const styles = st(theme);

  useEffect(() => {
    if (auraLevel > prevAura) setShowAuraUp(true);
    setPrevAura(auraLevel);
  }, [auraLevel, prevAura]);

  const activeGoals = goals.filter((goal) => !isClosed(goal));
  const closedGoals = goals.filter((goal) => isClosed(goal));
  const completedCount = goals.filter((goal) => !!goal.completedAt).length;
  const activeFilled = activeGoals.reduce((sum, goal) => sum + Math.min(goal.filledTriangles ?? 0, goal.monthlyTarget ?? MONTH_STEPS), 0);
  const activeTarget = activeGoals.reduce((sum, goal) => sum + (goal.monthlyTarget ?? MONTH_STEPS), 0);
  const activePct = activeTarget > 0 ? Math.min(1, activeFilled / activeTarget) : 0;
  const nearestGoal = activeGoals.reduce<GoalLike | null>((nearest, goal) => {
    if (!nearest) return goal;
    return getMonthEnd(goal) < getMonthEnd(nearest) ? goal : nearest;
  }, null);

  function handleAdd() {
    const nextTitle = title.trim();
    if (!nextTitle) return;
    store.addGoal(nextTitle, MONTH_STEPS, color.hex);
    setTitle("");
    setColor(GOAL_COLORS[0]);
    setShowAdd(false);
  }

  function showOptions(goal: GoalLike) {
    Alert.alert(goal.title, "Choose an action", [
      { text: "Cancel", style: "cancel" },
      ...(!isClosed(goal) ? [{
        text: "End Month",
        onPress: () => Alert.alert("End this month?", "The goal will move to the history list.", [
          { text: "Cancel", style: "cancel" as const },
          { text: "End Month", onPress: () => store.terminateGoal(goal.id) },
        ]),
      }] : []),
      {
        text: "Delete",
        style: "destructive" as const,
        onPress: () => Alert.alert("Delete goal?", `Delete "${goal.title}"?`, [
          { text: "Cancel", style: "cancel" as const },
          { text: "Delete", style: "destructive" as const, onPress: () => store.deleteGoal(goal.id) },
        ]),
      },
    ]);
  }

  function renderGoal(goal: GoalLike, closed = false) {
    const target = goal.monthlyTarget ?? MONTH_STEPS;
    const filled = Math.min(goal.filledTriangles ?? 0, target);
    const pct = Math.min(1, filled / target);
    const end = getMonthEnd(goal);
    const dateLabel = `${formatShortDate(getMonthStart(goal))} - ${formatShortDate(end)}`;
    const complete = !!goal.completedAt || filled >= target;
    const accent = closed ? (complete ? theme.success : theme.textMuted) : goal.color;

    return (
      <Pressable
        key={goal.id}
        onPress={() => !closed && store.tapGoal(goal.id)}
        onLongPress={() => showOptions(goal)}
        style={[styles.goalCard, closed && styles.goalCardClosed, { borderLeftColor: accent }]}
      >
        <View style={styles.triangleBox}>
          <TriGrid filled={filled} total={target} color={accent} size={10} />
          <Text style={[styles.goalCount, { color: accent }]}>{filled}/{target}</Text>
        </View>

        <View style={styles.goalBody}>
          <View style={styles.goalTopLine}>
            <Text style={styles.goalTitle} numberOfLines={2}>{goal.title}</Text>
            <View style={[styles.statusPill, { borderColor: `${accent}55`, backgroundColor: `${accent}14` }]}>
              <Text style={[styles.statusText, { color: accent }]}>
                {closed ? (complete ? "Done" : "Ended") : `${daysLeft(goal)}d`}
              </Text>
            </View>
          </View>
          <Text style={styles.goalDates}>{dateLabel}</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${pct * 100}%` as any, backgroundColor: accent }]} />
          </View>
          <Text style={styles.goalHint}>
            {closed ? "Hold for options" : "Tap to fill one cell. Hold for options."}
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.wrap}>
      <AuraLevelUpToast level={auraLevel} visible={showAuraUp} onDone={() => setShowAuraUp(false)} />

      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>ACTIVE MONTHLY GOALS</Text>
          <Text style={styles.headerSub}>The unfinished goals currently running this month.</Text>
        </View>
        <Pressable onPress={() => setShowAdd(true)} style={styles.addButton}>
          <Ionicons name="add" size={18} color={theme.cyan} />
          <Text style={styles.addButtonText}>Goal</Text>
        </Pressable>
      </View>

      <View style={styles.overviewCard}>
        <View style={styles.overviewTop}>
          <View>
            <Text style={styles.overviewLabel}>Running Now</Text>
            <Text style={styles.overviewTitle}>
              {activeGoals.length === 0 ? "No active monthly goals" : `${activeGoals.length} active goal${activeGoals.length === 1 ? "" : "s"}`}
            </Text>
          </View>
          <View style={styles.overviewBadge}>
            <Text style={styles.overviewBadgeValue}>{activeFilled}/{activeTarget || 21}</Text>
            <Text style={styles.overviewBadgeLabel}>cells</Text>
          </View>
        </View>
        <View style={styles.overviewTrack}>
          <View style={[styles.overviewFill, { width: `${activePct * 100}%` as any }]} />
        </View>
        <View style={styles.overviewMetaRow}>
          <View style={styles.overviewMeta}>
            <Ionicons name="time-outline" size={14} color={theme.textMuted} />
            <Text style={styles.overviewMetaText}>
              {nearestGoal ? `${daysLeft(nearestGoal)} days left: ${nearestGoal.title}` : "Start one goal for this month"}
            </Text>
          </View>
        </View>
        {activeGoals.length > 0 && (
          <View style={styles.activeStrip}>
            {activeGoals.slice(0, 3).map((goal) => {
              const target = goal.monthlyTarget ?? MONTH_STEPS;
              const filled = Math.min(goal.filledTriangles ?? 0, target);
              return (
                <View key={goal.id} style={styles.activePill}>
                  <View style={[styles.activeDot, { backgroundColor: goal.color }]} />
                  <Text style={styles.activePillText} numberOfLines={1}>{goal.title}</Text>
                  <Text style={styles.activePillCount}>{filled}/{target}</Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{activeGoals.length}</Text>
          <Text style={styles.summaryLabel}>Active</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>21</Text>
          <Text style={styles.summaryLabel}>Cells</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{completedCount}</Text>
          <Text style={styles.summaryLabel}>Completed</Text>
        </View>
      </View>

      {goals.length === 0 ? (
        <Pressable onPress={() => setShowAdd(true)} style={styles.empty}>
          <View style={styles.emptyIcon}><Ionicons name="flag-outline" size={22} color={theme.textMuted} /></View>
          <Text style={styles.emptyTitle}>Start a monthly goal</Text>
          <Text style={styles.emptySub}>Pick one pursuit and give it a clean 30-day run.</Text>
        </Pressable>
      ) : (
        <>
          {activeGoals.length > 0 && <View style={styles.goalList}>{activeGoals.map((goal) => renderGoal(goal))}</View>}
          {closedGoals.length > 0 && (
            <View style={styles.historyBlock}>
              <Text style={styles.sectionLabel}>Goal History</Text>
              <View style={styles.goalList}>{closedGoals.map((goal) => renderGoal(goal, true))}</View>
            </View>
          )}
        </>
      )}

      <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <Pressable style={styles.overlay} onPress={() => setShowAdd(false)} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.sheetTitle}>New Monthly Goal</Text>
          <Text style={styles.label}>Goal Name</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Run 5km without stopping"
            placeholderTextColor={theme.textDim}
            style={styles.input}
            autoFocus
            returnKeyType="done"
          />

          <Text style={styles.label}>Accent</Text>
          <View style={styles.colorRow}>
            {GOAL_COLORS.map((goalColor) => (
              <Pressable
                key={goalColor.key}
                onPress={() => setColor(goalColor)}
                style={[styles.colorDot, { backgroundColor: goalColor.hex }, color.key === goalColor.key && styles.colorDotActive]}
              />
            ))}
          </View>

          <View style={styles.preview}>
            <TriGrid filled={0} total={MONTH_STEPS} color={color.hex} size={14} />
            <Text style={styles.previewText}>30 days · 21 progress cells · one monthly cycle</Text>
          </View>

          <Pressable onPress={handleAdd} style={[styles.createButton, { backgroundColor: color.hex }]}>
            <Text style={styles.createText}>Create Goal</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const st = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  wrap: { marginTop: 4 },
  toast: {
    position: "absolute",
    top: 0,
    left: 16,
    right: 16,
    zIndex: 999,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  toastTitle: { fontWeight: "900", fontSize: 14 },
  toastText: { color: theme.text, fontSize: 12, opacity: 0.8 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 14, marginBottom: 12 },
  headerTitle: { color: theme.cyan, fontSize: 11, fontWeight: "900", letterSpacing: 1.5 },
  headerSub: { color: theme.textDim, fontSize: 11, lineHeight: 16, marginTop: 2 },
  addButton: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: theme.chipBg, borderWidth: 1, borderColor: theme.chipBorder, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  addButtonText: { color: theme.cyan, fontWeight: "800", fontSize: 13 },
  overviewCard: { backgroundColor: theme.panelStrong, borderRadius: 18, borderWidth: 1, borderColor: theme.borderStrong, padding: 14, marginBottom: 12 },
  overviewTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 12 },
  overviewLabel: { color: theme.cyan, fontSize: 9, fontWeight: "900", letterSpacing: 1.6, textTransform: "uppercase", marginBottom: 4 },
  overviewTitle: { color: theme.text, fontSize: 18, fontWeight: "900" },
  overviewBadge: { minWidth: 70, alignItems: "center", borderRadius: 14, borderWidth: 1, borderColor: theme.chipBorder, backgroundColor: theme.chipBg, paddingVertical: 8, paddingHorizontal: 10 },
  overviewBadgeValue: { color: theme.text, fontSize: 14, fontWeight: "900" },
  overviewBadgeLabel: { color: theme.textDim, fontSize: 9, fontWeight: "800", textTransform: "uppercase", marginTop: 1 },
  overviewTrack: { height: 7, borderRadius: 999, overflow: "hidden", backgroundColor: theme.borderSoft, marginBottom: 10 },
  overviewFill: { height: "100%", borderRadius: 999, backgroundColor: theme.cyan },
  overviewMetaRow: { marginBottom: 10 },
  overviewMeta: { flexDirection: "row", alignItems: "center", gap: 6 },
  overviewMetaText: { color: theme.textMuted, fontSize: 12, flex: 1 },
  activeStrip: { gap: 7 },
  activePill: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 12, borderWidth: 1, borderColor: theme.borderSoft, backgroundColor: theme.panelSoft, paddingHorizontal: 10, paddingVertical: 8 },
  activeDot: { width: 8, height: 8, borderRadius: 4 },
  activePillText: { color: theme.text, fontSize: 12, fontWeight: "800", flex: 1 },
  activePillCount: { color: theme.textMuted, fontSize: 11, fontWeight: "900" },
  summary: { flexDirection: "row", alignItems: "center", backgroundColor: theme.panelSoft, borderRadius: 16, borderWidth: 1, borderColor: theme.borderSoft, paddingVertical: 14, marginBottom: 12 },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryDivider: { width: 1, height: 28, backgroundColor: theme.borderSoft },
  summaryValue: { color: theme.text, fontSize: 20, fontWeight: "900" },
  summaryLabel: { color: theme.textDim, fontSize: 10, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginTop: 2 },
  empty: { backgroundColor: theme.panelSoft, borderRadius: 16, borderWidth: 1, borderColor: theme.borderSoft, padding: 28, alignItems: "center" },
  emptyIcon: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: theme.borderStrong, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  emptyTitle: { color: theme.text, fontWeight: "800", fontSize: 16, marginBottom: 4 },
  emptySub: { color: theme.textDim, fontSize: 13, textAlign: "center" },
  goalList: { gap: 10 },
  historyBlock: { marginTop: 16 },
  sectionLabel: { color: theme.textDim, fontSize: 10, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 8 },
  goalCard: { flexDirection: "row", backgroundColor: theme.panelStrong, borderRadius: 16, borderWidth: 1, borderColor: theme.borderSoft, borderLeftWidth: 4, padding: 14, gap: 14, alignItems: "flex-start" },
  goalCardClosed: { opacity: 0.72 },
  triangleBox: { paddingTop: 4, minWidth: 58, alignItems: "center", gap: 6 },
  goalCount: { fontSize: 10, fontWeight: "900" },
  goalBody: { flex: 1 },
  goalTopLine: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 4 },
  goalTitle: { flex: 1, color: theme.text, fontSize: 15, fontWeight: "800", lineHeight: 20 },
  statusPill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 10, fontWeight: "900" },
  goalDates: { color: theme.textDim, fontSize: 11, marginBottom: 8 },
  progressTrack: { height: 7, backgroundColor: theme.borderSoft, borderRadius: 999, overflow: "hidden", marginBottom: 7 },
  progressFill: { height: "100%", borderRadius: 999 },
  goalHint: { color: theme.textDim, fontSize: 11 },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)" },
  sheet: { backgroundColor: theme.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 48, borderTopWidth: 1, borderColor: theme.borderStrong },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.borderStrong, alignSelf: "center", marginBottom: 20 },
  sheetTitle: { color: theme.text, fontSize: 22, fontWeight: "900", marginBottom: 20 },
  label: { color: theme.cyan, fontWeight: "800", fontSize: 11, letterSpacing: 1.2, marginBottom: 10, textTransform: "uppercase" },
  input: { backgroundColor: theme.panelStrong, color: theme.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, borderWidth: 1, borderColor: theme.borderStrong, marginBottom: 18, fontSize: 15 },
  colorRow: { flexDirection: "row", gap: 12, marginBottom: 18 },
  colorDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  colorDotActive: { borderWidth: 3, borderColor: theme.text },
  preview: { alignItems: "center", backgroundColor: theme.panelSoft, borderRadius: 16, padding: 20, marginBottom: 18, gap: 10, borderWidth: 1, borderColor: theme.borderSoft },
  previewText: { color: theme.textMuted, fontWeight: "700", fontSize: 11, textAlign: "center" },
  createButton: { borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  createText: { color: "#fff", fontWeight: "900", fontSize: 16 },
});
