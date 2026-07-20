import React, { useEffect, useMemo, useRef, useState } from "react";
import PackAvatar from "./PackAvatar";
import { AvatarConfig } from "../constants/avatar-pack";
import { Animated, Easing, Modal, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { useSystemTheme } from "../hooks/use-system-theme";
import { getXpIntoLevel, getXpForNextLevel } from "../stores/game-store";

type Props = {
  level: number;
  name: string;
  playerClass: string;
  xp: number;
  avatar: AvatarConfig;
  stats: {
    strength: number;
    intelligence: number;
    focus: number;
    happiness: number;
  };
};

const STAT_INFO: Record<string, string> = {
  STR: "Strength grows from physical, fitness, and effort-based challenges. It represents body discipline.",
  INT: "Intelligence grows from study, reading, reflection, and learning challenges. It represents mental growth.",
  FOC: "Focus grows from deep work, discipline, and distraction-control challenges. It represents attention control.",
  HAP: "Happiness grows from recovery, social, confidence, and wellbeing challenges. It represents emotional balance.",
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export default function StatusWindow({ level, name, playerClass, xp, avatar, stats }: Props) {
  const xpIntoLevel = getXpIntoLevel(xp);
  const xpForNext = getXpForNextLevel(xp);
  const mpValue = Math.min(100, Math.floor((stats.intelligence + stats.focus) / 2));
  const theme = useSystemTheme();
  const shimmer = useRef(new Animated.Value(0)).current;
  const railPulse = useRef(new Animated.Value(0.84)).current;
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const avatarRotation = useRef(new Animated.Value(0)).current;
  const avatarRotationValue = useRef(0);
  const avatarRotationStart = useRef(0);

  useEffect(() => {
    const shimmerLoop = Animated.loop(
      Animated.timing(shimmer, { toValue: 1, duration: 3600, easing: Easing.linear, useNativeDriver: true })
    );
    const railLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(railPulse, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(railPulse, { toValue: 0.84, duration: 1800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    shimmerLoop.start();
    railLoop.start();
    return () => { shimmerLoop.stop(); railLoop.stop(); };
  }, [shimmer, railPulse]);

  useEffect(() => {
    const listener = avatarRotation.addListener(({ value }) => {
      avatarRotationValue.current = value;
    });
    return () => avatarRotation.removeListener(listener);
  }, [avatarRotation]);

  const shimmerTranslate = shimmer.interpolate({ inputRange: [0, 1], outputRange: [-260, 260] });
  const avatarPanResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_evt, gesture) => Math.abs(gesture.dx) > 4,
    onPanResponderGrant: () => {
      avatarRotationStart.current = avatarRotationValue.current;
    },
    onPanResponderMove: (_evt, gesture) => {
      avatarRotation.setValue(clamp(avatarRotationStart.current + gesture.dx * 0.45, -58, 58));
    },
    onPanResponderRelease: () => {
      avatarRotationStart.current = avatarRotationValue.current;
    },
  }), [avatarRotation]);
  const avatarRotateY = avatarRotation.interpolate({
    inputRange: [-60, 60],
    outputRange: ["-34deg", "34deg"],
    extrapolate: "clamp",
  });
  const avatarTiltX = avatarRotation.interpolate({
    inputRange: [-60, 0, 60],
    outputRange: ["3deg", "0deg", "3deg"],
    extrapolate: "clamp",
  });

  function resetAvatarRotation() {
    avatarRotationStart.current = 0;
    Animated.spring(avatarRotation, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 180 }).start();
  }

  const isLight = (theme.mode as string) === "light";

  // Theme-aware color tokens
  const railColor   = isLight ? "#7c3aed" : "#a855f7";
  const cyanLine    = isLight ? "rgba(124,58,237,0.50)"  : "rgba(168,85,247,0.35)";
  const cyanSoft    = isLight ? "rgba(124,58,237,0.20)"  : "rgba(168,85,247,0.18)";
  const cyanDim     = isLight ? "rgba(124,58,237,0.08)"  : "rgba(168,85,247,0.06)";
  const arcColor    = isLight ? "rgba(124,58,237,0.05)"  : "rgba(139,92,246,0.045)";
  const dustColor   = isLight ? "rgba(124,58,237,0.15)"  : "rgba(168,85,247,0.12)";
  const shimmerClr  = isLight ? "rgba(255,255,255,0.25)" : "rgba(168,85,247,0.06)";
  const coreBg      = isLight ? "rgba(255,255,255,0.98)" : "rgba(4,4,15,0.98)";
  const outerBg     = isLight ? "#f5f0ff" : "#08081a";
  const panelBg     = isLight ? "rgba(245,240,255,0.95)" : "rgba(8,5,20,0.95)";
  const barTrackBg  = isLight ? "#ede8ff" : "#0f0a1e";

  return (
    <View style={styles.wrap}>
      <Modal visible={showAvatarPreview} transparent animationType="fade" onRequestClose={() => setShowAvatarPreview(false)}>
        <View style={styles.avatarPreviewOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAvatarPreview(false)} />
          <View style={[styles.avatarPreviewSheet, { backgroundColor: theme.bg, borderColor: theme.borderStrong }]}>
            <View style={styles.avatarPreviewTop}>
              <View>
                <Text style={[styles.avatarPreviewTitle, { color: theme.text }]}>{name || "Unnamed Hero"}</Text>
                <Text style={[styles.avatarPreviewMeta, { color: theme.cyan }]}>JOB: {playerClass} / LV {level}</Text>
              </View>
              <Pressable onPress={() => setShowAvatarPreview(false)} style={[styles.avatarPreviewClose, { backgroundColor: theme.chipBg, borderColor: theme.chipBorder }]}>
                <Text style={[styles.avatarPreviewCloseText, { color: theme.textMuted }]}>x</Text>
              </Pressable>
            </View>

            <View style={[styles.avatarRotateStage, { backgroundColor: theme.panelSoft, borderColor: theme.borderSoft }]}>
              <Animated.View
                {...avatarPanResponder.panHandlers}
                style={[
                  styles.avatarRotateObject,
                  { transform: [{ perspective: 900 }, { rotateY: avatarRotateY }, { rotateX: avatarTiltX }] },
                ]}
              >
                <PackAvatar avatar={avatar} size={260} showAura playerClass={playerClass} />
              </Animated.View>
            </View>

            <Text style={[styles.avatarRotateHint, { color: theme.textDim }]}>Drag left or right to rotate</Text>
            <Pressable onPress={resetAvatarRotation} style={[styles.avatarResetButton, { backgroundColor: theme.panelStrong, borderColor: theme.border }]}>
              <Text style={[styles.avatarResetText, { color: theme.textMuted }]}>Reset View</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <View style={[styles.outerShell, { backgroundColor: outerBg, borderColor: theme.borderSoft }]}>
        <Pressable onPress={() => setShowAvatarPreview(true)} style={[styles.nameChip, { backgroundColor: theme.panelStrong, borderColor: theme.chipBorder }]}>
          <View style={[styles.nameDot, { backgroundColor: theme.cyan }]}>
            <Text style={styles.nameDotText}>{(name || "H").trim().slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text numberOfLines={1} style={[styles.nameChipText, { color: theme.text }]}>{name || "Hunter"}</Text>
        </Pressable>

        <Animated.View style={[styles.topRail, { backgroundColor: railColor, shadowColor: isLight ? "#7c3aed" : "#d946ef", opacity: railPulse }]} />
        <Animated.View style={[styles.bottomRail, { backgroundColor: railColor, shadowColor: isLight ? "#7c3aed" : "#d946ef", opacity: railPulse }]} />

        <View style={[styles.topRailCapLeft,  { backgroundColor: isLight ? "#7c3aed" : "#d946ef" }]} />
        <View style={[styles.topRailCapRight, { backgroundColor: isLight ? "#7c3aed" : "#d946ef" }]} />
        <View style={[styles.bottomRailCapLeft,  { backgroundColor: isLight ? "#7c3aed" : "#d946ef" }]} />
        <View style={[styles.bottomRailCapRight, { backgroundColor: isLight ? "#7c3aed" : "#d946ef" }]} />

        <View style={styles.topRailBreak1} />
        <View style={styles.topRailBreak2} />
        <View style={styles.topRailBreak3} />
        <View style={styles.bottomRailBreak1} />
        <View style={styles.bottomRailBreak2} />
        <View style={styles.bottomRailBreak3} />

        <View style={[styles.sideFrameLeft,  { backgroundColor: isLight ? "rgba(124,58,237,0.3)" : "rgba(139,92,246,0.44)" }]} />
        <View style={[styles.sideFrameRight, { backgroundColor: isLight ? "rgba(124,58,237,0.3)" : "rgba(139,92,246,0.44)" }]} />

        {[styles.sideFrameLeftSeg1, styles.sideFrameLeftSeg2, styles.sideFrameLeftSeg3,
          styles.sideFrameRightSeg1, styles.sideFrameRightSeg2, styles.sideFrameRightSeg3].map((s, i) => (
          <View key={i} style={[s, { borderColor: isLight ? "rgba(124,58,237,0.4)" : "rgba(196,181,253,0.55)" }]} />
        ))}

        <View style={[styles.core, { backgroundColor: coreBg, borderColor: isLight ? theme.glow : "#c4b5fd" }]}>
          <View style={[styles.frameOuter, { borderColor: isLight ? theme.glow : "#c4b5fd" }]} />
          <View style={[styles.frameInner, { borderColor: cyanSoft }]} />
          <View style={[styles.frameInnerSoft, { borderColor: cyanDim }]} />

          {[styles.frameBrokenTop1, styles.frameBrokenTop3, styles.frameBrokenBottom1, styles.frameBrokenBottom3,
            styles.frameBrokenLeft1, styles.frameBrokenLeft2, styles.frameBrokenRight1, styles.frameBrokenRight2].map((s, i) => (
            <View key={i} style={[s, { backgroundColor: isLight ? theme.cyan : "#c7f3ff" }]} />
          ))}
          {[styles.frameBrokenTop2, styles.frameBrokenBottom2].map((s, i) => (
            <View key={i} style={[s, { backgroundColor: cyanLine }]} />
          ))}

          {[styles.notchTopLeft, styles.notchTopRight, styles.notchBottomLeft, styles.notchBottomRight].map((s, i) => (
            <View key={i} style={[s, { backgroundColor: cyanSoft }]} />
          ))}
          {[styles.cornerTL, styles.cornerTR, styles.cornerBL, styles.cornerBR].map((s, i) => (
            <View key={i} style={[s, { borderColor: isLight ? theme.glow : "#c4b5fd" }]} />
          ))}

          <View style={styles.textureLayer}>
            {[styles.arc1, styles.arc2, styles.arc3, styles.arc4, styles.arc5, styles.arc6,
              styles.arc7, styles.arc8, styles.arc9, styles.arc10, styles.arc11, styles.arc12].map((s, i) => (
              <View key={i} style={[styles.fingerprintArc, s, { borderColor: arcColor }]} />
            ))}
            {[styles.curve1, styles.curve2, styles.curve3, styles.curve4, styles.curve5, styles.curve6].map((s, i) => (
              <View key={i} style={[styles.nerveCurve, s, { borderColor: isLight ? "rgba(2,100,180,0.06)" : "rgba(170,245,255,0.032)" }]} />
            ))}
            {[styles.dust1, styles.dust2, styles.dust3, styles.dust4, styles.dust5,
              styles.dust6, styles.dust7, styles.dust8, styles.dust9, styles.dust10].map((s, i) => (
              <View key={i} style={[styles.galaxyDust, s, { backgroundColor: dustColor }]} />
            ))}
          </View>

          <Animated.View
            pointerEvents="none"
            style={[styles.shimmer, { backgroundColor: shimmerClr, transform: [{ translateX: shimmerTranslate }, { rotate: "16deg" }] }]}
          />

          <View style={[styles.statusBox, { backgroundColor: theme.panelStrong, borderColor: isLight ? theme.glow : "#c4b5fd" }]}>
            <Text style={[styles.statusText, { color: theme.text }]}>STATUS</Text>
          </View>

          <View style={styles.headerRow}>
            <Pressable onPress={() => setShowAvatarPreview(true)} style={({ pressed }) => [styles.avatarCol, pressed && styles.avatarColPressed]}>
              <PackAvatar avatar={avatar} size={90} showAura={true} playerClass={playerClass} />
              <View style={[styles.avatarViewBadge, { backgroundColor: theme.panelStrong, borderColor: theme.chipBorder }]}>
                <Text style={[styles.avatarViewBadgeText, { color: theme.cyan }]}>VIEW</Text>
              </View>
            </Pressable>
            <View style={styles.identityCol}>
              <View style={styles.levelBadge}>
                <Text style={[styles.levelNumber, { color: theme.text }]}>{level}</Text>
                <Text style={[styles.levelLabel, { color: theme.textSoft }]}>LV</Text>
              </View>
              <Text style={[styles.identityName, { color: theme.textSoft }]}>{name || "Unnamed Hero"}</Text>
              <Text style={[styles.identityJob, { color: theme.text }]}>JOB: {playerClass}</Text>
              <View style={[styles.identityDivider, { backgroundColor: theme.borderStrong }]} />
              <Text style={[styles.identityTitle, { color: theme.textMuted }]}>TITLE: One Who Trains Daily</Text>
            </View>
          </View>

          <View style={[styles.middlePanel, { backgroundColor: panelBg, borderColor: cyanSoft }]}>
            <MiniBar label="XP" value={`${xpIntoLevel}/${xpForNext}`} percent={Math.round((xpIntoLevel / xpForNext) * 100)} theme={theme} barTrackBg={barTrackBg} cyanSoft={cyanSoft} />
            <MiniBar label="MIND" value={`${mpValue}/100`} percent={mpValue} theme={theme} barTrackBg={barTrackBg} cyanSoft={cyanSoft} />
            <View style={styles.fatigueBox}>
              <Text style={[styles.fatigueLabel, { color: theme.textMuted }]}>FATIGUE</Text>
              <Text style={[styles.fatigueValue, { color: theme.text }]}>0</Text>
            </View>
          </View>
          <Text style={[styles.xpMeta, { color: theme.textDim }]}>
            TOTAL XP {xp} / NEXT {Math.max(0, xpForNext - xpIntoLevel)} XP
          </Text>

          <View style={[styles.statsPanel, { backgroundColor: panelBg, borderColor: cyanSoft }]}>
            <View style={styles.statsCol}>
              <StatRow label="STR" value={stats.strength} theme={theme} />
              <StatRow label="FOC" value={stats.focus} theme={theme} />
            </View>
            <View style={[styles.statsDivider, { backgroundColor: theme.borderSoft }]} />
            <View style={styles.statsCol}>
              <StatRow label="INT" value={stats.intelligence} theme={theme} />
              <StatRow label="HAP" value={stats.happiness} theme={theme} />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function MiniBar({ label, value, percent, theme, barTrackBg, cyanSoft }: {
  label: string; value: string; percent: number;
  theme: ReturnType<typeof useSystemTheme>; barTrackBg: string; cyanSoft: string;
}) {
  return (
    <View style={styles.miniBlock}>
      <View style={styles.miniHeader}>
        <Text style={[styles.miniLabel, { color: theme.textSoft }]}>{label}</Text>
      </View>
      <View style={[styles.barTrack, { backgroundColor: barTrackBg, borderColor: cyanSoft }]}>
        <View style={[styles.barFill, { width: `${percent}%` as any, backgroundColor: theme.blue }]} />
      </View>
      <Text style={[styles.miniValue, { color: theme.cyanBright }]}>{value}</Text>
    </View>
  );
}

const STAT_ACCENT: Record<string, { dark: string; light: string }> = {
  STR: { dark: "#f87171", light: "#dc2626" },
  INT: { dark: "#60a5fa", light: "#2563eb" },
  FOC: { dark: "#22d3ee", light: "#0891b2" },
  HAP: { dark: "#4ade80", light: "#16a34a" },
};

function StatRow({ label, value, theme }: {
  label: string; value: number; theme: ReturnType<typeof useSystemTheme>;
}) {
  const [open, setOpen] = useState(false);
  const isLight = (theme.mode as string) === "light";
  const accent = (STAT_ACCENT[label] ?? { dark: theme.cyan, light: theme.cyan })[isLight ? "light" : "dark"];

  const panelBg     = isLight ? "#f8f6ff"          : "rgba(4,4,15,0.97)";
  const panelBorder = isLight ? "rgba(124,58,237,0.55)" : "rgba(168,85,247,0.55)";
  const railClr     = isLight ? "#7c3aed"           : "#a855f7";
  const dimText     = isLight ? "#6b7280"           : "#9ca3af";

  return (
    <View style={styles.statRow}>
      <Text style={[styles.statLabel, { color: theme.text }]}>{label}</Text>

      <Pressable onPress={() => setOpen(true)} hitSlop={8}
        style={[styles.infoButton, { borderColor: theme.borderStrong }]}>
        <Text style={[styles.infoText, { color: theme.textMuted }]}>?</Text>
      </Pressable>

      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.infoOverlay} onPress={() => setOpen(false)}>
          <Pressable onPress={e => e.stopPropagation()}
            style={[styles.infoPanel, { backgroundColor: panelBg, borderColor: panelBorder }]}>

            {/* corner brackets */}
            {([
              styles.infoCTL, styles.infoCTR, styles.infoCBL, styles.infoCBR,
            ] as any[]).map((s: any, i: number) => (
              <View key={i} style={[s, { borderColor: railClr }]} />
            ))}

            {/* top accent bar */}
            <View style={[styles.infoTopBar, { backgroundColor: accent + "33" }]} />

            {/* header */}
            <View style={styles.infoHeader}>
              <View style={[styles.infoLabelPill, { backgroundColor: accent + "22", borderColor: accent + "88" }]}>
                <Text style={[styles.infoLabelText, { color: accent }]}>{label}</Text>
              </View>
              <Pressable onPress={() => setOpen(false)} hitSlop={12}
                style={[styles.infoCloseBtn, { borderColor: panelBorder }]}>
                <Text style={[styles.infoCloseTxt, { color: dimText }]}>✕</Text>
              </Pressable>
            </View>

            {/* divider */}
            <View style={[styles.infoDivider, { backgroundColor: accent + "44" }]} />

            {/* body */}
            <Text style={[styles.infoBody, { color: isLight ? "#374151" : "#c4b5fd" }]}>
              {STAT_INFO[label]}
            </Text>

            {/* close button */}
            <Pressable onPress={() => setOpen(false)}
              style={[styles.infoDismiss, { borderColor: accent + "88", backgroundColor: accent + "18" }]}>
              <Text style={[styles.infoDismissTxt, { color: accent }]}>CLOSE</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 10, marginBottom: 10 },
  avatarPreviewOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.72)", justifyContent: "center", padding: 18 },
  avatarPreviewSheet: { borderRadius: 24, borderWidth: 1, padding: 18, overflow: "hidden" },
  avatarPreviewTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  avatarPreviewTitle: { fontSize: 22, fontWeight: "900" },
  avatarPreviewMeta: { fontSize: 12, fontWeight: "800", letterSpacing: 0.8, textTransform: "uppercase", marginTop: 3 },
  avatarPreviewClose: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  avatarPreviewCloseText: { fontSize: 16, fontWeight: "900", lineHeight: 18 },
  avatarRotateStage: { height: 360, alignItems: "center", justifyContent: "center", borderRadius: 20, borderWidth: 1, marginBottom: 12 },
  avatarRotateObject: { alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 18 }, elevation: 14 },
  avatarRotateHint: { fontSize: 12, textAlign: "center", marginBottom: 14 },
  avatarResetButton: { borderRadius: 13, borderWidth: 1, paddingVertical: 12, alignItems: "center", justifyContent: "center" },
  avatarResetText: { fontWeight: "900", fontSize: 13 },
  outerShell: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 18, overflow: "hidden", borderWidth: 1 },
  nameChip: { position: "absolute", top: 20, left: 20, zIndex: 5, maxWidth: 145, minHeight: 30, borderRadius: 999, borderWidth: 1, flexDirection: "row", alignItems: "center", gap: 7, paddingLeft: 4, paddingRight: 10, paddingVertical: 4 },
  nameDot: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  nameDotText: { color: "#fff", fontSize: 11, fontWeight: "900" },
  nameChipText: { fontSize: 11, fontWeight: "900", flexShrink: 1 },
  topRail: { position: "absolute", top: 10, left: 30, right: 30, height: 8, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
  bottomRail: { position: "absolute", bottom: 10, left: 30, right: 30, height: 8, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
  topRailCapLeft:     { position: "absolute", top: 10,    left: 22,  width: 12, height: 8, transform: [{ skewX: "-25deg" }] },
  topRailCapRight:    { position: "absolute", top: 10,    right: 22, width: 12, height: 8, transform: [{ skewX: "25deg" }] },
  bottomRailCapLeft:  { position: "absolute", bottom: 10, left: 22,  width: 12, height: 8, transform: [{ skewX: "25deg" }] },
  bottomRailCapRight: { position: "absolute", bottom: 10, right: 22, width: 12, height: 8, transform: [{ skewX: "-25deg" }] },
  topRailBreak1:    { position: "absolute", top: 10, left: 78,      width: 18, height: 2, backgroundColor: "rgba(255,255,255,0.28)" },
  topRailBreak2:    { position: "absolute", top: 14, left: "45%",   width: 38, height: 2, backgroundColor: "rgba(255,255,255,0.18)" },
  topRailBreak3:    { position: "absolute", top: 18, right: 78,     width: 22, height: 2, backgroundColor: "rgba(255,255,255,0.18)" },
  bottomRailBreak1: { position: "absolute", bottom: 18, left: 78,   width: 22, height: 2, backgroundColor: "rgba(255,255,255,0.18)" },
  bottomRailBreak2: { position: "absolute", bottom: 14, left: "44%",width: 42, height: 2, backgroundColor: "rgba(255,255,255,0.16)" },
  bottomRailBreak3: { position: "absolute", bottom: 10, right: 78,  width: 18, height: 2, backgroundColor: "rgba(255,255,255,0.28)" },
  sideFrameLeft:  { position: "absolute", left: 10,  top: 52, bottom: 52, width: 5 },
  sideFrameRight: { position: "absolute", right: 10, top: 52, bottom: 52, width: 5 },
  sideFrameLeftSeg1:  { position: "absolute", left: 8,   top: 76,      width: 10, height: 16, borderTopWidth: 2,    borderLeftWidth: 2 },
  sideFrameLeftSeg2:  { position: "absolute", left: 8,   top: 166,     width: 10, height: 24, borderLeftWidth: 2 },
  sideFrameLeftSeg3:  { position: "absolute", left: 8,   bottom: 86,   width: 10, height: 16, borderBottomWidth: 2, borderLeftWidth: 2 },
  sideFrameRightSeg1: { position: "absolute", right: 8,  top: 76,      width: 10, height: 16, borderTopWidth: 2,    borderRightWidth: 2 },
  sideFrameRightSeg2: { position: "absolute", right: 8,  top: 166,     width: 10, height: 24, borderRightWidth: 2 },
  sideFrameRightSeg3: { position: "absolute", right: 8,  bottom: 86,   width: 10, height: 16, borderBottomWidth: 2, borderRightWidth: 2 },
  core: { minHeight: 520, paddingTop: 26, paddingHorizontal: 14, paddingBottom: 18, overflow: "hidden", borderWidth: 2 },
  frameOuter:    { position: "absolute", top: 4,  left: 4,  right: 4,  bottom: 4,  borderWidth: 2 },
  frameInner:    { position: "absolute", top: 12, left: 12, right: 12, bottom: 12, borderWidth: 1 },
  frameInnerSoft:{ position: "absolute", top: 18, left: 18, right: 18, bottom: 18, borderWidth: 1 },
  frameBrokenTop1:    { position: "absolute", top: 4,    left: 42,   width: 44, height: 2 },
  frameBrokenTop2:    { position: "absolute", top: 4,    left: 110,  width: 18, height: 2 },
  frameBrokenTop3:    { position: "absolute", top: 4,    right: 58,  width: 34, height: 2 },
  frameBrokenBottom1: { position: "absolute", bottom: 4, left: 66,   width: 48, height: 2 },
  frameBrokenBottom2: { position: "absolute", bottom: 4, left: 126,  width: 16, height: 2 },
  frameBrokenBottom3: { position: "absolute", bottom: 4, right: 70,  width: 34, height: 2 },
  frameBrokenLeft1:   { position: "absolute", left: 4,   top: 86,    width: 2,  height: 38 },
  frameBrokenLeft2:   { position: "absolute", left: 4,   bottom: 120,width: 2,  height: 32 },
  frameBrokenRight1:  { position: "absolute", right: 4,  top: 120,   width: 2,  height: 48 },
  frameBrokenRight2:  { position: "absolute", right: 4,  bottom: 104,width: 2,  height: 30 },
  notchTopLeft:    { position: "absolute", top: 34,    left: 30,  width: 16, height: 1, transform: [{ rotate: "18deg" }] },
  notchTopRight:   { position: "absolute", top: 34,    right: 30, width: 16, height: 1, transform: [{ rotate: "-18deg" }] },
  notchBottomLeft: { position: "absolute", bottom: 34, left: 30,  width: 16, height: 1, transform: [{ rotate: "-18deg" }] },
  notchBottomRight:{ position: "absolute", bottom: 34, right: 30, width: 16, height: 1, transform: [{ rotate: "18deg" }] },
  cornerTL: { position: "absolute", top: 6,    left: 6,   width: 20, height: 20, borderTopWidth: 2,    borderLeftWidth: 2 },
  cornerTR: { position: "absolute", top: 6,    right: 6,  width: 20, height: 20, borderTopWidth: 2,    borderRightWidth: 2 },
  cornerBL: { position: "absolute", bottom: 6, left: 6,   width: 20, height: 20, borderBottomWidth: 2, borderLeftWidth: 2 },
  cornerBR: { position: "absolute", bottom: 6, right: 6,  width: 20, height: 20, borderBottomWidth: 2, borderRightWidth: 2 },
  textureLayer: { ...StyleSheet.absoluteFillObject },
  fingerprintArc: { position: "absolute", borderWidth: 1, borderRadius: 999, backgroundColor: "transparent" },
  arc1:  { width: 220, height: 110, top: 62,  left: 26,  transform: [{ rotate: "14deg" }] },
  arc2:  { width: 240, height: 120, top: 92,  left: 42,  transform: [{ rotate: "12deg" }] },
  arc3:  { width: 260, height: 130, top: 126, left: 24,  transform: [{ rotate: "16deg" }] },
  arc4:  { width: 210, height: 100, top: 176, left: 120, transform: [{ rotate: "-14deg" }] },
  arc5:  { width: 250, height: 120, top: 220, left: 58,  transform: [{ rotate: "11deg" }] },
  arc6:  { width: 230, height: 112, top: 264, left: 10,  transform: [{ rotate: "-12deg" }] },
  arc7:  { width: 250, height: 126, top: 308, left: 80,  transform: [{ rotate: "13deg" }] },
  arc8:  { width: 220, height: 106, top: 350, left: 36,  transform: [{ rotate: "-10deg" }] },
  arc9:  { width: 240, height: 118, top: 388, left: 72,  transform: [{ rotate: "9deg" }] },
  arc10: { width: 210, height: 96,  top: 430, left: 16,  transform: [{ rotate: "-8deg" }] },
  arc11: { width: 180, height: 84,  top: 150, left: 130, transform: [{ rotate: "17deg" }] },
  arc12: { width: 170, height: 76,  top: 292, left: 126, transform: [{ rotate: "-15deg" }] },
  nerveCurve: { position: "absolute", borderWidth: 1, borderRadius: 999, backgroundColor: "transparent" },
  curve1: { width: 140, height: 56, top: 84,  left: 86,  transform: [{ rotate: "-18deg" }] },
  curve2: { width: 130, height: 52, top: 204, left: 36,  transform: [{ rotate: "24deg" }] },
  curve3: { width: 120, height: 48, top: 238, left: 156, transform: [{ rotate: "-20deg" }] },
  curve4: { width: 150, height: 60, top: 318, left: 44,  transform: [{ rotate: "20deg" }] },
  curve5: { width: 126, height: 52, top: 372, left: 142, transform: [{ rotate: "-22deg" }] },
  curve6: { width: 112, height: 44, top: 444, left: 74,  transform: [{ rotate: "18deg" }] },
  galaxyDust: { position: "absolute", width: 2, height: 2, borderRadius: 1 },
  dust1:  { top: 78,  left: 122 }, dust2:  { top: 112, left: 248 }, dust3:  { top: 168, left: 58 },
  dust4:  { top: 226, left: 286 }, dust5:  { top: 268, left: 104 }, dust6:  { top: 314, left: 236 },
  dust7:  { top: 356, left: 76  }, dust8:  { top: 404, left: 278 }, dust9:  { top: 452, left: 126 },
  dust10: { top: 486, left: 232 },
  shimmer: { position: "absolute", top: -60, width: 60, height: 720 },
  statusBox: { alignSelf: "center", minWidth: 170, borderWidth: 1.5, paddingHorizontal: 22, paddingVertical: 12, marginBottom: 24 },
  statusText: { textAlign: "center", fontSize: 24, fontWeight: "900", letterSpacing: 2 },
  headerRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 18, gap: 10 },
  avatarCol: { alignItems: "center", justifyContent: "flex-start", marginTop: -10, position: "relative" },
  avatarColPressed: { opacity: 0.86, transform: [{ scale: 0.98 }] },
  avatarViewBadge: { position: "absolute", bottom: -2, alignSelf: "center", borderRadius: 999, borderWidth: 1, paddingHorizontal: 7, paddingVertical: 2 },
  avatarViewBadgeText: { fontSize: 8, fontWeight: "900", letterSpacing: 0.7 },
  levelBadge: { flexDirection: "row", alignItems: "baseline", gap: 4, marginBottom: 4 },
  levelNumber: { fontSize: 36, fontWeight: "900", lineHeight: 40 },
  levelLabel: { fontSize: 14, fontWeight: "900", letterSpacing: 1.4 },
  identityCol: { flex: 1, paddingLeft: 10, paddingTop: 6 },
  identityName: { fontSize: 15, marginBottom: 8 },
  identityJob: { fontSize: 22, fontWeight: "900", marginBottom: 8 },
  identityDivider: { width: "70%", height: 1, marginBottom: 8 },
  identityTitle: { fontSize: 13, lineHeight: 18 },
  middlePanel: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 14, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 },
  xpMeta: { textAlign: "center", fontSize: 10, fontWeight: "800", letterSpacing: 1.2, marginTop: -4, marginBottom: 12 },
  miniBlock: { flex: 1, marginRight: 10 },
  miniHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  miniLabel: { fontSize: 12, fontWeight: "900", letterSpacing: 1.2 },
  miniValue: { fontSize: 11, fontWeight: "700", marginTop: 6 },
  barTrack: { height: 10, borderRadius: 999, overflow: "hidden", borderWidth: 1 },
  barFill: { height: "100%" },
  fatigueBox: { width: 74, alignItems: "center", justifyContent: "center", paddingTop: 2 },
  fatigueLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 1, marginBottom: 4 },
  fatigueValue: { fontSize: 24, fontWeight: "900" },
  statsPanel: { borderWidth: 1, flexDirection: "row", paddingHorizontal: 10, paddingVertical: 16, minHeight: 180 },
  statsCol: { flex: 1, justifyContent: "space-around" },
  statsDivider: { width: 1, marginHorizontal: 10 },
  statRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  statLabel: { fontSize: 18, fontWeight: "900", width: 46 },
  infoButton: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, alignItems: "center", justifyContent: "center", marginRight: 10 },
  infoText: { fontSize: 11, fontWeight: "900", lineHeight: 13 },
  statValue: { fontSize: 18, fontWeight: "900" },
  // ── stat info modal
  infoOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "center", alignItems: "center", padding: 28 },
  infoPanel: { width: "100%", borderWidth: 1.5, borderRadius: 6, overflow: "hidden" },
  infoTopBar: { height: 3, width: "100%" },
  infoHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingTop: 18, paddingBottom: 12 },
  infoLabelPill: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 14, paddingVertical: 5 },
  infoLabelText: { fontSize: 15, fontWeight: "900", letterSpacing: 2 },
  infoCloseBtn: { width: 28, height: 28, borderRadius: 4, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  infoCloseTxt: { fontSize: 13, fontWeight: "900" },
  infoDivider: { height: 1, marginHorizontal: 18, marginBottom: 16 },
  infoBody: { fontSize: 14, lineHeight: 22, paddingHorizontal: 18, paddingBottom: 20 },
  infoDismiss: { marginHorizontal: 18, marginBottom: 18, borderWidth: 1, borderRadius: 4, paddingVertical: 10, alignItems: "center" },
  infoDismissTxt: { fontSize: 11, fontWeight: "900", letterSpacing: 2 },
  infoCTL: { position: "absolute", top: 4,    left: 4,   width: 10, height: 10, borderTopWidth: 2, borderLeftWidth: 2 },
  infoCTR: { position: "absolute", top: 4,    right: 4,  width: 10, height: 10, borderTopWidth: 2, borderRightWidth: 2 },
  infoCBL: { position: "absolute", bottom: 4, left: 4,   width: 10, height: 10, borderBottomWidth: 2, borderLeftWidth: 2 },
  infoCBR: { position: "absolute", bottom: 4, right: 4,  width: 10, height: 10, borderBottomWidth: 2, borderRightWidth: 2 },
});
