import React, { useEffect, useRef } from "react";
import { Animated, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import PackAvatar from "./PackAvatar";
import { AvatarConfig } from "../constants/avatar-pack";

const CLASS_COLORS: Record<string, string[]> = {
  Warrior:    ["#f87171","#fb923c","#fbbf24"],
  Sage:       ["#60a5fa","#3b82f6","#93c5fd"],
  Ranger:     ["#67e8f9","#38bdf8","#0ea5e9"],
  Guardian:   ["#4ade80","#86efac","#bbf7d0"],
  Shadow:     ["#a78bfa","#c084fc","#e879f9"],
  Unawakened: ["#67e8f9","#38bdf8","#818cf8"],
};

const STAT_ICONS: Record<string, string> = {
  strength: "STR", intelligence: "INT", focus: "FOC", happiness: "HAP",
};
const STAT_LABELS: Record<string, string> = {
  strength: "STR", intelligence: "INT", focus: "FOC", happiness: "HAP",
};
const STAT_COLORS: Record<string, string> = {
  strength: "#f87171", intelligence: "#60a5fa", focus: "#67e8f9", happiness: "#4ade80",
};

type StatReward = { strength: number; intelligence: number; focus: number; happiness: number } | null;
type Props = {
  visible: boolean; xpGained: number; playerClass: string;
  avatar: AvatarConfig; statReward?: StatReward; onDone: () => void;
  isPenalty?: boolean;
};

export default function RewardBurst({ visible, xpGained, playerClass, avatar, statReward, onDone, isPenalty }: Props) {
  const bgFade    = useRef(new Animated.Value(0)).current;
  const avScale   = useRef(new Animated.Value(0.6)).current;
  const auraScale = useRef(new Animated.Value(0.4)).current;
  const auraOp    = useRef(new Animated.Value(0)).current;
  const xpBounce  = useRef(new Animated.Value(0)).current;
  const statSlide = useRef(new Animated.Value(30)).current;
  const statOp    = useRef(new Animated.Value(0)).current;
  const exitFade  = useRef(new Animated.Value(1)).current;
  const animRef   = useRef<Animated.CompositeAnimation | null>(null);
  const tapCount  = useRef(0);
  const tapTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);

  const colors = isPenalty ? ["#f87171","#fb923c","#fbbf24"] : (CLASS_COLORS[playerClass] ?? CLASS_COLORS.Unawakened);

  const activeStats = statReward
    ? (Object.entries(statReward) as [string, number][]).filter(([, v]) => v > 0)
    : [];

  function skipAnimation() {
    animRef.current?.stop();
    Animated.timing(exitFade, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => onDone());
  }

  // Double-tap detection
  function handleTap() {
    tapCount.current += 1;
    if (tapTimer.current) clearTimeout(tapTimer.current);
    if (tapCount.current >= 2) {
      tapCount.current = 0;
      skipAnimation();
    } else {
      tapTimer.current = setTimeout(() => { tapCount.current = 0; }, 300);
    }
  }

  useEffect(() => {
    if (!visible) return;
    tapCount.current = 0;
    [bgFade, avScale, auraScale, auraOp, xpBounce, statSlide, statOp, exitFade].forEach(a => a.stopAnimation());
    bgFade.setValue(0); avScale.setValue(0.6); auraScale.setValue(0.4);
    auraOp.setValue(0); xpBounce.setValue(0); statSlide.setValue(30);
    statOp.setValue(0); exitFade.setValue(1);

    animRef.current = Animated.sequence([
      Animated.parallel([
        Animated.timing(bgFade,    { toValue: 1,    duration: 180, useNativeDriver: true }),
        Animated.spring(avScale,   { toValue: 1.08, useNativeDriver: true, damping: 12, stiffness: 180 }),
        Animated.timing(auraOp,    { toValue: 1,    duration: 220, useNativeDriver: true }),
        Animated.spring(auraScale, { toValue: 1.2,  useNativeDriver: true, damping: 8,  stiffness: 80 }),
      ]),
      Animated.spring(avScale,  { toValue: 1.0, useNativeDriver: true, damping: 14, stiffness: 200 }),
      Animated.spring(xpBounce, { toValue: 1,   useNativeDriver: true, damping: 10, stiffness: 200 }),
      Animated.parallel([
        Animated.timing(statOp,    { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(statSlide, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 220 }),
      ]),
      Animated.delay(900),
      Animated.timing(exitFade, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]);
    animRef.current.start(() => onDone());
  }, [visible, bgFade, avScale, auraScale, auraOp, xpBounce, statSlide, statOp, exitFade, onDone]);

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="none">
      <Pressable onPress={handleTap} style={{ flex: 1 }}>
        <Animated.View style={[s.bg, { opacity: Animated.multiply(bgFade, exitFade) }]}>

          {/* Skip button top-right */}
          <Pressable
            onPress={skipAnimation}
            style={s.skipBtn}
            hitSlop={16}>
            <Text style={s.skipTxt}>Skip ✕</Text>
          </Pressable>

          {/* Double-tap hint */}
          <Text style={s.tapHint}>Double-tap to skip</Text>

          {/* Aura clouds */}
          {[{ rx: 140, ry: 160, op: 0.55 },
            { rx: 100, ry: 120, op: 0.45 },
            { rx: 80,  ry: 100, op: 0.35 }].map((cfg, i) => (
            <Animated.View key={i} style={[s.auraCloud, {
              width: cfg.rx * 2, height: cfg.ry * 2, borderRadius: cfg.rx,
              backgroundColor: colors[i % colors.length],
              marginLeft: -cfg.rx, marginTop: -cfg.ry - 40,
              opacity: Animated.multiply(Animated.multiply(auraOp, exitFade), cfg.op),
              transform: [{ scale: auraScale }],
            }]}/>
          ))}

          {/* Avatar */}
          <Animated.View style={{ opacity: exitFade, transform: [{ scale: avScale }], marginBottom: 20 }}>
            <PackAvatar avatar={avatar} size={180} showAura cheer playerClass={playerClass}/>
          </Animated.View>

          {/* XP */}
          <Animated.View style={{
            opacity: exitFade,
            transform: [
              { scale: xpBounce },
              { translateY: xpBounce.interpolate({ inputRange: [0,1], outputRange: [40,0] }) },
            ],
            alignItems: "center", marginBottom: 20,
          }}>
            <Text style={[s.xpText, { color: colors[0] }]}>+{xpGained} XP</Text>
            <Text style={s.xpSub}>{isPenalty ? "Catch-up complete" : "Daily challenges complete"}</Text>
          </Animated.View>

          {/* Stat gains */}
          {activeStats.length > 0 && (
            <Animated.View style={[s.statRow, { opacity: statOp, transform: [{ translateY: statSlide }] }]}>
              {activeStats.map(([stat, val]) => (
                <View key={stat} style={s.statPill}>
                  <Text style={s.statIcon}>{STAT_ICONS[stat]}</Text>
                  <Text style={[s.statLabel, { color: STAT_COLORS[stat] }]}>{STAT_LABELS[stat]}</Text>
                  <Text style={[s.statVal,   { color: STAT_COLORS[stat] }]}>+{val}</Text>
                </View>
              ))}
            </Animated.View>
          )}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  bg:       { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", alignItems: "center", justifyContent: "center" },
  auraCloud:{ position: "absolute", top: "50%", left: "50%" },
  skipBtn:  { position: "absolute", top: 56, right: 20, backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  skipTxt:  { color: "#fff", fontWeight: "700", fontSize: 13 },
  tapHint:  { position: "absolute", bottom: 48, color: "rgba(255,255,255,0.3)", fontSize: 12 },
  xpText:   { fontSize: 52, fontWeight: "700", letterSpacing: 0.3, textAlign: "center" },
  xpSub:    { color: "#fff", fontSize: 16, fontWeight: "700", marginTop: 8, opacity: 0.8, letterSpacing: 0.3 },
  statRow:  { flexDirection: "row", gap: 12, flexWrap: "wrap", justifyContent: "center", paddingHorizontal: 24 },
  statPill: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  statIcon: { fontSize: 16 },
  statLabel:{ fontWeight: "700", fontSize: 13, letterSpacing: 0.5 },
  statVal:  { fontWeight: "700", fontSize: 15 },
});
