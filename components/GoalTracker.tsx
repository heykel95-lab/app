import React, { useEffect, useRef, useState } from "react";
import { Alert, Animated, Easing, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSystemTheme } from "../hooks/use-system-theme";
import { useGameStore } from "../stores/game-store";

const GOAL_COLORS = [
  { key:"cyan",   hex:"#38bdf8" }, { key:"purple", hex:"#a78bfa" },
  { key:"green",  hex:"#4ade80" }, { key:"orange", hex:"#fb923c" },
  { key:"pink",   hex:"#f472b6" }, { key:"yellow", hex:"#facc15" },
];
const TIERS = [
  { label:"Sprint",  n:6  }, { label:"Grind",   n:10 },
  { label:"Master",  n:15 }, { label:"Radiant",  n:21 },
];
const TIER_LABELS: Record<number, string> = { 6:"Sprint", 10:"Grind", 15:"Master", 21:"Radiant" };
function getTierLabel(n: number) { return TIER_LABELS[Math.min(n, 21)] ?? `T${n}`; }

// ── Small individual triangle grid ────────────────────────────────────────────
function TriGrid({ filled, total, color, size = 11 }: {
  filled: number; total: number; color: string; size?: number;
}) {
  const rows: boolean[][] = [];
  let n = 0, r = 0;
  while (n < total) {
    const cnt = Math.min(r + 1, total - n);
    const row: boolean[] = [];
    for (let i = 0; i < cnt; i++) { row.push(n < filled); n++; }
    rows.push(row); r++;
  }
  return (
    <View style={{ alignItems: "center", gap: 2 }}>
      {rows.map((row, ri) => (
        <View key={ri} style={{ flexDirection: "row", gap: 2 }}>
          {row.map((on, ti) => (
            <View key={ti} style={{
              width: 0, height: 0,
              borderLeftWidth: size / 2, borderRightWidth: size / 2,
              borderBottomWidth: size * 0.86,
              borderLeftColor: "transparent", borderRightColor: "transparent",
              borderBottomColor: on ? color : `${color}20`,
            }} />
          ))}
        </View>
      ))}
    </View>
  );
}

// ── Tap-Ordered Master Triangle ───────────────────────────────────────────────
function TimelineTriangle({ goals }: { goals: any[] }) {
  const theme = useSystemTheme();
  const ACT_TOTAL = 21;
  const SIZE = 14;
  const GAP = 3;
  const [viewingMonth, setViewingMonth] = useState<number | null>(null); // null = current
  const [showPct, setShowPct] = useState(false);

  type TapEntry = { goalId: number; color: string; ts: number };
  const allTaps: TapEntry[] = [];
  goals.forEach((g) => {
    const color = g.terminatedAt ? theme.success : g.color;
    (g.tapHistory ?? []).forEach((ts: number) => {
      allTaps.push({ goalId: g.id, color, ts });
    });
  });
  allTaps.sort((a, b) => a.ts - b.ts);

  if (allTaps.length === 0) {
    if (goals.length === 0) return null;
    return (
      <View style={{ marginVertical: 14, backgroundColor: theme.panelSoft, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: theme.borderSoft, alignItems: "center" }}>
        <Text style={{ color: theme.cyan, fontSize: 11, fontWeight: "900", letterSpacing: 1.4, marginBottom: 8, textTransform: "uppercase" }}>PROGRESS MAP · MONTH 1</Text>
        <Text style={{ color: theme.textDim, fontSize: 12 }}>Tap goals below to start filling the triangle</Text>
      </View>
    );
  }

  const completedMonths = Math.floor(allTaps.length / ACT_TOTAL);
  const currentMonth = completedMonths + 1;

  // Which month are we viewing?
  const displayMonth = viewingMonth ?? currentMonth;
  const isCurrentMonth = displayMonth === currentMonth;

  // Get taps for displayed month
  let displayTaps: TapEntry[];
  let displayFilled: number;
  if (isCurrentMonth) {
    const currentActFilled = allTaps.length % ACT_TOTAL;
    displayFilled = currentActFilled === 0 && allTaps.length > 0 ? ACT_TOTAL : currentActFilled;
    displayTaps = allTaps.slice(completedMonths * ACT_TOTAL, completedMonths * ACT_TOTAL + displayFilled);
  } else {
    const mIdx = displayMonth - 1;
    displayTaps = allTaps.slice(mIdx * ACT_TOTAL, (mIdx + 1) * ACT_TOTAL);
    displayFilled = displayTaps.length;
  }

  const pct = Math.round((displayFilled / ACT_TOTAL) * 100);

  // Build triangle
  const rowSizes = [1, 2, 3, 4, 5, 6];
  const grid: (TapEntry | null)[][] = [];
  let tapIdx = 0;
  for (const rowSize of rowSizes) {
    const row: (TapEntry | null)[] = [];
    for (let c = 0; c < rowSize; c++) {
      row.push(tapIdx < displayTaps.length ? displayTaps[tapIdx++] : null);
    }
    grid.push(row);
  }

  // Legend
  const seenGoals = new Map<number, { color: string; title: string; count: number }>();
  displayTaps.forEach((t) => {
    const g = goals.find((goal: any) => goal.id === t.goalId);
    if (!g) return;
    if (!seenGoals.has(t.goalId)) seenGoals.set(t.goalId, { color: t.color, title: g.title, count: 0 });
    seenGoals.get(t.goalId)!.count++;
  });

  // Month history
  const monthHistory = Array.from({ length: completedMonths }, (_, i) => {
    const monthTaps = allTaps.slice(i * ACT_TOTAL, (i + 1) * ACT_TOTAL);
    const colorCount = new Map<string, number>();
    monthTaps.forEach((t: TapEntry) => colorCount.set(t.color, (colorCount.get(t.color) ?? 0) + 1));
    let domColor = theme.cyan; let maxC = 0;
    colorCount.forEach((count, color) => { if (count > maxC) { maxC = count; domColor = color; } });
    return { month: i + 1, color: domColor };
  });

  return (
    <View style={{ marginVertical: 14, backgroundColor: theme.panelSoft, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: theme.borderSoft }}>
      {/* Header row */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <Text style={{ color: theme.cyan, fontSize: 11, fontWeight: "900", letterSpacing: 1.4, textTransform: "uppercase" }}>
          PROGRESS MAP · {viewingMonth ? `MONTH ${displayMonth}` : `MONTH ${currentMonth}`}
          {!isCurrentMonth ? " (history)" : ""}
        </Text>
        {/* Toggle: triangle ↔ percentage */}
        <Pressable onPress={() => setShowPct(p => !p)}
          style={{ backgroundColor: theme.chipBg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: theme.borderSoft }}>
          <Text style={{ color: theme.cyan, fontSize: 11, fontWeight: "800" }}>
            {showPct ? "△ Triangle" : `${pct}%`}
          </Text>
        </Pressable>
      </View>

      <Text style={{ color: theme.textDim, fontSize: 12, marginBottom: 14 }}>
        {displayFilled}/{ACT_TOTAL} cells filled{!isCurrentMonth ? ` · completed month` : ` · ${completedMonths} month${completedMonths === 1 ? "" : "s"} complete`}
      </Text>

      {showPct ? (
        /* Percentage view */
        <View style={{ gap: 10, marginBottom: 8 }}>
          {/* Overall month bar */}
          <View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
              <Text style={{ color: theme.textMuted, fontSize: 10, fontWeight: "800" }}>MONTH {displayMonth}</Text>
              <Text style={{ color: theme.cyan, fontSize: 11, fontWeight: "900" }}>{pct}%</Text>
            </View>
            <View style={{ height: 8, backgroundColor: theme.borderSoft, borderRadius: 4 }}>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.cyan, width: `${pct}%` as any }}/>
            </View>
          </View>
          {/* Per-goal bars */}
          {[...seenGoals.entries()].map(([id, entry]) => {
            const g = goals.find((x: any) => x.id === id);
            const totalTaps = (g?.tapHistory ?? []).length;
            const overallPct = Math.min(100, Math.round((totalTaps / Math.max(g?.totalTriangles ?? 21, 1)) * 100));
            const thisPct = Math.min(100, Math.round((entry.count / ACT_TOTAL) * 100));
            return (
              <View key={id}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 3 }}>
                  <Text style={{ color: entry.color, fontSize: 10, fontWeight: "800" }} numberOfLines={1}>{entry.title}</Text>
                  <Text style={{ color: entry.color, fontSize: 10, fontWeight: "700" }}>{thisPct}% · {overallPct}% total</Text>
                </View>
                <View style={{ height: 6, backgroundColor: theme.borderSoft, borderRadius: 3 }}>
                  <View style={{ position: "absolute", height: 6, borderRadius: 3, backgroundColor: entry.color, opacity: 0.25, width: `${overallPct}%` as any }}/>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: entry.color, width: `${thisPct}%` as any }}/>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        /* Triangle view */
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 16, marginBottom: 8 }}>
          <View style={{ alignItems: "center", gap: GAP }}>
            {grid.map((row, ri) => (
              <View key={ri} style={{ flexDirection: "row", gap: GAP }}>
                {row.map((cell, ci) => (
                  <View key={ci} style={{
                    width: 0, height: 0,
                    borderLeftWidth: SIZE / 2, borderRightWidth: SIZE / 2,
                    borderBottomWidth: SIZE * 0.86,
                    borderLeftColor: "transparent", borderRightColor: "transparent",
                    borderBottomColor: cell ? cell.color : theme.borderSoft,
                  }} />
                ))}
              </View>
            ))}
          </View>
          <View style={{ gap: 7, flex: 1 }}>
            <Text style={{ color: theme.textMuted, fontSize: 9, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginBottom: 2 }}>THIS MONTH</Text>
            {[...seenGoals.entries()].map(([id, entry]) => (
              <View key={id} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: entry.color }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: entry.color, fontSize: 10, fontWeight: "800", lineHeight: 13 }} numberOfLines={1}>
                    {entry.title.split(" ").slice(0, 3).join(" ")}
                  </Text>
                  <Text style={{ color: theme.textDim, fontSize: 9 }}>{entry.count} tap{entry.count !== 1 ? "s" : ""}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Month history strip — tap to browse */}
      <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: theme.borderSoft, paddingTop: 10 }}>
        <Text style={{ color: theme.textMuted, fontSize: 9, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>
          MONTH HISTORY {monthHistory.length > 0 ? "· tap to view" : ""}
        </Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {monthHistory.map(({ month, color }) => {
            const isSelected = viewingMonth === month;
            return (
              <Pressable key={month} onPress={() => setViewingMonth(isSelected ? null : month)}
                style={{ alignItems: "center", gap: 3 }}>
                <View style={{
                  width: 30, height: 30, borderRadius: 8,
                  backgroundColor: isSelected ? color + "55" : color + "22",
                  borderWidth: isSelected ? 2 : 1.5,
                  borderColor: color,
                  alignItems: "center", justifyContent: "center",
                }}>
                  <Text style={{ color, fontSize: 9, fontWeight: "900" }}>✓</Text>
                </View>
                <Text style={{ color: isSelected ? color : theme.textDim, fontSize: 8, fontWeight: "700" }}>M{month}</Text>
              </Pressable>
            );
          })}
          {/* Current month dot */}
          <Pressable onPress={() => setViewingMonth(null)} style={{ alignItems: "center", gap: 3 }}>
            <View style={{
              width: 30, height: 30, borderRadius: 8,
              borderWidth: viewingMonth === null ? 2 : 1.5,
              borderColor: theme.cyan,
              backgroundColor: viewingMonth === null ? theme.cyan + "22" : "transparent",
              alignItems: "center", justifyContent: "center",
            }}>
              <Text style={{ color: theme.cyan, fontSize: 8, fontWeight: "900" }}>
                {Math.round((displayFilled / ACT_TOTAL) * 100)}%
              </Text>
            </View>
            <Text style={{ color: viewingMonth === null ? theme.cyan : theme.textDim, fontSize: 8, fontWeight: "800" }}>M{currentMonth}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}


// ── Aura level-up toast ──────────────────────────────────────────────────────
function AuraLevelUpToast({ level, visible, onDone }: { level: number; visible: boolean; onDone: () => void }) {
  const theme = useSystemTheme();
  const AURA_COLORS = ["#4a6080","#38bdf8","#4ade80","#facc15","#f97316","#a78bfa"];
  const AURA_NAMES  = ["Dormant","Awakened","Charged","Golden","Blazing","Transcendent"];
  const slide = useRef(new Animated.Value(-80)).current;
  const fade  = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    slide.setValue(-80); fade.setValue(0);
    Animated.sequence([
      Animated.parallel([
        Animated.spring(slide, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 200 }),
        Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]),
      Animated.delay(2200),
      Animated.timing(fade, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => onDone());
  }, [visible]);
  if (!visible) return null;
  const col = AURA_COLORS[Math.min(level, 5)];
  return (
    <Animated.View style={{
      position: "absolute", top: 0, left: 16, right: 16, zIndex: 999,
      borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 16, paddingVertical: 10,
      flexDirection: "row", alignItems: "center", gap: 10,
      backgroundColor: col + "22", borderColor: col,
      opacity: fade, transform: [{ translateY: slide }],
    }}>
      <Text style={{ fontSize: 20 }}>✨</Text>
      <View>
        <Text style={{ color: col, fontWeight: "900", fontSize: 14 }}>AURA LEVEL {level}!</Text>
        <Text style={{ color: "#fff", fontSize: 12, opacity: 0.8 }}>{AURA_NAMES[Math.min(level, 5)]} Aura Unlocked</Text>
      </View>
    </Animated.View>
  );
}

// ── Main GoalTracker ──────────────────────────────────────────────────────────
export default function GoalTracker() {
  const theme = useSystemTheme();
  const store = useGameStore();
  const goals        = store.goals ?? [];
  const auraLevel    = store.auraLevel ?? 0;
  const addGoal      = store.addGoal;
  const tapGoal      = store.tapGoal;
  const deleteGoal   = store.deleteGoal;
  const terminateGoal = store.terminateGoal ?? ((_id: number) => {});
  const [showAdd, setShowAdd]   = useState(false);
  const [title, setTitle]       = useState("");
  const [tier, setTier]         = useState(TIERS[0]);
  const [color, setColor]       = useState(GOAL_COLORS[0]);
  const [prevAura, setPrevAura] = useState(auraLevel);
  const [showAuraUp, setShowAuraUp] = useState(false);
  const s = st(theme);

  // Detect aura level up
  useEffect(() => {
    if (auraLevel > prevAura) { setShowAuraUp(true); }
    setPrevAura(auraLevel);
  }, [auraLevel]);

  const activeGoals = goals.filter(g => !g.terminatedAt);
  const doneGoals   = goals.filter(g => !!g.terminatedAt);

  function handleAdd() {
    const t = title.trim();
    if (!t) return;
    addGoal(t, tier.n, color.hex);
    setTitle(""); setTier(TIERS[0]); setColor(GOAL_COLORS[0]); setShowAdd(false);
  }

  function showOptions(goal: any) {
    Alert.alert(goal.title, "Choose:", [
      { text: "Cancel", style: "cancel" },
      ...(!goal.terminatedAt ? [{
        text: "✓ Mark as Done",
        onPress: () => Alert.alert("Mark Done?", "Goal will move to Completed.", [
          { text: "Cancel", style: "cancel" as const },
          { text: "Mark Done", onPress: () => terminateGoal(goal.id) },
        ]),
      }] : []),
      { text: "🗑 Delete", style: "destructive" as const, onPress: () =>
          Alert.alert("Delete?", `Delete "${goal.title}"?`, [
            { text: "Cancel", style: "cancel" as const },
            { text: "Delete", style: "destructive" as const, onPress: () => deleteGoal(goal.id) },
          ])
      },
    ]);
  }

  return (
    <View style={s.wrap}>
      <AuraLevelUpToast level={auraLevel} visible={showAuraUp} onDone={() => setShowAuraUp(false)} />

      {/* Header */}
      <View style={s.hdr}>
        <View>
          <Text style={s.hdrTitle}>LIFE GOALS</Text>
          <Text style={s.hdrSub}>Track long-term goals · tap to log progress · hold for options</Text>
        </View>
        <Pressable onPress={() => setShowAdd(true)} style={s.addBtn}>
          <Text style={s.addBtnTxt}>+ Goal</Text>
        </Pressable>
      </View>

      {goals.length === 0 ? (
        <Pressable onPress={() => setShowAdd(true)} style={s.empty}>
          <Text style={s.emptyIcon}>🎯</Text>
          <Text style={s.emptyTitle}>No goals yet</Text>
          <Text style={s.emptySub}>Tap + Goal to create your first goal</Text>
        </Pressable>
      ) : (
        <>
          <TimelineTriangle goals={goals} />

          {/* Active goals */}
          {activeGoals.length > 0 && (
            <View style={{ gap: 10 }}>
              {activeGoals.map(g => {
                const pct = Math.min(1, g.filledTriangles / g.totalTriangles);
                const label = getTierLabel(g.totalTriangles);
                const isRadiantCap = g.totalTriangles >= 21 && g.filledTriangles >= 21;
                return (
                  <Pressable key={g.id}
                    onPress={() => tapGoal(g.id)}
                    onLongPress={() => showOptions(g)}
                    style={[s.card, { borderLeftColor: g.color }]}
                  >
                    <View style={s.triWrap}>
                      <TriGrid filled={g.filledTriangles} total={g.totalTriangles} color={g.color} size={10} />
                      <Text style={[s.badge, { color: g.color }]}>{label}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.cardTitle} numberOfLines={2}>{g.title}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 5 }}>
                        <View style={s.bar}>
                          <View style={[s.barFill, { width: `${pct * 100}%` as any, backgroundColor: g.color }]} />
                        </View>
                        <Text style={[s.barTxt, { color: g.color }]}>{g.filledTriangles}/{g.totalTriangles}</Text>
                      </View>
                      <Text style={s.hintTxt}>
                        {isRadiantCap ? "🌟 Radiant complete" : "Tap to log progress · hold for options"}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Completed goals */}
          {doneGoals.length > 0 && (
            <View style={{ marginTop: 16 }}>
              <Text style={s.sectionLabel}>COMPLETED GOALS</Text>
              <View style={{ gap: 8 }}>
                {doneGoals.map(g => (
                  <Pressable key={g.id} onLongPress={() => showOptions(g)}
                    style={[s.card, s.cardDone, { borderLeftColor: theme.success }]}>
                    <View style={s.triWrap}>
                      <TriGrid filled={g.filledTriangles} total={g.totalTriangles} color={theme.success} size={10} />
                      <Text style={[s.badge, { color: theme.success }]}>✓</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.cardTitle, s.cardTitleDone]} numberOfLines={2}>{g.title}</Text>
                      <Text style={s.doneTxt}>{g.filledTriangles}/{g.totalTriangles} steps · hold to delete</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </>
      )}

      {/* Add Modal */}
      <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <Pressable style={s.overlay} onPress={() => setShowAdd(false)} />
        <View style={s.sheet}>
          <View style={s.handle} />
          <Text style={s.sheetTitle}>New Goal</Text>
          <Text style={s.label}>GOAL NAME</Text>
          <TextInput value={title} onChangeText={setTitle} placeholder="e.g. Run 5km non-stop"
            placeholderTextColor={theme.textDim} style={s.input} autoFocus returnKeyType="done" />
          <Text style={s.label}>STARTING TIER</Text>
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 18 }}>
            {TIERS.map(t => (
              <Pressable key={t.label} onPress={() => setTier(t)}
                style={[s.tierChip, tier.label === t.label && s.tierChipOn]}>
                <Text style={[s.tierTxt, tier.label === t.label && s.tierTxtOn]}>{t.label}</Text>
                <Text style={s.tierSub}>{t.n} steps</Text>
              </Pressable>
            ))}
          </View>
          <Text style={s.label}>COLOR</Text>
          <View style={{ flexDirection: "row", gap: 12, marginBottom: 18 }}>
            {GOAL_COLORS.map(c => (
              <Pressable key={c.key} onPress={() => setColor(c)}
                style={[s.dot, { backgroundColor: c.hex }, color.key === c.key && s.dotOn]} />
            ))}
          </View>
          <View style={s.preview}>
            <TriGrid filled={0} total={tier.n} color={color.hex} size={14} />
            <Text style={[{ fontWeight: "700", fontSize: 11, textAlign: "center", color: theme.textMuted }]}>
              Starts at {tier.label} · auto-ascends up to Radiant
            </Text>
          </View>
          <Pressable onPress={handleAdd} style={[s.createBtn, { backgroundColor: color.hex }]}>
            <Text style={s.createTxt}>Create Goal</Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const st = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  wrap: { marginTop: 4 },
  hdr:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  hdrTitle: { color: theme.cyan, fontSize: 11, fontWeight: "900", letterSpacing: 1.5 },
  hdrSub:   { color: theme.textDim, fontSize: 11, marginTop: 2 },
  addBtn:   { backgroundColor: theme.chipBg, borderWidth: 1, borderColor: theme.chipBorder, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  addBtnTxt:{ color: theme.cyan, fontWeight: "800", fontSize: 13 },
  empty:    { backgroundColor: theme.panelSoft, borderRadius: 16, borderWidth: 1, borderColor: theme.borderSoft, padding: 28, alignItems: "center" },
  emptyIcon:{ fontSize: 32, marginBottom: 8 },
  emptyTitle:{ color: theme.text, fontWeight: "800", fontSize: 16, marginBottom: 4 },
  emptySub: { color: theme.textDim, fontSize: 13 },
  card:     { flexDirection: "row", backgroundColor: theme.panelStrong, borderRadius: 16, borderWidth: 1, borderColor: theme.borderSoft, borderLeftWidth: 4, padding: 14, gap: 14, alignItems: "flex-start" },
  cardDone: { opacity: 0.72 },
  triWrap:  { paddingTop: 4, minWidth: 58, alignItems: "center", gap: 5 },
  badge:    { fontSize: 9, fontWeight: "900", letterSpacing: 0.5, textTransform: "uppercase" },
  cardTitle:{ color: theme.text, fontSize: 15, fontWeight: "700", lineHeight: 21, marginBottom: 8 },
  cardTitleDone: { textDecorationLine: "line-through", color: theme.textMuted },
  bar:      { flex: 1, height: 6, backgroundColor: theme.borderSoft, borderRadius: 3, overflow: "hidden" },
  barFill:  { height: "100%", borderRadius: 3 },
  barTxt:   { fontSize: 12, fontWeight: "800", minWidth: 32, textAlign: "right" },
  doneTxt:  { color: theme.success, fontSize: 11, fontWeight: "700" },
  hintTxt:  { color: theme.textDim, fontSize: 11, fontStyle: "italic" },
  sectionLabel: { color: theme.textDim, fontSize: 10, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 8 },
  overlay:  { flex: 1, backgroundColor: "rgba(0,0,0,0.45)" },
  sheet:    { backgroundColor: theme.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 48, borderTopWidth: 1, borderColor: theme.borderStrong },
  handle:   { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.borderStrong, alignSelf: "center", marginBottom: 20 },
  sheetTitle:{ color: theme.text, fontSize: 22, fontWeight: "900", marginBottom: 20 },
  label:    { color: theme.cyan, fontWeight: "800", fontSize: 11, letterSpacing: 1.2, marginBottom: 10, textTransform: "uppercase" },
  input:    { backgroundColor: theme.panelStrong, color: theme.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, borderWidth: 1, borderColor: theme.borderStrong, marginBottom: 18, fontSize: 15 },
  tierChip: { flex: 1, backgroundColor: theme.chipBg, borderWidth: 1, borderColor: theme.chipBorder, borderRadius: 12, paddingVertical: 10, alignItems: "center" },
  tierChipOn: { backgroundColor: theme.blue, borderColor: theme.blue },
  tierTxt:  { color: theme.text, fontWeight: "800", fontSize: 12 },
  tierTxtOn:{ color: "#fff" },
  tierSub:  { color: theme.textDim, fontSize: 10, marginTop: 2 },
  dot:      { width: 32, height: 32, borderRadius: 16 },
  dotOn:    { borderWidth: 3, borderColor: "#fff" },
  preview:  { alignItems: "center", backgroundColor: theme.panelSoft, borderRadius: 16, padding: 20, marginBottom: 18, gap: 10, borderWidth: 1, borderColor: theme.borderSoft },
  createBtn:{ borderRadius: 14, paddingVertical: 15, alignItems: "center" },
  createTxt:{ color: "#fff", fontWeight: "900", fontSize: 16 },
});
