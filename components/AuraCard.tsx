import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { AvatarConfig } from "../constants/avatar-pack";
import { systemTheme } from "../constants/system-theme";
import PackAvatar from "./PackAvatar";
import SystemPanel from "./SystemPanel";

type Props = {
  level: number;
  auraName: string;
  auraNote: string;
  auraAccent: string;
  auraGlow: string;
  missionStreakCount: number;
  xpIntoLevel: number;
  xpMultiplier: number;
  profileName: string;
  playerClass: string;
  avatar: AvatarConfig;
  stats: {
    strength: number;
    intelligence: number;
    focus: number;
    happiness: number;
  };
};

export default function AuraCard({
  level,
  auraName,
  auraNote,
  auraAccent,
  auraGlow,
  missionStreakCount,
  xpIntoLevel,
  xpMultiplier,
  profileName,
  playerClass,
  avatar,
  stats,
}: Props) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0.14)).current;
  const idleFloat = useRef(new Animated.Value(0)).current;
  const idleScale = useRef(new Animated.Value(1)).current;

  const auraActive = missionStreakCount >= 3;

  const statTotal = useMemo(
    () => stats.strength + stats.intelligence + stats.focus + stats.happiness,
    [stats]
  );

  useEffect(() => {
    const idleLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(idleFloat, {
            toValue: -5,
            duration: 1900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(idleScale, {
            toValue: 1.018,
            duration: 1900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ]),
        Animated.parallel([
          Animated.timing(idleFloat, {
            toValue: 0,
            duration: 1900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(idleScale, {
            toValue: 1,
            duration: 1900,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ]),
      ])
    );

    idleLoop.start();
    return () => idleLoop.stop();
  }, [idleFloat, idleScale]);

  useEffect(() => {
    scaleAnim.stopAnimation();
    opacityAnim.stopAnimation();

    if (!auraActive) {
      scaleAnim.setValue(1);
      opacityAnim.setValue(0.14);
      return;
    }

    const maxOpacity = Math.min(0.72, 0.3 + missionStreakCount * 0.05);
    const speed = Math.max(950, 1700 - missionStreakCount * 85);

    const auraLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1.08,
            duration: speed,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(opacityAnim, {
            toValue: maxOpacity,
            duration: speed,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: speed,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.2,
            duration: speed,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ]),
      ])
    );

    auraLoop.start();
    return () => auraLoop.stop();
  }, [auraActive, missionStreakCount, scaleAnim, opacityAnim]);

  return (
    <SystemPanel title="STATUS WINDOW">
      <View style={styles.heroTopRow}>
        <View>
          <Text style={styles.heroName}>{profileName || "Unnamed Hero"}</Text>
          <Text style={styles.heroClass}>Class: {playerClass}</Text>
        </View>

        <View style={styles.levelBadge}>
          <Text style={styles.levelBadgeText}>LVL {level}</Text>
        </View>
      </View>

      <View style={styles.mainRow}>
        <View style={styles.leftColumn}>
          <View style={styles.avatarZone}>
            <Animated.View
              style={[
                styles.auraBackWave,
                {
                  backgroundColor: auraGlow,
                  opacity: opacityAnim,
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            />

            <Animated.View
              style={[
                styles.auraBackWaveTwo,
                {
                  borderColor: auraAccent,
                  opacity: opacityAnim,
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            />

            <Animated.View
              style={[
                styles.auraOuter,
                {
                  borderColor: auraAccent,
                  shadowColor: auraGlow,
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            >
              <View style={[styles.auraInnerRing, { borderColor: auraAccent }]}>
                <Animated.View
                  style={{
                    transform: [{ translateY: idleFloat }, { scale: idleScale }],
                  }}
                >
                  <PackAvatar avatar={avatar} size={108} />
                </Animated.View>
              </View>
            </Animated.View>
          </View>

          <Text style={[styles.auraTitle, { color: auraAccent }]}>{auraName}</Text>
          <Text style={styles.auraNote}>{auraNote}</Text>
          <Text style={styles.auraValue}>
            Completed Missions: {missionStreakCount}
          </Text>
        </View>

        <View style={styles.rightColumn}>
          <Text style={styles.statSectionTitle}>Character Attributes</Text>

          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Strength</Text>
            <Text style={styles.statValue}>{stats.strength}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Intelligence</Text>
            <Text style={styles.statValue}>{stats.intelligence}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Focus</Text>
            <Text style={styles.statValue}>{stats.focus}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Happiness</Text>
            <Text style={styles.statValue}>{stats.happiness}</Text>
          </View>

          <View style={styles.statTotalBox}>
            <Text style={styles.statTotalLabel}>System Power</Text>
            <Text style={styles.statTotalValue}>{statTotal}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.xpPanel}>
            <Text style={styles.levelText}>XP: {xpIntoLevel} / 100</Text>
            <View style={styles.xpBar}>
              <View style={[styles.xpFill, { width: `${xpIntoLevel}%` }]} />
            </View>
          </View>

          <View style={styles.multiplierBox}>
            <Text style={styles.multiplierLabel}>XP Multiplier</Text>
            <Text
              style={[
                styles.multiplierValue,
                xpMultiplier < 1
                  ? styles.multiplierPenalty
                  : styles.multiplierNormal,
              ]}
            >
              x{xpMultiplier.toFixed(2)}
            </Text>
          </View>
        </View>
      </View>
    </SystemPanel>
  );
}

const styles = StyleSheet.create({
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  heroName: {
    color: systemTheme.text,
    fontSize: 22,
    fontWeight: "800",
  },
  heroClass: {
    color: systemTheme.textMuted,
    marginTop: 4,
  },
  levelBadge: {
    backgroundColor: "#1d4ed8",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#60a5fa",
  },
  levelBadgeText: {
    color: "#ffffff",
    fontWeight: "800",
  },
  mainRow: {
    flexDirection: "row",
    gap: 14,
  },
  leftColumn: {
    flex: 1.1,
    alignItems: "center",
  },
  rightColumn: {
    flex: 0.9,
    backgroundColor: "rgba(6, 18, 34, 0.9)",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#17314f",
  },
  avatarZone: {
    height: 210,
    width: 210,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  auraBackWave: {
    position: "absolute",
    width: 194,
    height: 194,
    borderRadius: 97,
  },
  auraBackWaveTwo: {
    position: "absolute",
    width: 174,
    height: 174,
    borderRadius: 87,
    borderWidth: 2,
  },
  auraOuter: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.03)",
    shadowOpacity: 1,
    shadowRadius: 26,
    shadowOffset: { width: 0, height: 0 },
    elevation: 14,
  },
  auraInnerRing: {
    width: 134,
    height: 134,
    borderRadius: 67,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.035)",
  },
  auraTitle: {
    textAlign: "center",
    fontSize: 20,
    fontWeight: "800",
    marginTop: 4,
  },
  auraNote: {
    color: "#9dc0df",
    marginTop: 6,
    textAlign: "center",
    fontSize: 14,
  },
  auraValue: {
    color: "#e2f3ff",
    marginTop: 10,
    textAlign: "center",
    fontWeight: "700",
    fontSize: 13,
  },
  statSectionTitle: {
    color: "#dff6ff",
    fontWeight: "800",
    fontSize: 14,
    marginBottom: 10,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 7,
  },
  statLabel: {
    color: "#89a9ca",
    fontSize: 13,
  },
  statValue: {
    color: "#f8fbff",
    fontSize: 15,
    fontWeight: "800",
  },
  statTotalBox: {
    marginTop: 8,
    backgroundColor: "rgba(14, 165, 233, 0.10)",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "rgba(125, 211, 252, 0.18)",
  },
  statTotalLabel: {
    color: "#9dc0df",
    fontWeight: "700",
  },
  statTotalValue: {
    color: "#67e8f9",
    fontWeight: "800",
  },
  divider: {
    height: 1,
    backgroundColor: "#17314f",
    marginVertical: 10,
  },
  xpPanel: {
    marginTop: 4,
  },
  levelText: {
    color: "#dff6ff",
    marginBottom: 8,
    fontWeight: "700",
    fontSize: 13,
  },
  xpBar: {
    height: 10,
    backgroundColor: "#102338",
    borderRadius: 999,
    overflow: "hidden",
  },
  xpFill: {
    height: "100%",
    backgroundColor: "#38bdf8",
    borderRadius: 999,
  },
  multiplierBox: {
    marginTop: 14,
    alignItems: "flex-start",
  },
  multiplierLabel: {
    color: "#89a9ca",
    fontSize: 12,
  },
  multiplierValue: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: "800",
  },
  multiplierPenalty: {
    color: "#fb923c",
  },
  multiplierNormal: {
    color: "#22c55e",
  },
});