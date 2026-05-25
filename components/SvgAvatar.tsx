/**
 * SvgAvatar — High-quality anime-style portrait avatar for ARISE.
 * Full bust portrait: head, neck, shoulders, torso, forearms visible.
 * Canvas: 200 × 280 (taller to show more body)
 */

import React, { memo, useEffect, useMemo, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, {
  Circle, Defs, Ellipse, G, LinearGradient, Path,
  RadialGradient, Rect, Stop,
} from "react-native-svg";
import { AvatarConfig } from "../constants/avatar-pack";

// ── Canvas ─────────────────────────────────────────────────────────────────────
const W = 200;
const H = 280;  // taller canvas to show torso + forearms

// ── Palettes ───────────────────────────────────────────────────────────────────
const SKIN_BASE:      Record<AvatarConfig["skinTone"], string> = { light:"#f5c5a3", tan:"#e8a87c", brown:"#c07d44", dark:"#8b5a2b" };
const SKIN_SHADOW:    Record<AvatarConfig["skinTone"], string> = { light:"#d9956a", tan:"#c4733a", brown:"#8b5a2b", dark:"#5c3318" };
const SKIN_HIGHLIGHT: Record<AvatarConfig["skinTone"], string> = { light:"#fde8d8", tan:"#f2c49a", brown:"#d9956a", dark:"#a87048" };
const HAIR_BASE:      Record<AvatarConfig["hairColor"], string> = { black:"#1a1a2e", brown:"#6b3a2a", blonde:"#c9962a", silver:"#b8bcc8" };
const HAIR_HIGHLIGHT: Record<AvatarConfig["hairColor"], string> = { black:"#3d3d5c", brown:"#9c6040", blonde:"#f0d060", silver:"#e8eaf0" };
const OUTFIT_BASE:    Record<AvatarConfig["outfitStyle"], string> = {
  starter:"#2d3748", hunter:"#1a3a5c", shadow:"#0d0820",
  elegant:"#4a1060", sporty:"#1a4a3a", mystic:"#1a1a4a",
};
const OUTFIT_MID:  Record<AvatarConfig["outfitStyle"], string> = {
  starter:"#4a5568", hunter:"#2a5a8c", shadow:"#2d1a4a",
  elegant:"#7a3090", sporty:"#2a7a5a", mystic:"#3a3a8a",
};
const OUTFIT_ACC:  Record<AvatarConfig["outfitStyle"], string> = {
  starter:"#718096", hunter:"#4a9fd4", shadow:"#7c3aed",
  elegant:"#e879b0", sporty:"#4ade80", mystic:"#818cf8",
};
const EYE_COLORS: Record<string, string> = {
  brown:"#7a4a20", blue:"#3a80c0", green:"#3a8a50",
  gray:"#6a7888", hazel:"#8a6a30", amber:"#c08820",
};
const CLASS_AURA: Record<string, string> = {
  Unawakened:"#67e8f9", Warrior:"#f87171", Sage:"#60a5fa",
  Ranger:"#67e8f9", Guardian:"#4ade80", Shadow:"#a78bfa",
};

const CLASS_THEME: Record<string, { bg: string; soft: string; accent: string; deep: string }> = {
  Unawakened: { bg: "#06101f", soft: "#0ea5e9", accent: "#67e8f9", deep: "#020817" },
  Warrior:   { bg: "#140807", soft: "#ef4444", accent: "#f87171", deep: "#050202" },
  Sage:      { bg: "#070b1f", soft: "#3b82f6", accent: "#60a5fa", deep: "#020617" },
  Ranger:    { bg: "#041219", soft: "#06b6d4", accent: "#67e8f9", deep: "#021016" },
  Guardian:  { bg: "#041109", soft: "#22c55e", accent: "#4ade80", deep: "#020804" },
  Shadow:    { bg: "#060310", soft: "#7c3aed", accent: "#a78bfa", deep: "#020106" },
};

// ── Main component ─────────────────────────────────────────────────────────────
function SvgAvatarBase({ avatar, size = 160, playerClass = "Unawakened", showAura = true }: {
  avatar: AvatarConfig; size?: number; playerClass?: string; showAura?: boolean;
}) {
  const skin    = useMemo(() => SKIN_BASE[avatar.skinTone],      [avatar.skinTone]);
  const skinSh  = useMemo(() => SKIN_SHADOW[avatar.skinTone],    [avatar.skinTone]);
  const skinHl  = useMemo(() => SKIN_HIGHLIGHT[avatar.skinTone], [avatar.skinTone]);
  const hair    = useMemo(() => HAIR_BASE[avatar.hairColor],     [avatar.hairColor]);
  const hairHl  = useMemo(() => HAIR_HIGHLIGHT[avatar.hairColor],[avatar.hairColor]);
  const outfit  = useMemo(() => OUTFIT_BASE[avatar.outfitStyle], [avatar.outfitStyle]);
  const outfitM = useMemo(() => OUTFIT_MID[avatar.outfitStyle],  [avatar.outfitStyle]);
  const outfitA = useMemo(() => OUTFIT_ACC[avatar.outfitStyle],  [avatar.outfitStyle]);
  const eyeCol  = useMemo(() => EYE_COLORS[(avatar as any).eyeColor ?? "brown"], [avatar]);
  const aura    = useMemo(() => CLASS_AURA[playerClass] ?? CLASS_AURA.Unawakened, [playerClass]);
  const gender  = useMemo(() => (avatar as any).gender ?? "male", [avatar]);
  const isFem   = gender === "female";

  const floatAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!showAura) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(floatAnim, { toValue: -4, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(floatAnim, { toValue: 0,  duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [showAura, floatAnim]);

  const svgH = size * (H / W);

  return (
    <View style={{ width: size, height: svgH }}>
      <Animated.View style={{
        position: "absolute", top: 0, left: 0,
        width: size, height: svgH,
        transform: [{ translateY: floatAnim }],
      }}>
        <Svg width={size} height={svgH} viewBox={`0 0 ${W} ${H}`}>
          <Defs>
            <RadialGradient id="skinFace" cx="40%" cy="35%" r="56%">
              <Stop offset="0%"   stopColor={skinHl}/>
              <Stop offset="52%"  stopColor={skin}/>
              <Stop offset="100%" stopColor={skinSh}/>
            </RadialGradient>
            <LinearGradient id="neckGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%"   stopColor={skinSh}/>
              <Stop offset="28%"  stopColor={skin}/>
              <Stop offset="72%"  stopColor={skin}/>
              <Stop offset="100%" stopColor={skinSh}/>
            </LinearGradient>
            <LinearGradient id="outfitGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%"   stopColor={outfitM}/>
              <Stop offset="100%" stopColor={outfit}/>
            </LinearGradient>
            <LinearGradient id="armGradL" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%"   stopColor={skinSh}/>
              <Stop offset="35%"  stopColor={skin}/>
              <Stop offset="100%" stopColor={skinSh}/>
            </LinearGradient>
            <LinearGradient id="armGradR" x1="1" y1="0" x2="0" y2="0">
              <Stop offset="0%"   stopColor={skinSh}/>
              <Stop offset="35%"  stopColor={skin}/>
              <Stop offset="100%" stopColor={skinSh}/>
            </LinearGradient>
            <LinearGradient id="hairGrad" x1="0.3" y1="0" x2="0.7" y2="1">
              <Stop offset="0%"   stopColor={hairHl}/>
              <Stop offset="45%"  stopColor={hair}/>
              <Stop offset="100%" stopColor={hair} stopOpacity="0.8"/>
            </LinearGradient>
            <RadialGradient id="eyeWhite" cx="38%" cy="30%" r="65%">
              <Stop offset="0%"   stopColor="#ffffff"/>
              <Stop offset="100%" stopColor="#ddeeff"/>
            </RadialGradient>
            <RadialGradient id="bgFallback" cx="50%" cy="55%" r="55%">
              <Stop offset="0%"   stopColor={aura} stopOpacity="0.1"/>
              <Stop offset="100%" stopColor="#020817" stopOpacity="0"/>
            </RadialGradient>
          </Defs>

          {/* ── BACKGROUND ── */}
          <ClassBackground playerClass={playerClass} aura={aura} W={W} H={H}/>
          {!showAura && <Rect x="0" y="0" width={W} height={H} fill="url(#bgFallback)" rx="20" opacity={0.4}/>}
          {/* Frame */}
          <Rect x="1" y="1" width={W-2} height={H-2} rx="19" fill="none" stroke={aura} strokeWidth="1.5" strokeOpacity="0.45"/>
          <Path d="M 1 20 V 1 H 20" stroke={aura} strokeWidth="2.5" fill="none" strokeOpacity="0.85" strokeLinecap="round"/>
          <Path d={`M ${W-1} 20 V 1 H ${W-20}`} stroke={aura} strokeWidth="2.5" fill="none" strokeOpacity="0.85" strokeLinecap="round"/>
          <Path d={`M 1 ${H-20} V ${H-1} H 20`} stroke={aura} strokeWidth="2.5" fill="none" strokeOpacity="0.85" strokeLinecap="round"/>
          <Path d={`M ${W-1} ${H-20} V ${H-1} H ${W-20}`} stroke={aura} strokeWidth="2.5" fill="none" strokeOpacity="0.85" strokeLinecap="round"/>

          {/* ── TORSO + ARMS (rendered first, behind everything) ── */}
          <TorsoAndArms outfit={outfit} outfitM={outfitM} outfitA={outfitA} skin={skin} skinSh={skinSh} skinHl={skinHl} isFemale={isFem}/>

          {/* ── NECK ── */}
          <Path d="M 88 156 Q 84 168 86 180 Q 94 185 100 185 Q 106 185 114 180 Q 116 168 112 156 Z" fill="url(#neckGrad)"/>
          <Ellipse cx={100} cy={170} rx={5} ry={8} fill={skinHl} opacity={0.2}/>
          {/* Collarbone hints */}
          <Path d="M 86 182 Q 94 178 100 177 Q 106 178 114 182" stroke={skinSh} strokeWidth="1.2" fill="none" strokeOpacity="0.5"/>

          {/* ── EARS ── */}
          <EarPair skin={skin} skinSh={skinSh}/>

          {/* ── HEAD ── */}
          <HeadShape faceType={avatar.faceType} isFemale={isFem}/>

          {/* ── HAIR BACK ── */}
          <HairBack hairStyle={avatar.hairStyle} hair={hair} hairHl={hairHl} hairGrad="url(#hairGrad)" isFemale={isFem}/>

          {/* ── FACE ── */}
          <FaceFeatures skinTone={avatar.skinTone} skin={skin} skinSh={skinSh} skinHl={skinHl} eyeColor={eyeCol} isFemale={isFem}/>

          {/* ── EYEBROWS ── */}
          <Eyebrows hair={hair} hairColor={avatar.hairColor} isFemale={isFem}/>

          {/* ── HAIR FRONT ── */}
          <HairFront hairStyle={avatar.hairStyle} hair={hair} hairHl={hairHl} hairGrad="url(#hairGrad)" isFemale={isFem}/>

          {/* ── BEARD ── */}
          {!isFem && avatar.beardStyle !== "none" && <Beard beardStyle={avatar.beardStyle} hair={hair} hairHl={hairHl}/>}

          {/* AO under chin */}
          <Ellipse cx={100} cy={180} rx={12} ry={3} fill="#000" opacity={0.12}/>
        </Svg>
      </Animated.View>
    </View>
  );
}

export default memo(SvgAvatarBase);

// ── CLASS BACKGROUNDS ─────────────────────────────────────────────────────────
function ClassBackground({ playerClass, aura, W, H }: { playerClass: string; aura: string; W: number; H: number }) {
  const theme = CLASS_THEME[playerClass] ?? CLASS_THEME.Unawakened;
  const centerGlow = (
    <>
      <Circle cx={W / 2} cy={H * 0.43} r={76} fill={theme.soft} opacity={0.08}/>
      <Circle cx={W / 2} cy={H * 0.48} r={48} fill={theme.accent} opacity={0.055}/>
      <Rect x="0" y={H * 0.72} width={W} height={H * 0.28} fill={theme.deep} opacity={0.38}/>
    </>
  );
  if (playerClass === "Warrior") return (
    <G>
      <Rect x="0" y="0" width={W} height={H} fill={theme.bg} rx="20"/>
      {centerGlow}
      {[-34,-12,10,32,54].map((o,i) => <Path key={i} d={`M ${o} 0 L ${o+60} ${H}`} stroke={theme.accent} strokeOpacity="0.075" strokeWidth="10"/>)}
      <Path d={`M 100 28 L 126 64 L 112 64 L 134 112 L 98 78 L 72 112 L 88 64 L 74 64 Z`} fill={theme.accent} opacity={0.08}/>
    </G>
  );
  if (playerClass === "Sage") return (
    <G>
      <Rect x="0" y="0" width={W} height={H} fill={theme.bg} rx="20"/>
      {centerGlow}
      {[46,72,102].map((r,i) => <Path key={i} d={`M ${W/2-r} ${H*0.43} a${r} ${r} 0 1 0 ${r*2} 0 a${r} ${r} 0 1 0 ${-r*2} 0`} stroke={theme.accent} strokeOpacity={0.06 + i * 0.015} strokeWidth="1.4" fill="none"/>)}
      {[0,1,2,3].map(i => <Path key={i} d={`M ${42 + i * 38} 38 L ${52 + i * 38} 58 L ${42 + i * 38} 78 L ${32 + i * 38} 58 Z`} stroke={theme.accent} strokeOpacity="0.07" strokeWidth="1" fill="none"/>)}
    </G>
  );
  if (playerClass === "Ranger") return (
    <G>
      <Rect x="0" y="0" width={W} height={H} fill={theme.bg} rx="20"/>
      {centerGlow}
      <Path d={`M ${W/2} 12 V ${H-18}`} stroke={theme.accent} strokeOpacity="0.08" strokeWidth="1"/>
      <Path d={`M 16 ${H*0.45} H ${W-16}`} stroke={theme.accent} strokeOpacity="0.08" strokeWidth="1"/>
      {[28,56,82].map((r,i) => <Path key={i} d={`M ${W/2-r} ${H*0.45} a${r} ${r} 0 1 0 ${r*2} 0 a${r} ${r} 0 1 0 ${-r*2} 0`} stroke={theme.accent} strokeOpacity={0.05 + i * 0.012} strokeWidth="1" fill="none"/>)}
      <Path d="M 36 62 L 74 50 L 64 60 L 74 70 Z" fill={theme.accent} opacity={0.09}/>
      <Path d="M 164 62 L 126 50 L 136 60 L 126 70 Z" fill={theme.accent} opacity={0.09}/>
    </G>
  );
  if (playerClass === "Guardian") return (
    <G>
      <Rect x="0" y="0" width={W} height={H} fill={theme.bg} rx="20"/>
      {centerGlow}
      {[0,1,2,3,4].map(row => [0,1,2].map(col => (
        <Path key={`${row}-${col}`} d={`M ${col*70+(row%2)*35-10} ${row*62-20} l 28 0 l 14 24 l -14 24 l -28 0 l -14 -24 Z`} stroke={theme.accent} strokeOpacity="0.055" strokeWidth="1" fill="none"/>
      )))}
      <Path d="M 100 34 Q 126 48 130 78 Q 126 104 100 120 Q 74 104 70 78 Q 74 48 100 34 Z" fill={theme.accent} opacity={0.07}/>
    </G>
  );
  if (playerClass === "Shadow") return (
    <G>
      <Rect x="0" y="0" width={W} height={H} fill={theme.bg} rx="20"/>
      {centerGlow}
      {[0.22,0.42,0.62,0.82].map((t,i) => <Path key={i} d={`M ${W*t} -10 Q ${W*(1-t)} ${H*0.48} ${W*t} ${H+10}`} stroke={theme.accent} strokeOpacity="0.065" strokeWidth="2" fill="none"/>)}
      <Path d="M 100 30 Q 116 58 104 88 Q 128 76 140 52 Q 134 100 100 126 Q 66 100 60 52 Q 72 76 96 88 Q 84 58 100 30 Z" fill={theme.accent} opacity={0.07}/>
    </G>
  );
  return (
    <G>
      <Rect x="0" y="0" width={W} height={H} fill={theme.bg} rx="20"/>
      {centerGlow}
      {[40,80,120,160].map((x,i) => <Path key={`vx${i}`} d={`M ${x} 0 V ${H}`} stroke={aura} strokeOpacity="0.045" strokeWidth="1"/>)}
      {[48,96,144,192,240].map((y,i) => <Path key={`hy${i}`} d={`M 0 ${y} H ${W}`} stroke={aura} strokeOpacity="0.045" strokeWidth="1"/>)}
    </G>
  );
}

// ── TORSO + ARMS ─────────────────────────────────────────────────────────────
function TorsoAndArms({ outfit, outfitM, outfitA, skin, skinSh, skinHl, isFemale }: {
  outfit: string; outfitM: string; outfitA: string; skin: string; skinSh: string; skinHl: string; isFemale: boolean;
}) {
  if (isFemale) {
    return (
      <G>
        {/* Left arm sleeve */}
        <Path d="M 10 280 L 8 235 Q 12 212 22 200 Q 30 192 42 188 Q 48 186 55 187 L 58 194 Q 46 196 38 204 Q 28 218 26 240 L 24 280 Z" fill="url(#outfitGrad)"/>
        {/* Left forearm skin */}
        <Path d="M 8 250 Q 6 264 8 278 L 24 278 L 26 252 Z" fill="url(#armGradL)"/>
        <Path d="M 11 270 Q 10 275 12 279" stroke={skinSh} strokeWidth="1" fill="none" strokeOpacity="0.3"/>
        {/* Left hand */}
        <Ellipse cx={15} cy={279} rx={8} ry={5} fill={skin}/>

        {/* Right arm sleeve */}
        <Path d="M 190 280 L 192 235 Q 188 212 178 200 Q 170 192 158 188 Q 152 186 145 187 L 142 194 Q 154 196 162 204 Q 172 218 174 240 L 176 280 Z" fill="url(#outfitGrad)"/>
        {/* Right forearm skin */}
        <Path d="M 192 250 Q 194 264 192 278 L 176 278 L 174 252 Z" fill="url(#armGradR)"/>
        <Path d="M 189 270 Q 190 275 188 279" stroke={skinSh} strokeWidth="1" fill="none" strokeOpacity="0.3"/>
        {/* Right hand */}
        <Ellipse cx={185} cy={279} rx={8} ry={5} fill={skin}/>

        {/* Torso body */}
        <Path d={`M 24 280 L 22 238 Q 28 210 40 196 Q 52 186 100 183 Q 148 186 160 196 Q 172 210 178 238 L 176 280 Z`} fill="url(#outfitGrad)"/>
        {/* Torso shading - side darks */}
        <Path d="M 22 238 Q 28 210 40 200 Q 36 220 34 250 L 30 280 Z" fill={outfit} opacity={0.45}/>
        <Path d="M 178 238 Q 172 210 160 200 Q 164 220 166 250 L 170 280 Z" fill={outfit} opacity={0.45}/>
        {/* Chest/bust shape for female */}
        <Path d="M 58 210 Q 72 220 85 218 Q 100 222 115 218 Q 128 220 142 210" stroke={outfitM} strokeWidth="1.5" fill="none" strokeOpacity="0.4"/>

        {/* Collar/neckline */}
        <Path d="M 80 185 Q 90 193 100 191 Q 110 193 120 185 L 117 179 Q 106 188 100 186 Q 94 188 83 179 Z" fill={outfitA} opacity={0.7}/>
        {/* Outfit accent details */}
        <OutfitAccent outfitA={outfitA} outfitM={outfitM} isFemale={true}/>
        {/* Shoulder highlights */}
        <Path d="M 40 196 Q 60 188 100 185 Q 140 188 160 196" stroke="#ffffff" strokeWidth="1.2" fill="none" strokeOpacity="0.1"/>
      </G>
    );
  }
  // Male
  return (
    <G>
      {/* Left arm sleeve */}
      <Path d="M 4 280 L 2 232 Q 6 208 18 194 Q 28 184 44 181 Q 52 180 60 181 L 62 188 Q 48 190 38 200 Q 24 216 22 242 L 20 280 Z" fill="url(#outfitGrad)"/>
      {/* Left forearm skin */}
      <Path d="M 2 248 Q 0 264 2 278 L 20 278 L 22 250 Z" fill="url(#armGradL)"/>
      <Path d="M 5 265 Q 4 272 6 278" stroke={skinSh} strokeWidth="1.2" fill="none" strokeOpacity="0.35"/>
      <Path d="M 10 264 Q 9 270 11 276" stroke={skinSh} strokeWidth="0.8" fill="none" strokeOpacity="0.2"/>
      {/* Left hand */}
      <Path d="M 0 276 Q 2 282 10 284 Q 16 284 20 280 L 20 276 Z" fill={skin}/>
      <Path d="M 4 278 Q 4 283 6 285" stroke={skinSh} strokeWidth="0.9" fill="none" strokeOpacity="0.4"/>

      {/* Right arm sleeve */}
      <Path d="M 196 280 L 198 232 Q 194 208 182 194 Q 172 184 156 181 Q 148 180 140 181 L 138 188 Q 152 190 162 200 Q 176 216 178 242 L 180 280 Z" fill="url(#outfitGrad)"/>
      {/* Right forearm skin */}
      <Path d="M 198 248 Q 200 264 198 278 L 180 278 L 178 250 Z" fill="url(#armGradR)"/>
      <Path d="M 195 265 Q 196 272 194 278" stroke={skinSh} strokeWidth="1.2" fill="none" strokeOpacity="0.35"/>
      <Path d="M 190 264 Q 191 270 189 276" stroke={skinSh} strokeWidth="0.8" fill="none" strokeOpacity="0.2"/>
      {/* Right hand */}
      <Path d="M 200 276 Q 198 282 190 284 Q 184 284 180 280 L 180 276 Z" fill={skin}/>
      <Path d="M 196 278 Q 196 283 194 285" stroke={skinSh} strokeWidth="0.9" fill="none" strokeOpacity="0.4"/>

      {/* Main torso */}
      <Path d={`M 20 280 L 18 234 Q 22 204 38 190 Q 52 180 100 177 Q 148 180 162 190 Q 178 204 182 234 L 180 280 Z`} fill="url(#outfitGrad)"/>
      {/* Torso side shadow */}
      <Path d="M 18 234 Q 22 204 38 194 Q 32 218 28 248 L 24 280 Z" fill={outfit} opacity={0.5}/>
      <Path d="M 182 234 Q 178 204 162 194 Q 168 218 172 248 L 176 280 Z" fill={outfit} opacity={0.5}/>
      {/* Chest panel — gives the torso form */}
      <Path d="M 62 194 Q 78 198 100 197 Q 122 198 138 194 Q 128 210 100 212 Q 72 210 62 194 Z" fill={outfitM} opacity={0.35}/>
      {/* Collar */}
      <Path d="M 82 179 Q 92 188 100 186 Q 108 188 118 179 L 115 173 Q 104 183 100 181 Q 96 183 85 173 Z" fill={outfitA} opacity={0.75}/>
      {/* Outfit accent */}
      <OutfitAccent outfitA={outfitA} outfitM={outfitM} isFemale={false}/>
      {/* Shoulder highlight */}
      <Path d="M 38 190 Q 62 182 100 179 Q 138 182 162 190" stroke="#ffffff" strokeWidth="1.5" fill="none" strokeOpacity="0.1}"/>
    </G>
  );
}

function OutfitAccent({ outfitA, outfitM, isFemale }: { outfitA: string; outfitM: string; isFemale: boolean }) {
  if (isFemale) return (
    <G>
      <Circle cx={100} cy={200} r={5} fill={outfitA} opacity={0.55}/>
      <Circle cx={100} cy={200} r={2.5} fill={outfitM} opacity={0.9}/>
      <Path d="M 84 191 Q 92 196 100 194 Q 108 196 116 191" stroke={outfitA} strokeWidth="1.4" fill="none" strokeOpacity="0.7"/>
    </G>
  );
  return (
    <G>
      <Rect x="92" y="196" width="16" height="11" rx="2" fill={outfitA} opacity={0.6}/>
      <Path d="M 95 200.5 H 108" stroke={outfitM} strokeWidth="1"/>
      <Path d="M 95 203.5 H 108" stroke={outfitM} strokeWidth="1"/>
      <Path d="M 85 185 Q 100 192 115 185" stroke={outfitA} strokeWidth="1.4" fill="none" strokeOpacity="0.65"/>
    </G>
  );
}

// ── HEAD SHAPE ─────────────────────────────────────────────────────────────────
function HeadShape({ faceType, isFemale }: { faceType: AvatarConfig["faceType"]; isFemale: boolean }) {
  const mPaths: Record<AvatarConfig["faceType"], string> = {
    round_1: "M 68 86 Q 64 104 64 122 Q 64 148 72 158 Q 82 168 100 169 Q 118 168 128 158 Q 136 148 136 122 Q 136 104 132 86 Q 118 70 100 68 Q 82 70 68 86 Z",
    sharp_1: "M 70 84 Q 66 102 66 120 Q 66 145 72 156 Q 80 166 100 167 Q 120 166 128 156 Q 134 145 134 120 Q 134 102 130 84 Q 116 68 100 66 Q 84 68 70 84 Z",
    soft_1:  "M 66 88 Q 62 108 62 128 Q 62 154 74 163 Q 84 172 100 173 Q 116 172 126 163 Q 138 154 138 128 Q 138 108 134 88 Q 118 72 100 70 Q 82 72 66 88 Z",
  };
  const fPaths: Record<AvatarConfig["faceType"], string> = {
    round_1: "M 70 86 Q 66 104 66 122 Q 66 146 74 156 Q 84 166 100 167 Q 116 166 126 156 Q 134 146 134 122 Q 134 104 130 86 Q 116 70 100 68 Q 84 70 70 86 Z",
    sharp_1: "M 72 84 Q 68 102 68 120 Q 68 143 74 154 Q 82 164 100 165 Q 118 164 126 154 Q 132 143 132 120 Q 132 102 128 84 Q 114 68 100 66 Q 86 68 72 84 Z",
    soft_1:  "M 68 88 Q 64 108 64 128 Q 64 152 76 161 Q 86 170 100 171 Q 114 170 124 161 Q 136 152 136 128 Q 136 108 132 88 Q 116 72 100 70 Q 84 72 68 88 Z",
  };
  const d = isFemale ? fPaths[faceType] : mPaths[faceType];
  return (
    <G>
      <Ellipse cx={101} cy={170} rx={55} ry={6} fill="#000" opacity={0.15}/>
      <Path d={d} fill="url(#skinFace)"/>
      {isFemale && (
        <>
          <Ellipse cx={72}  cy={128} rx={14} ry={9} fill="#f09090" opacity={0.18}/>
          <Ellipse cx={128} cy={128} rx={14} ry={9} fill="#f09090" opacity={0.18}/>
        </>
      )}
    </G>
  );
}

// ── EARS ───────────────────────────────────────────────────────────────────────
function EarPair({ skin, skinSh }: { skin: string; skinSh: string }) {
  return (
    <G>
      <Path d="M 66 112 Q 56 118 55 128 Q 56 138 66 142 Q 68 136 68 128 Q 68 120 66 112 Z" fill={skin}/>
      <Path d="M 62 120 Q 58 128 62 136" stroke={skinSh} strokeWidth="1.3" fill="none" strokeLinecap="round" opacity={0.5}/>
      <Path d="M 134 112 Q 144 118 145 128 Q 144 138 134 142 Q 132 136 132 128 Q 132 120 134 112 Z" fill={skin}/>
      <Path d="M 138 120 Q 142 128 138 136" stroke={skinSh} strokeWidth="1.3" fill="none" strokeLinecap="round" opacity={0.5}/>
    </G>
  );
}

// ── FACE FEATURES ─────────────────────────────────────────────────────────────
function FaceFeatures({ skinTone, skin, skinSh, skinHl, eyeColor, isFemale }: {
  skinTone: AvatarConfig["skinTone"]; skin: string; skinSh: string; skinHl: string; eyeColor: string; isFemale: boolean;
}) {
  const lipDark        = { light:"#c87870", tan:"#a85848", brown:"#8a4030", dark:"#6a3020" }[skinTone];
  const femaleLipDark  = { light:"#d0487a", tan:"#b03560", brown:"#8c2848", dark:"#6a1835" }[skinTone];
  const femaleLipLight = { light:"#e8709a", tan:"#cc5878", brown:"#a84060", dark:"#882850" }[skinTone];

  // Eye centers: lx=82, rx=118, ey=110
  const lx = 82, rx = 118, ey = 110;
  const eW = 13, eH = 8.5;

  return (
    <G>
      {/* Eye socket shadows */}
      <Ellipse cx={lx} cy={ey+2} rx={eW+4} ry={eH+3} fill={skinSh} opacity={0.17}/>
      <Ellipse cx={rx} cy={ey+2} rx={eW+4} ry={eH+3} fill={skinSh} opacity={0.17}/>

      {/* Eye whites */}
      <Path d={`M ${lx-eW} ${ey} Q ${lx} ${ey-eH} ${lx+eW} ${ey} Q ${lx} ${ey+eH*0.8} ${lx-eW} ${ey} Z`} fill="url(#eyeWhite)"/>
      <Path d={`M ${rx-eW} ${ey} Q ${rx} ${ey-eH} ${rx+eW} ${ey} Q ${rx} ${ey+eH*0.8} ${rx-eW} ${ey} Z`} fill="url(#eyeWhite)"/>

      {/* Iris */}
      <Circle cx={lx} cy={ey} r={7} fill={eyeColor}/>
      <Circle cx={rx} cy={ey} r={7} fill={eyeColor}/>
      {/* Iris limbal ring */}
      <Circle cx={lx} cy={ey} r={7} fill="none" stroke="#000" strokeWidth="0.8" strokeOpacity="0.3}"/>
      <Circle cx={rx} cy={ey} r={7} fill="none" stroke="#000" strokeWidth="0.8" strokeOpacity="0.3}"/>
      {/* Pupil */}
      <Circle cx={lx} cy={ey} r={4.2} fill="#040410"/>
      <Circle cx={rx} cy={ey} r={4.2} fill="#040410"/>
      {/* Main specular */}
      <Circle cx={lx-2.8} cy={ey-2.8} r={2.0} fill="#ffffff" opacity={0.96}/>
      <Circle cx={rx-2.8} cy={ey-2.8} r={2.0} fill="#ffffff" opacity={0.96}/>
      {/* Small secondary specular */}
      <Circle cx={lx+3.8} cy={ey+2.8} r={1.0} fill="#ffffff" opacity={0.38}/>
      <Circle cx={rx+3.8} cy={ey+2.8} r={1.0} fill="#ffffff" opacity={0.38}/>

      {/* Upper eyelid crease */}
      <Path d={`M ${lx-eW} ${ey} Q ${lx} ${ey-eH-1.5} ${lx+eW} ${ey}`} stroke="#0d0d1a" strokeWidth={isFemale ? "2.8" : "2.2"} fill="none" strokeLinecap="round" opacity={0.9}/>
      <Path d={`M ${rx-eW} ${ey} Q ${rx} ${ey-eH-1.5} ${rx+eW} ${ey}`} stroke="#0d0d1a" strokeWidth={isFemale ? "2.8" : "2.2"} fill="none" strokeLinecap="round" opacity={0.9}/>
      {/* Lower lid */}
      <Path d={`M ${lx-eW+3} ${ey+2} Q ${lx} ${ey+eH*0.75} ${lx+eW-3} ${ey+2}`} stroke={skinSh} strokeWidth="0.9" fill="none" strokeOpacity="0.4"/>
      <Path d={`M ${rx-eW+3} ${ey+2} Q ${rx} ${ey+eH*0.75} ${rx+eW-3} ${ey+2}`} stroke={skinSh} strokeWidth="0.9" fill="none" strokeOpacity="0.4"/>

      {/* Female lashes */}
      {isFemale && (
        <G>
          {/* Wing tips */}
          <Path d={`M ${lx-eW} ${ey} L ${lx-eW-4} ${ey-4} L ${lx-eW-7} ${ey-6.5}`} stroke="#0d0d1a" strokeWidth="1.7" strokeLinecap="round" opacity={0.88}/>
          <Path d={`M ${rx+eW} ${ey} L ${rx+eW+4} ${ey-4} L ${rx+eW+7} ${ey-6.5}`} stroke="#0d0d1a" strokeWidth="1.7" strokeLinecap="round" opacity={0.88}/>
          {/* Lash tips L */}
          <Path d={`M ${lx-9} ${ey-5} L ${lx-10} ${ey-7.5}`} stroke="#0d0d1a" strokeWidth="1.1" strokeLinecap="round" opacity={0.7}/>
          <Path d={`M ${lx-4} ${ey-7.5} L ${lx-4.5} ${ey-10}`} stroke="#0d0d1a" strokeWidth="1.1" strokeLinecap="round" opacity={0.7}/>
          <Path d={`M ${lx+2} ${ey-8} L ${lx+2} ${ey-10.5}`} stroke="#0d0d1a" strokeWidth="1.1" strokeLinecap="round" opacity={0.7}/>
          <Path d={`M ${lx+8} ${ey-6.5} L ${lx+9} ${ey-9}`} stroke="#0d0d1a" strokeWidth="1.1" strokeLinecap="round" opacity={0.7}/>
          {/* Lash tips R */}
          <Path d={`M ${rx-8} ${ey-6.5} L ${rx-9} ${ey-9}`} stroke="#0d0d1a" strokeWidth="1.1" strokeLinecap="round" opacity={0.7}/>
          <Path d={`M ${rx-2} ${ey-8} L ${rx-2} ${ey-10.5}`} stroke="#0d0d1a" strokeWidth="1.1" strokeLinecap="round" opacity={0.7}/>
          <Path d={`M ${rx+4} ${ey-7.5} L ${rx+4.5} ${ey-10}`} stroke="#0d0d1a" strokeWidth="1.1" strokeLinecap="round" opacity={0.7}/>
          <Path d={`M ${rx+9} ${ey-5} L ${rx+10} ${ey-7.5}`} stroke="#0d0d1a" strokeWidth="1.1" strokeLinecap="round" opacity={0.7}/>
          {/* Lower lash line */}
          <Path d={`M ${lx-eW+2} ${ey+3} Q ${lx} ${ey+7} ${lx+eW-2} ${ey+3}`} stroke="#0d0d1a" strokeWidth="0.8" fill="none" strokeOpacity="0.3}"/>
          <Path d={`M ${rx-eW+2} ${ey+3} Q ${rx} ${ey+7} ${rx+eW-2} ${ey+3}`} stroke="#0d0d1a" strokeWidth="0.8" fill="none" strokeOpacity="0.3}"/>
        </G>
      )}

      {/* Nose */}
      <Path d={`M 100 118 Q 97 126 95 132 Q 100 136 105 132 Q 103 126 100 118 Z`} fill={skinSh} opacity={isFemale ? 0.14 : 0.24}/>
      <Ellipse cx={95.5} cy={133} rx={isFemale ? 1.8 : 2.6} ry={1.5} fill={skinSh} opacity={0.44}/>
      <Ellipse cx={104.5} cy={133} rx={isFemale ? 1.8 : 2.6} ry={1.5} fill={skinSh} opacity={0.44}/>
      <Ellipse cx={100} cy={130} rx={1.4} ry={2.2} fill={skinHl} opacity={0.32}/>
      <Path d="M 97 136 Q 100 137.5 103 136" stroke={skinSh} strokeWidth="0.7" fill="none" strokeOpacity="0.28"/>

      {/* Mouth */}
      {isFemale ? (
        <G>
          <Path d="M 88 145 Q 93 140 100 142 Q 107 140 112 145 Q 106 149 100 148 Q 94 149 88 145 Z" fill={femaleLipDark} opacity={0.9}/>
          <Path d="M 89.5 146.5 Q 100 155 110.5 146.5 Q 106 153 100 153.5 Q 94 153 89.5 146.5 Z" fill={femaleLipLight} opacity={0.85}/>
          <Path d="M 91 146 Q 100 149 109 146" stroke={femaleLipDark} strokeWidth="0.9" fill="none" strokeOpacity="0.75"/>
          <Ellipse cx={100} cy={151} rx={5.5} ry={2.2} fill="#ffffff" opacity={0.18}/>
        </G>
      ) : (
        <G>
          <Path d="M 88 145 Q 94 141 100 143 Q 106 141 112 145 Q 106 148 100 147 Q 94 148 88 145 Z" fill={lipDark} opacity={0.8}/>
          <Path d="M 89.5 146 Q 100 153.5 110.5 146 Q 106 151.5 100 152 Q 94 151.5 89.5 146 Z" fill={lipDark} opacity={0.65}/>
          <Path d="M 91.5 146 Q 100 148 108.5 146" stroke={skinSh} strokeWidth="0.85" fill="none" strokeOpacity="0.65"/>
          <Ellipse cx={100} cy={150} rx={5} ry={1.8} fill="#ffffff" opacity={0.14}/>
        </G>
      )}
      {/* Chin shadow */}
      <Ellipse cx={100} cy={162} rx={16} ry={5.5} fill={skinSh} opacity={0.14}/>
    </G>
  );
}

// ── EYEBROWS ──────────────────────────────────────────────────────────────────
function Eyebrows({ hair, hairColor, isFemale }: { hair: string; hairColor: AvatarConfig["hairColor"]; isFemale: boolean }) {
  const color = hairColor === "silver" ? "#7a8a9a" : hairColor === "blonde" ? "#7a6020" : hair;
  if (isFemale) return (
    <G>
      <Path d="M 70 102 Q 78 97 90 99.5" stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" opacity={0.9}/>
      <Path d="M 70.5 103 Q 78.5 98 90 100.5" stroke={color} strokeWidth="0.7" fill="none" strokeLinecap="round" opacity={0.35}/>
      <Path d="M 110 99.5 Q 122 97 130 102" stroke={color} strokeWidth="2.1" fill="none" strokeLinecap="round" opacity={0.9}/>
      <Path d="M 110 100.5 Q 121.5 98 129.5 103" stroke={color} strokeWidth="0.7" fill="none" strokeLinecap="round" opacity={0.35}/>
    </G>
  );
  return (
    <G>
      <Path d="M 68 103 Q 77 99 91 101" stroke={color} strokeWidth="2.9" fill="none" strokeLinecap="round"/>
      <Path d="M 68.5 104 Q 77.5 100 91 102" stroke={color} strokeWidth="1.0" fill="none" strokeLinecap="round" strokeOpacity="0.3"/>
      <Path d="M 109 101 Q 123 99 132 103" stroke={color} strokeWidth="2.9" fill="none" strokeLinecap="round"/>
      <Path d="M 109 102 Q 122.5 100 131.5 104" stroke={color} strokeWidth="1.0" fill="none" strokeLinecap="round" strokeOpacity="0.3"/>
    </G>
  );
}

// ── HAIR ──────────────────────────────────────────────────────────────────────
function HairBack({ hairStyle, hair, hairHl, hairGrad, isFemale }: {
  hairStyle: AvatarConfig["hairStyle"]; hair: string; hairHl: string; hairGrad: string; isFemale: boolean;
}) {
  if (hairStyle === "long_waves") return (
    <G>
      <Path d="M 64 92 Q 54 124 52 154 Q 50 178 56 200 Q 60 185 58 162 Q 56 134 60 104 Z" fill={hair} opacity={0.92}/>
      <Path d="M 136 92 Q 146 124 148 154 Q 150 178 144 200 Q 140 185 142 162 Q 144 134 140 104 Z" fill={hair} opacity={0.92}/>
      <Path d="M 58 118 Q 55 146 56 170 Q 57 188 60 200" stroke={hairHl} strokeWidth="3" fill="none" strokeLinecap="round" opacity={0.35}/>
      <Path d="M 142 118 Q 145 146 144 170 Q 143 188 140 200" stroke={hairHl} strokeWidth="3" fill="none" strokeLinecap="round" opacity={0.35}/>
    </G>
  );
  if (hairStyle === "ponytail") return (
    <G>
      <Path d="M 112 76 Q 136 82 142 110 Q 146 140 142 168 Q 137 192 128 210 Q 120 222 114 226 Q 110 210 112 190 Q 115 165 116 138 Q 117 110 112 90 Z" fill={hair} opacity={0.92}/>
      <Path d="M 113 92 Q 120 118 119 148 Q 117 174 114 210" stroke={hairHl} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity={0.35}/>
    </G>
  );
  if (hairStyle === "bob") return (
    <G>
      <Path d="M 62 96 Q 56 118 56 138 Q 56 158 60 170 Q 64 180 68 185 L 72 177 Q 68 166 66 148 Q 64 126 64 102 Z" fill={hair} opacity={0.94}/>
      <Path d="M 138 96 Q 144 118 144 138 Q 144 158 140 170 Q 136 180 132 185 L 128 177 Q 132 166 134 148 Q 136 126 136 102 Z" fill={hair} opacity={0.94}/>
    </G>
  );
  if (hairStyle === "spiky_1") return (
    <G>
      <Path d="M 76 80 L 68 56 L 80 76 L 78 50 L 90 70 L 100 44 L 110 70 L 122 50 L 120 76 L 132 56 L 124 80" fill={hairGrad}/>
    </G>
  );
  if (hairStyle === "short_2") return (
    <G>
      <Path d="M 64 94 Q 60 112 60 130" stroke={hair} strokeWidth="3" fill="none" strokeLinecap="round" opacity={0.45}/>
      <Path d="M 136 94 Q 140 112 140 130" stroke={hair} strokeWidth="3" fill="none" strokeLinecap="round" opacity={0.45}/>
    </G>
  );
  return null;
}

function HairFront({ hairStyle, hair, hairHl, hairGrad, isFemale }: {
  hairStyle: AvatarConfig["hairStyle"]; hair: string; hairHl: string; hairGrad: string; isFemale: boolean;
}) {
  // Shared cap base — sits from top of head y≈62 to y≈94
  const cap = `M 64 96 Q 62 84 66 74 Q 76 60 100 58 Q 124 60 134 74 Q 138 84 136 96`;

  if (hairStyle === "spiky_1") return (
    <G>
      <Path d={`${cap} Q 128 74 100 70 Q 72 74 64 96 Z`} fill={hairGrad}/>
      <Path d="M 70 90 L 63 64 L 76 84 Z" fill={hair}/>
      <Path d="M 84 76 L 83 56 L 93 74 Z" fill={hair}/>
      <Path d="M 100 70 L 100 48 L 108 68 Z" fill={hair}/>
      <Path d="M 116 76 L 119 56 L 127 74 Z" fill={hair}/>
      <Path d="M 130 90 L 137 64 L 124 84 Z" fill={hair}/>
      <Path d="M 83 72 L 82 58 L 85.5 70" fill={hairHl} opacity={0.5}/>
      <Path d="M 100 68 L 100 52 L 103.5 66" fill={hairHl} opacity={0.5}/>
      <Path d="M 76 82 Q 100 74 124 82" stroke={hairHl} strokeWidth="2" fill="none" strokeLinecap="round" strokeOpacity="0.4}"/>
    </G>
  );
  if (hairStyle === "short_2") return (
    <G>
      <Path d={`${cap} Q 128 76 100 72 Q 72 76 64 96 Z`} fill={hairGrad}/>
      <Path d="M 64 96 Q 62 110 62 126 Q 64 116 68 106 Z" fill={hair} opacity={0.8}/>
      <Path d="M 136 96 Q 138 110 138 126 Q 136 116 132 106 Z" fill={hair} opacity={0.8}/>
      <Path d="M 78 76 Q 100 70 122 76" stroke={hairHl} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeOpacity="0.55}"/>
    </G>
  );
  if (hairStyle === "long_waves") return (
    <G>
      <Path d={`${cap} Q 128 74 100 70 Q 72 74 64 96 Z`} fill={hairGrad}/>
      <Path d="M 64 96 Q 60 110 62 124 Q 64 112 68 100 Z" fill={hair} opacity={0.85}/>
      <Path d="M 136 96 Q 140 110 138 124 Q 136 112 132 100 Z" fill={hair} opacity={0.85}/>
      <Path d="M 76 74 Q 100 68 124 74" stroke={hairHl} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeOpacity="0.5}"/>
    </G>
  );
  if (hairStyle === "ponytail") return (
    <G>
      <Path d={`${cap} Q 128 74 100 70 Q 72 74 64 96 Z`} fill={hairGrad}/>
      <Path d="M 100 60 Q 100 74 100 86" stroke={hairHl} strokeWidth="1.1" fill="none" strokeOpacity="0.4}"/>
      <Path d="M 76 74 Q 100 68 124 74" stroke={hairHl} strokeWidth="2" fill="none" strokeLinecap="round" strokeOpacity="0.45}"/>
      <Path d="M 64 96 Q 62 108 64 120 Q 66 110 68 100 Z" fill={hair} opacity={0.75}/>
      <Path d="M 136 96 Q 138 108 136 120 Q 134 110 132 100 Z" fill={hair} opacity={0.75}/>
    </G>
  );
  if (hairStyle === "bob") return (
    <G>
      <Path d={`${cap} Q 128 74 100 70 Q 72 74 64 96 Z`} fill={hairGrad}/>
      <Path d="M 64 96 Q 60 114 60 132 Q 60 152 64 164 Q 68 174 72 178 Q 68 164 66 146 Q 64 126 64 96 Z" fill={hair} opacity={0.94}/>
      <Path d="M 136 96 Q 140 114 140 132 Q 140 152 136 164 Q 132 174 128 178 Q 132 164 134 146 Q 136 126 136 96 Z" fill={hair} opacity={0.94}/>
      <Path d="M 62 166 Q 80 180 100 181 Q 120 180 138 166" stroke={hair} strokeWidth="5.5" fill="none" strokeLinecap="round"/>
      <Path d="M 76 74 Q 100 68 124 74" stroke={hairHl} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeOpacity="0.5}"/>
    </G>
  );
  // short_1 clean cut default
  return (
    <G>
      <Path d={`${cap} Q 128 72 100 68 Q 72 72 64 96 Z`} fill={hairGrad}/>
      <Path d="M 64 96 Q 62 108 64 120 Q 66 110 70 100 Z" fill={hair} opacity={0.82}/>
      <Path d="M 136 96 Q 138 108 136 120 Q 134 110 130 100 Z" fill={hair} opacity={0.82}/>
      <Path d="M 78 72 Q 100 66 122 72" stroke={hairHl} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeOpacity="0.5}"/>
    </G>
  );
}

// ── BEARD ─────────────────────────────────────────────────────────────────────
function Beard({ beardStyle, hair, hairHl }: { beardStyle: AvatarConfig["beardStyle"]; hair: string; hairHl: string }) {
  if (beardStyle === "full_1") return (
    <G>
      <Path d="M 80 142 Q 78 152 80 160 Q 86 168 100 169 Q 114 168 120 160 Q 122 152 120 142 Q 110 149 100 150 Q 90 149 80 142 Z" fill={hair} opacity={0.92}/>
      <Path d="M 84 143 Q 92 151 100 152 Q 108 151 116 143" stroke={hairHl} strokeWidth="1.2" fill="none" strokeOpacity="0.28" strokeLinecap="round"/>
      <Path d="M 89 143 Q 100 141 111 143 Q 106 146 100 145 Q 94 146 89 143 Z" fill={hair} opacity={0.96}/>
    </G>
  );
  return (
    <G>
      <Path d="M 92 143 Q 100 141 108 143 Q 104 147 100 146 Q 96 147 92 143 Z" fill={hair} opacity={0.88}/>
      <Ellipse cx={100} cy={162} rx={9} ry={4.5} fill={hair} opacity={0.6}/>
    </G>
  );
}
