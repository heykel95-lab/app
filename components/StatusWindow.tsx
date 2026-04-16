import React, { useEffect, useRef } from "react";
import PackAvatar from "./PackAvatar";
import { AvatarConfig } from "../constants/avatar-pack";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { useSystemTheme } from "../hooks/use-system-theme";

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

export default function StatusWindow({ level, name, playerClass, xp, avatar, stats }: Props) {
  const xpIntoLevel = xp % 100;
  const mpValue = Math.min(100, Math.floor((stats.intelligence + stats.focus) / 2));
  const theme = useSystemTheme();
  const shimmer = useRef(new Animated.Value(0)).current;
  const railPulse = useRef(new Animated.Value(0.84)).current;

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

  const shimmerTranslate = shimmer.interpolate({ inputRange: [0, 1], outputRange: [-260, 260] });

  const isLight = theme.mode === "light";

  // Theme-aware color tokens
  const railColor   = isLight ? "#7c3aed" : "#b52ad8";
  const cyanLine    = isLight ? "rgba(2,132,199,0.55)"  : "rgba(199,243,255,0.34)";
  const cyanSoft    = isLight ? "rgba(2,132,199,0.22)"  : "rgba(199,243,255,0.18)";
  const cyanDim     = isLight ? "rgba(2,132,199,0.08)"  : "rgba(199,243,255,0.06)";
  const arcColor    = isLight ? "rgba(2,132,199,0.06)"  : "rgba(120,220,255,0.045)";
  const dustColor   = isLight ? "rgba(2,100,180,0.18)"  : "rgba(190,245,255,0.14)";
  const shimmerClr  = isLight ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.018)";
  const coreBg      = isLight ? "rgba(255,255,255,0.98)" : "rgba(3,10,22,0.985)";
  const outerBg     = isLight ? "#eef6ff" : "#080519";
  const panelBg     = isLight ? "rgba(240,248,255,0.95)" : "rgba(7,17,34,0.95)";
  const barTrackBg  = isLight ? "#dbeafe" : "#111827";

  return (
    <View style={styles.wrap}>
      <View style={[styles.outerShell, { backgroundColor: outerBg, borderColor: theme.borderSoft }]}>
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

        <View style={[styles.core, { backgroundColor: coreBg, borderColor: isLight ? theme.cyan : "#c7f3ff" }]}>
          <View style={[styles.frameOuter, { borderColor: isLight ? theme.cyan : "#c7f3ff" }]} />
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
            <View key={i} style={[s, { borderColor: isLight ? theme.cyan : "#c7f3ff" }]} />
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

          <View style={[styles.statusBox, { backgroundColor: theme.panelStrong, borderColor: isLight ? theme.cyan : "#c7f3ff" }]}>
            <Text style={[styles.statusText, { color: theme.text }]}>STATUS</Text>
          </View>

          <View style={styles.headerRow}>
            <View style={styles.avatarCol}>
              <PackAvatar avatar={avatar} size={90} showAura={true} />
            </View>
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
            <MiniBar icon="✚" label="HP" value={`${xpIntoLevel}/100`} percent={xpIntoLevel} theme={theme} barTrackBg={barTrackBg} cyanSoft={cyanSoft} />
            <MiniBar icon="◉" label="MP" value={`${mpValue}/100`} percent={mpValue} theme={theme} barTrackBg={barTrackBg} cyanSoft={cyanSoft} />
            <View style={styles.fatigueBox}>
              <Text style={[styles.fatigueIcon, { color: theme.textSoft }]}>◌</Text>
              <Text style={[styles.fatigueLabel, { color: theme.textMuted }]}>FATIGUE</Text>
              <Text style={[styles.fatigueValue, { color: theme.text }]}>0</Text>
            </View>
          </View>

          <View style={[styles.statsPanel, { backgroundColor: panelBg, borderColor: cyanSoft }]}>
            <View style={styles.statsCol}>
              <StatRow icon="✚" label="STR" value={stats.strength} theme={theme} />
              <StatRow icon="➤" label="FOC" value={stats.focus} theme={theme} />
            </View>
            <View style={[styles.statsDivider, { backgroundColor: theme.borderSoft }]} />
            <View style={styles.statsCol}>
              <StatRow icon="◈" label="INT" value={stats.intelligence} theme={theme} />
              <StatRow icon="♥" label="HAP" value={stats.happiness} theme={theme} />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function MiniBar({ icon, label, value, percent, theme, barTrackBg, cyanSoft }: {
  icon: string; label: string; value: string; percent: number;
  theme: ReturnType<typeof useSystemTheme>; barTrackBg: string; cyanSoft: string;
}) {
  return (
    <View style={styles.miniBlock}>
      <View style={styles.miniHeader}>
        <Text style={[styles.miniIcon, { color: theme.textSoft }]}>{icon}</Text>
        <Text style={[styles.miniLabel, { color: theme.textSoft }]}>{label}</Text>
      </View>
      <View style={[styles.barTrack, { backgroundColor: barTrackBg, borderColor: cyanSoft }]}>
        <View style={[styles.barFill, { width: `${percent}%` as any, backgroundColor: theme.blue }]} />
      </View>
      <Text style={[styles.miniValue, { color: theme.cyanBright }]}>{value}</Text>
    </View>
  );
}

function StatRow({ icon, label, value, theme }: {
  icon: string; label: string; value: number; theme: ReturnType<typeof useSystemTheme>;
}) {
  return (
    <View style={styles.statRow}>
      <Text style={[styles.statIcon, { color: theme.text }]}>{icon}</Text>
      <Text style={[styles.statLabel, { color: theme.text }]}>{label}</Text>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 10, marginBottom: 10 },
  outerShell: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 18, overflow: "hidden", borderWidth: 1 },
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
  avatarCol: { alignItems: "center", justifyContent: "flex-start", marginTop: -10 },
  levelBadge: { flexDirection: "row", alignItems: "baseline", gap: 4, marginBottom: 4 },
  levelNumber: { fontSize: 36, fontWeight: "900", lineHeight: 40 },
  levelLabel: { fontSize: 14, fontWeight: "900", letterSpacing: 1.4 },
  identityCol: { flex: 1, paddingLeft: 10, paddingTop: 6 },
  identityName: { fontSize: 15, marginBottom: 8 },
  identityJob: { fontSize: 22, fontWeight: "900", marginBottom: 8 },
  identityDivider: { width: "70%", height: 1, marginBottom: 8 },
  identityTitle: { fontSize: 13, lineHeight: 18 },
  middlePanel: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 14, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 },
  miniBlock: { flex: 1, marginRight: 10 },
  miniHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  miniIcon: { fontSize: 12, marginRight: 6 },
  miniLabel: { fontSize: 12, fontWeight: "900", letterSpacing: 1.2 },
  miniValue: { fontSize: 11, fontWeight: "700", marginTop: 6 },
  barTrack: { height: 10, borderRadius: 999, overflow: "hidden", borderWidth: 1 },
  barFill: { height: "100%" },
  fatigueBox: { width: 74, alignItems: "center", justifyContent: "center", paddingTop: 2 },
  fatigueIcon: { fontSize: 14, marginBottom: 4 },
  fatigueLabel: { fontSize: 10, fontWeight: "900", letterSpacing: 1, marginBottom: 4 },
  fatigueValue: { fontSize: 24, fontWeight: "900" },
  statsPanel: { borderWidth: 1, flexDirection: "row", paddingHorizontal: 10, paddingVertical: 16, minHeight: 180 },
  statsCol: { flex: 1, justifyContent: "space-around" },
  statsDivider: { width: 1, marginHorizontal: 10 },
  statRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  statIcon: { width: 20, fontSize: 13, textAlign: "center", marginRight: 4 },
  statLabel: { fontSize: 18, fontWeight: "900", width: 46 },
  statValue: { fontSize: 18, fontWeight: "900" },
});
