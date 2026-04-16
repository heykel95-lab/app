import React, { useEffect, useRef } from "react";
import {
    Animated,
    Easing,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import SystemTimerRing from "./SystemTimerRing";
import { useSystemTheme } from "../hooks/use-system-theme";

type QuestItem = {
  id: number;
  title: string;
  done: boolean;
};

type Props = {
  title: string;
  subtitle?: string;
  items: QuestItem[];
  penaltyActive?: boolean;
  showTimer?: boolean;
  remainingMs?: number;
  totalMs?: number;
  progressText: string;
  statusText: string;
  statusGood?: boolean;
  rewardText: string;
  rewardDisabled?: boolean;
  rewardClaimed?: boolean;
  onToggleItem: (id: number) => void;
  onClaimReward: () => void;
};

export default function SystemQuestBoard({
  title,
  subtitle,
  items,
  penaltyActive = false,
  showTimer = false,
  remainingMs = 0,
  totalMs = 1,
  progressText,
  statusText,
  statusGood = false,
  rewardText,
  rewardDisabled = false,
  rewardClaimed = false,
  onToggleItem,
  onClaimReward,
}: Props) {
  const theme = useSystemTheme();
  const shimmer = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    const shimmerLoop = Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 2600,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 0.75,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    shimmerLoop.start();
    glowLoop.start();

    return () => {
      shimmerLoop.stop();
      glowLoop.stop();
    };
  }, [shimmer, glowPulse]);

  const shimmerTranslate = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-260, 260],
  });

  const isLight = theme.mode === "light";
  const scanlineColor = isLight ? "rgba(2,132,199,0.07)" : "rgba(125,211,252,0.08)";
  const shimmerColor  = isLight ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.05)";

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[
          styles.outerGlow,
          penaltyActive ? styles.outerGlowPenalty : styles.outerGlowDaily,
          { opacity: glowPulse },
        ]}
      />

      <View style={[styles.board, penaltyActive && styles.boardPenalty, { backgroundColor: theme.panelStrong, borderColor: penaltyActive ? theme.danger : theme.borderStrong }]}>
        <View style={[styles.innerBorder, { borderColor: theme.borderStrong }]} />
        <View style={[styles.textureOverlay, { opacity: isLight ? 0.04 : 0.10 }]} />
        <View style={[styles.scanline1, { backgroundColor: scanlineColor }]} />
        <View style={[styles.scanline2, { backgroundColor: scanlineColor }]} />
        <View style={[styles.scanline3, { backgroundColor: scanlineColor }]} />

        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmer,
            { backgroundColor: shimmerColor, transform: [{ translateX: shimmerTranslate }, { rotate: "18deg" }] },
          ]}
        />

        <View style={[styles.corner, styles.cornerTL, { borderColor: penaltyActive ? theme.danger : theme.cyan }]} />
        <View style={[styles.corner, styles.cornerTR, { borderColor: penaltyActive ? theme.danger : theme.cyan }]} />
        <View style={[styles.corner, styles.cornerBL, { borderColor: penaltyActive ? theme.danger : theme.cyan }]} />
        <View style={[styles.corner, styles.cornerBR, { borderColor: penaltyActive ? theme.danger : theme.cyan }]} />

        <View style={[styles.sideGlowLeft, { backgroundColor: penaltyActive ? "rgba(248,113,113,0.14)" : theme.glowSoft }]} />
        <View style={[styles.sideGlowRight, { backgroundColor: penaltyActive ? "rgba(248,113,113,0.14)" : theme.glowSoft }]} />

        <View style={[styles.topTag, { backgroundColor: theme.panelStrong, borderColor: theme.chipBorder }]}>
          <Text style={[styles.topTagText, { color: theme.cyanBright }]}>QUEST INFO</Text>
        </View>

        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {!!subtitle && <Text style={[styles.subtitle, { color: theme.textMuted }]}>{subtitle}</Text>}

        <Text style={[styles.goal, { color: theme.cyanBright }]} >GOAL</Text>

        <View style={styles.list}>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => onToggleItem(item.id)}
              style={[styles.row, { borderBottomColor: theme.borderSoft }]}
            >
              <Text style={[styles.rowText, { color: theme.textSoft }, item.done && styles.rowTextDone]}>
                {item.title}
              </Text>
              <Text style={[styles.rowValue, { color: theme.textMuted }, item.done && styles.rowValueDone]}>
                {item.done ? "[COMPLETE]" : "[INCOMPLETE]"}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.statusBox, { backgroundColor: theme.panelSoft, borderColor: theme.borderStrong }]}>
          <Text style={[styles.progress, { color: theme.textSoft }]}>{progressText}</Text>
          <Text style={[styles.status, statusGood ? styles.good : styles.bad]}>
            {statusText}
          </Text>
        </View>

        <Text style={[styles.warning, { color: penaltyActive ? theme.danger : theme.textDim }]}>
          WARNING : FAILURE TO COMPLETE THE DAILY QUEST WILL RESULT IN A PENALTY.
        </Text>

        {showTimer && (
          <View style={styles.timerWrap}>
            <SystemTimerRing remainingMs={remainingMs} totalMs={totalMs} />
          </View>
        )}

        <Pressable
          onPress={onClaimReward}
          disabled={rewardDisabled}
          style={[
            styles.claimButton,
            rewardDisabled && styles.claimButtonDisabled,
            { backgroundColor: rewardClaimed ? theme.success : theme.blue },
            rewardClaimed && styles.claimButtonClaimed,
          ]}
        >
          <Text style={[styles.claimText, { color: "#ffffff" }]}>
            {rewardClaimed ? "REWARD CLAIMED" : rewardText}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const borderCyan = "#67e8f9";
const brightCyan = "#c9f7ff";

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    marginTop: 10,
    marginBottom: 6,
  },

  outerGlow: {
    position: "absolute",
    width: "94%",
    height: "104%",
    borderRadius: 28,
  },
  outerGlowDaily: {
    backgroundColor: "rgba(56, 189, 248, 0.08)",
  },
  outerGlowPenalty: {
    backgroundColor: "rgba(248, 113, 113, 0.08)",
  },

  board: {
    width: "94%",
    backgroundColor: "rgba(6, 18, 34, 0.92)",
    borderRadius: 22,
    paddingTop: 20,
    paddingHorizontal: 18,
    paddingBottom: 22,
    borderWidth: 1.4,
    borderColor: "rgba(103, 232, 249, 0.52)",
    overflow: "hidden",
    shadowColor: "#38bdf8",
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
  boardPenalty: {
    borderColor: "rgba(248, 113, 113, 0.42)",
    shadowColor: "#f87171",
  },

  innerBorder: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    bottom: 10,
    borderWidth: 1,
    borderColor: "rgba(147, 197, 253, 0.16)",
    borderRadius: 16,
  },

  textureOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.08,
    backgroundColor: "transparent",
  },

  scanline1: {
    position: "absolute",
    top: 40,
    left: -40,
    width: 420,
    height: 1,
    backgroundColor: "rgba(125, 211, 252, 0.08)",
    transform: [{ rotate: "17deg" }],
  },
  scanline2: {
    position: "absolute",
    top: 130,
    left: -60,
    width: 460,
    height: 1,
    backgroundColor: "rgba(125, 211, 252, 0.06)",
    transform: [{ rotate: "17deg" }],
  },
  scanline3: {
    position: "absolute",
    top: 220,
    left: -50,
    width: 440,
    height: 1,
    backgroundColor: "rgba(125, 211, 252, 0.05)",
    transform: [{ rotate: "17deg" }],
  },

  shimmer: {
    position: "absolute",
    top: -50,
    width: 80,
    height: 520,
    backgroundColor: "rgba(255,255,255,0.05)",
  },

  corner: {
    position: "absolute",
    width: 24,
    height: 24,
    borderColor: borderCyan,
  },
  cornerTL: {
    top: 8,
    left: 8,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cornerTR: {
    top: 8,
    right: 8,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cornerBL: {
    bottom: 8,
    left: 8,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cornerBR: {
    bottom: 8,
    right: 8,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },

  sideGlowLeft: {
    position: "absolute",
    left: 0,
    top: 24,
    bottom: 24,
    width: 2,
    backgroundColor: "rgba(103, 232, 249, 0.55)",
  },
  sideGlowRight: {
    position: "absolute",
    right: 0,
    top: 24,
    bottom: 24,
    width: 2,
    backgroundColor: "rgba(103, 232, 249, 0.55)",
  },

  topTag: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: borderCyan,
    borderRadius: 8,
    backgroundColor: "rgba(8, 18, 34, 0.9)",
    marginBottom: 16,
  },
  topTagText: {
    color: brightCyan,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },

  title: {
    textAlign: "center",
    color: "#f8fbff",
    fontSize: 22,
    fontWeight: "900",
    marginBottom: 6,
    letterSpacing: 1,
  },
  subtitle: {
    textAlign: "center",
    color: "#93c5fd",
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },

  goal: {
    textAlign: "center",
    color: brightCyan,
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 16,
    textShadowColor: "rgba(201,247,255,0.35)",
    textShadowRadius: 8,
  },

  list: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(96, 165, 250, 0.14)",
  },
  rowText: {
    flex: 1,
    color: "#dbeafe",
    fontSize: 14,
    lineHeight: 20,
    paddingRight: 12,
  },
  rowTextDone: {
    color: "#86efac",
  },
  rowValue: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700",
  },
  rowValueDone: {
    color: "#22c55e",
  },

  statusBox: {
    marginTop: 16,
    marginBottom: 8,
  },
  progress: {
    textAlign: "center",
    color: "#dbeafe",
    fontWeight: "700",
    marginBottom: 6,
  },
  status: {
    textAlign: "center",
    fontWeight: "800",
  },
  good: {
    color: "#22c55e",
  },
  bad: {
    color: "#f59e0b",
  },

  warning: {
    marginTop: 12,
    textAlign: "center",
    color: "#f87171",
    fontSize: 11,
    lineHeight: 16,
    fontWeight: "700",
  },

  timerWrap: {
    marginTop: 18,
    alignItems: "center",
  },

  claimButton: {
    marginTop: 18,
    backgroundColor: "rgba(14, 165, 233, 0.16)",
    borderWidth: 1,
    borderColor: borderCyan,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  claimButtonDisabled: {
    backgroundColor: "rgba(51, 65, 85, 0.75)",
    borderColor: "#475569",
  },
  claimButtonClaimed: {
    backgroundColor: "rgba(34, 197, 94, 0.16)",
    borderColor: "#22c55e",
  },
  claimText: {
    color: "#f8fbff",
    fontWeight: "900",
    letterSpacing: 0.6,
  },
});