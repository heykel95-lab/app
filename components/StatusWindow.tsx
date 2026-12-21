import React, { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import PackAvatar from "./PackAvatar";
import { AvatarConfig } from "../constants/avatar-pack";
import { useSystemTheme } from "../hooks/use-system-theme";
import { getClassLabel, getLevelTitle, getXpForNextLevel, getXpIntoLevel } from "../stores/game-store";

type Props = {
  level: number;
  name: string;
  playerClass: string;
  xp: number;
  avatar: AvatarConfig;
  stats: { strength: number; intelligence: number; focus: number; happiness: number };
};

type Theme = ReturnType<typeof useSystemTheme>;

const STATS: { key: keyof Props["stats"]; label: string; color: string; info: string }[] = [
  { key: "strength", label: "Strength", color: "#e0605e", info: "Grows with fitness and physical challenges." },
  { key: "focus", label: "Focus", color: "#1f9db0", info: "Grows with deep work and distraction-free challenges." },
  { key: "intelligence", label: "Intelligence", color: "#4f7bdb", info: "Grows with study, reading and learning challenges." },
  { key: "happiness", label: "Wellbeing", color: "#3fa56b", info: "Grows with recovery, social and confidence challenges." },
];

export default function StatusWindow({ level, name, playerClass, xp, avatar, stats }: Props) {
  const theme = useSystemTheme();
  const styles = createStyles(theme);
  const [preview, setPreview] = useState(false);
  const [info, setInfo] = useState<(typeof STATS)[number] | null>(null);

  const into = getXpIntoLevel(xp);
  const next = getXpForNextLevel(xp);
  const pct = Math.max(0, Math.min(100, Math.round((into / next) * 100)));
  const displayName = name?.trim() || "You";
  const classLabel = getClassLabel(playerClass);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Pressable onPress={() => setPreview(true)} accessibilityLabel="View avatar" style={({ pressed }) => [styles.avatarBox, pressed && { opacity: 0.85 }]}>
          <PackAvatar avatar={avatar} size={88} showAura={false} playerClass={playerClass} />
        </Pressable>
        <View style={styles.identity}>
          <Text numberOfLines={1} style={styles.name}>{displayName}</Text>
          <Text style={styles.meta}>Level {level} · {classLabel}</Text>
          <View style={styles.rankChip}>
            <Text style={styles.rankText}>{getLevelTitle(level)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.xpHeader}>
        <Text style={styles.xpLabel}>Progress to level {level + 1}</Text>
        <Text style={styles.xpValue}>{into} / {next} XP</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>

      <View style={styles.statGrid}>
        {STATS.map((s) => {
          const value = stats[s.key] ?? 0;
          return (
            <Pressable key={s.key} onPress={() => setInfo(s)} style={({ pressed }) => [styles.statTile, pressed && { opacity: 0.8 }]}>
              <View style={styles.statHead}>
                <Text style={styles.statLabel}>{s.label}</Text>
                <Ionicons name="information-circle-outline" size={15} color={theme.textDim} />
              </View>
              <Text style={styles.statValue}>{value}</Text>
              <View style={styles.statTrack}>
                <View style={[styles.statFill, { width: `${Math.min(100, value)}%`, backgroundColor: s.color }]} />
              </View>
            </Pressable>
          );
        })}
      </View>

      <Modal visible={!!info} transparent animationType="fade" onRequestClose={() => setInfo(null)}>
        <Pressable style={styles.overlay} onPress={() => setInfo(null)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>{info?.label}</Text>
              <Pressable onPress={() => setInfo(null)} hitSlop={12} accessibilityLabel="Close">
                <Ionicons name="close" size={22} color={theme.textMuted} />
              </Pressable>
            </View>
            <Text style={styles.sheetBody}>{info?.info}</Text>
            <Text style={styles.sheetNote}>Current value: {info ? stats[info.key] : 0} of 100</Text>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={preview} transparent animationType="fade" onRequestClose={() => setPreview(false)}>
        <Pressable style={styles.overlay} onPress={() => setPreview(false)}>
          <Pressable style={[styles.sheet, { alignItems: "center" }]} onPress={(e) => e.stopPropagation()}>
            <View style={[styles.sheetHead, { alignSelf: "stretch" }]}>
              <View>
                <Text style={styles.sheetTitle}>{displayName}</Text>
                <Text style={styles.meta}>Level {level} · {classLabel}</Text>
              </View>
              <Pressable onPress={() => setPreview(false)} hitSlop={12} accessibilityLabel="Close">
                <Ionicons name="close" size={22} color={theme.textMuted} />
              </Pressable>
            </View>
            <PackAvatar avatar={avatar} size={220} showAura playerClass={playerClass} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const createStyles = (t: Theme) => StyleSheet.create({
  card: {
    backgroundColor: t.panel, borderRadius: 20, padding: 18,
    borderWidth: 1, borderColor: t.border,
  },
  topRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  avatarBox: { borderRadius: 10, overflow: "hidden" },
  identity: { flex: 1, gap: 4 },
  name: { color: t.text, fontSize: 22, fontWeight: "700" },
  meta: { color: t.textMuted, fontSize: 14, fontWeight: "500" },
  rankChip: {
    alignSelf: "flex-start", marginTop: 4, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 999, backgroundColor: t.chipBg,
  },
  rankText: { color: t.glow, fontSize: 12, fontWeight: "600" },
  xpHeader: { flexDirection: "row", justifyContent: "space-between", marginTop: 18, marginBottom: 8 },
  xpLabel: { color: t.textSoft, fontSize: 13, fontWeight: "600" },
  xpValue: { color: t.textMuted, fontSize: 13, fontWeight: "500" },
  track: { height: 8, borderRadius: 999, backgroundColor: t.borderSoft, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 999, backgroundColor: t.glow },
  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 16 },
  statTile: {
    flexGrow: 1, flexBasis: "45%", backgroundColor: t.panelSoft, borderRadius: 14,
    paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: t.borderSoft,
  },
  statHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statLabel: { color: t.textMuted, fontSize: 12, fontWeight: "600" },
  statValue: { color: t.text, fontSize: 20, fontWeight: "700", marginTop: 2, marginBottom: 6 },
  statTrack: { height: 4, borderRadius: 999, backgroundColor: t.borderSoft, overflow: "hidden" },
  statFill: { height: "100%", borderRadius: 999 },
  overlay: { flex: 1, backgroundColor: "rgba(10,12,20,0.55)", justifyContent: "center", padding: 24 },
  sheet: { backgroundColor: t.panelStrong, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: t.border, gap: 14 },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  sheetTitle: { color: t.text, fontSize: 18, fontWeight: "700" },
  sheetBody: { color: t.textSoft, fontSize: 15, lineHeight: 22 },
  sheetNote: { color: t.textMuted, fontSize: 13 },
});
