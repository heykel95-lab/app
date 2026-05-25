/**
 * AuraFlame — Wind-driven heat-rising smoke aura.
 * 
 * Design: The aura stays WITHIN the avatar card bounds (no overflow).
 * All gradients use a "hollow center" approach — transparent at the body center,
 * colored only at the edges. This prevents collision with the body.
 * 
 * Smoke behavior: multiple offset gradient ellipses animate independently,
 * simulating smoke pushed by wind — they drift horizontally while rising.
 * Each layer has a different speed, direction offset and opacity to create depth.
 */
import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";

export const AURA_LEVEL_COLORS: Record<number, { primary: string; secondary: string; tertiary: string }> = {
  0: { primary: "#38bdf8", secondary: "#0891b2", tertiary: "#0e4a6a" },
  1: { primary: "#22d3ee", secondary: "#0891b2", tertiary: "#164e63" },
  2: { primary: "#4ade80", secondary: "#16a34a", tertiary: "#14532d" },
  3: { primary: "#fbbf24", secondary: "#d97706", tertiary: "#78350f" },
  4: { primary: "#fb923c", secondary: "#dc2626", tertiary: "#7f1d1d" },
  5: { primary: "#c084fc", secondary: "#7c3aed", tertiary: "#4c1d95" },
};

type Props = { color: string; size: number; height: number; auraLevel?: number };

// Drifting smoke layer — moves horizontally (wind) while opacity pulses (turbulence)
function SmokeLayer({
  children, duration, delay, driftX, minOp, maxOp, minScaleY, maxScaleY,
}: {
  children: React.ReactNode; duration: number; delay: number;
  driftX: number; minOp: number; maxOp: number; minScaleY: number; maxScaleY: number;
}) {
  const op     = useRef(new Animated.Value(minOp)).current;
  const tx     = useRef(new Animated.Value(0)).current;
  const scaleY = useRef(new Animated.Value(minScaleY)).current;

  useEffect(() => {
    // Opacity turbulence loop
    const opLoop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(op, { toValue: maxOp, duration: duration * 0.55, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(op, { toValue: minOp, duration: duration * 0.45, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    // Horizontal drift (wind) — goes one way then back, slightly asymmetric
    const driftLoop = Animated.loop(Animated.sequence([
      Animated.timing(tx, { toValue: driftX, duration: duration * 0.6, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(tx, { toValue: -driftX * 0.4, duration: duration * 0.4, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    // Vertical scale — smoke rising and expanding
    const scaleLoop = Animated.loop(Animated.sequence([
      Animated.timing(scaleY, { toValue: maxScaleY, duration: duration * 0.65, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(scaleY, { toValue: minScaleY, duration: duration * 0.35, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    opLoop.start(); driftLoop.start(); scaleLoop.start();
    return () => { opLoop.stop(); driftLoop.stop(); scaleLoop.stop(); };
  }, [delay, driftX, duration, maxOp, maxScaleY, minOp, minScaleY, op, scaleY, tx]);

  return (
    <Animated.View style={[StyleSheet.absoluteFillObject, {
      opacity: op,
      transform: [{ translateX: tx }, { scaleY }],
    }]}>
      {children}
    </Animated.View>
  );
}

export default function AuraFlame({ color, size, height, auraLevel = 0 }: Props) {
  const W = 200, H = 240;
  const lvl = AURA_LEVEL_COLORS[Math.min(auraLevel, 5)];
  const c1 = color;
  const c2 = lvl.secondary;
  const c3 = lvl.tertiary;

  // Intensity scales with aura level
  const base = 0.52 + Math.min(auraLevel, 5) * 0.08; // 0.52 → 0.92 — always visible

  return (
    // overflow:hidden keeps aura inside the avatar card frame
    <View style={{ position: "absolute", top: 0, left: 0, width: size, height, overflow: "hidden" }} pointerEvents="none">

      {/* ── LAYER 1: Outer ring — hollow center, colored edges ── */}
      {/* Transparent at body center (0-35%), color at edges (55-80%), fades out */}
      <SmokeLayer duration={2800} delay={0} driftX={6} minOp={base * 0.55} maxOp={base * 0.95} minScaleY={0.92} maxScaleY={1.08}>
        <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFillObject}>
          <Defs>
            <RadialGradient id="ring_a" cx="50%" cy="46%" r="52%">
              <Stop offset="0%"   stopColor={c1} stopOpacity="0"/>
              <Stop offset="32%"  stopColor={c1} stopOpacity="0"/>
              <Stop offset="52%"  stopColor={c1} stopOpacity={`${base * 0.35}`}/>
              <Stop offset="70%"  stopColor={c1} stopOpacity={`${base * 0.65}`}/>
              <Stop offset="88%"  stopColor={c2} stopOpacity={`${base * 0.4}`}/>
              <Stop offset="100%" stopColor={c2} stopOpacity="0"/>
            </RadialGradient>
          </Defs>
          <Ellipse cx={100} cy={110} rx={105} ry={118} fill="url(#ring_a)"/>
        </Svg>
      </SmokeLayer>

      {/* ── LAYER 2: Left smoke plume — drifts left and rises ── */}
      <SmokeLayer duration={1900} delay={300} driftX={-8} minOp={base * 0.4} maxOp={base * 0.85} minScaleY={0.85} maxScaleY={1.18}>
        <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFillObject}>
          <Defs>
            <RadialGradient id="lplume" cx="8%" cy="52%" r="62%">
              <Stop offset="0%"   stopColor={c1} stopOpacity={`${base * 0.7}`}/>
              <Stop offset="35%"  stopColor={c2} stopOpacity={`${base * 0.45}`}/>
              <Stop offset="65%"  stopColor={c1} stopOpacity={`${base * 0.18}`}/>
              <Stop offset="100%" stopColor={c1} stopOpacity="0"/>
            </RadialGradient>
          </Defs>
          <Ellipse cx={-15} cy={125} rx={120} ry={105} fill="url(#lplume)"/>
        </Svg>
      </SmokeLayer>

      {/* ── LAYER 3: Right smoke plume — drifts right ── */}
      <SmokeLayer duration={2200} delay={600} driftX={9} minOp={base * 0.38} maxOp={base * 0.82} minScaleY={0.87} maxScaleY={1.15}>
        <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFillObject}>
          <Defs>
            <RadialGradient id="rplume" cx="92%" cy="52%" r="62%">
              <Stop offset="0%"   stopColor={c2} stopOpacity={`${base * 0.7}`}/>
              <Stop offset="35%"  stopColor={c1} stopOpacity={`${base * 0.45}`}/>
              <Stop offset="65%"  stopColor={c2} stopOpacity={`${base * 0.18}`}/>
              <Stop offset="100%" stopColor={c2} stopOpacity="0"/>
            </RadialGradient>
          </Defs>
          <Ellipse cx={215} cy={125} rx={120} ry={105} fill="url(#rplume)"/>
        </Svg>
      </SmokeLayer>

      {/* ── LAYER 4: Crown rising smoke — rises upward, slight left drift ── */}
      <SmokeLayer duration={1600} delay={100} driftX={-5} minOp={base * 0.35} maxOp={base * 0.78} minScaleY={0.72} maxScaleY={1.32}>
        <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFillObject}>
          <Defs>
            <RadialGradient id="crown" cx="50%" cy="2%" r="60%">
              <Stop offset="0%"   stopColor={c3} stopOpacity={`${base * 0.65}`}/>
              <Stop offset="40%"  stopColor={c1} stopOpacity={`${base * 0.35}`}/>
              <Stop offset="80%"  stopColor={c1} stopOpacity={`${base * 0.1}`}/>
              <Stop offset="100%" stopColor={c1} stopOpacity="0"/>
            </RadialGradient>
          </Defs>
          <Ellipse cx={100} cy={0} rx={85} ry={95} fill="url(#crown)"/>
        </Svg>
      </SmokeLayer>

      {/* ── LAYER 5: Ground heat mist — pools at feet, slight right drift ── */}
      <SmokeLayer duration={3200} delay={400} driftX={7} minOp={base * 0.3} maxOp={base * 0.65} minScaleY={0.88} maxScaleY={1.12}>
        <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFillObject}>
          <Defs>
            <RadialGradient id="ground" cx="50%" cy="100%" r="55%">
              <Stop offset="0%"   stopColor={c1} stopOpacity={`${base * 0.55}`}/>
              <Stop offset="45%"  stopColor={c2} stopOpacity={`${base * 0.3}`}/>
              <Stop offset="100%" stopColor={c2} stopOpacity="0"/>
            </RadialGradient>
          </Defs>
          <Ellipse cx={100} cy={240} rx={95} ry={48} fill="url(#ground)"/>
        </Svg>
      </SmokeLayer>

      {/* ── LAYER 6: Secondary color wisps — offset, fast turbulence ── */}
      <SmokeLayer duration={1300} delay={700} driftX={-10} minOp={base * 0.2} maxOp={base * 0.52} minScaleY={0.8} maxScaleY={1.25}>
        <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFillObject}>
          <Defs>
            <RadialGradient id="wisp1" cx="22%" cy="38%" r="50%">
              <Stop offset="0%"   stopColor={c3} stopOpacity={`${base * 0.5}`}/>
              <Stop offset="100%" stopColor={c3} stopOpacity="0"/>
            </RadialGradient>
            <RadialGradient id="wisp2" cx="78%" cy="68%" r="45%">
              <Stop offset="0%"   stopColor={c2} stopOpacity={`${base * 0.45}`}/>
              <Stop offset="100%" stopColor={c2} stopOpacity="0"/>
            </RadialGradient>
          </Defs>
          <Ellipse cx={44}  cy={92}  rx={80} ry={90}  fill="url(#wisp1)"/>
          <Ellipse cx={156} cy={163} rx={75} ry={82}  fill="url(#wisp2)"/>
        </Svg>
      </SmokeLayer>

    </View>
  );
}
