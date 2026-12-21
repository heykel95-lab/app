/**
 * SvgAvatar: flat-illustration portrait (head and shoulders) for ARISE.
 * Canvas: 200 x 280. Every option in AvatarConfig changes the drawing.
 */

import React, { memo, useEffect, useId, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { AvatarConfig } from "../constants/avatar-pack";

const W = 200;
const H = 280;

// ── Palettes ───────────────────────────────────────────────────────────────────
const SKIN: Record<AvatarConfig["skinTone"], { base: string; shade: string; lip: string; lipFill: string }> = {
  light: { base: "#f3cfb3", shade: "#e0ac8b", lip: "#b56a5a", lipFill: "#d98c86" },
  tan:   { base: "#e2a982", shade: "#c78a62", lip: "#97543f", lipFill: "#c46f66" },
  brown: { base: "#b77a52", shade: "#99603f", lip: "#6b3626", lipFill: "#9a4e46" },
  dark:  { base: "#7a4e33", shade: "#5e3a25", lip: "#3f2016", lipFill: "#7a3a34" },
};

const HAIR: Record<AvatarConfig["hairColor"], { base: string; light: string; brow: string }> = {
  black:  { base: "#2a2730", light: "#4a4554", brow: "#221f27" },
  brown:  { base: "#6b4430", light: "#8d5f45", brow: "#4f3122" },
  blonde: { base: "#d6ad62", light: "#ecd08f", brow: "#a8823f" },
  silver: { base: "#c3c7d0", light: "#e4e6eb", brow: "#8f94a0" },
};

const EYES: Record<string, string> = {
  brown: "#6b4226", blue: "#3b7cc4", green: "#3f8a5a",
  gray: "#6b7787", hazel: "#8a6a35", amber: "#b9842a",
};

const OUTFIT: Record<AvatarConfig["outfitStyle"], { base: string; mid: string; accent: string }> = {
  starter: { base: "#4b5563", mid: "#606b7a", accent: "#d1d5db" },
  hunter:  { base: "#1f3a5f", mid: "#2b5285", accent: "#93c5fd" },
  shadow:  { base: "#2a2142", mid: "#3c2f60", accent: "#b9a4f5" },
  elegant: { base: "#3b2a4a", mid: "#56406b", accent: "#f4f1ee" },
  sporty:  { base: "#16745a", mid: "#1f9070", accent: "#f8fafc" },
  mystic:  { base: "#25305f", mid: "#34438a", accent: "#f2c14e" },
};

// Portrait background per class: top colour, bottom colour.
const CLASS_BG: Record<string, [string, string]> = {
  Unawakened: ["#7d97b5", "#34465f"],
  Warrior:    ["#c9787c", "#5e2a33"],
  Sage:       ["#7a93dc", "#2b3772"],
  Ranger:     ["#5bb0b2", "#1d4d55"],
  Guardian:   ["#72b48c", "#24503b"],
  Shadow:     ["#9a83d9", "#33285f"],
};

type Props = { avatar: AvatarConfig; size?: number; playerClass?: string; showAura?: boolean };

function SvgAvatarBase({ avatar, size = 160, playerClass = "Unawakened", showAura = true }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const skin = SKIN[avatar.skinTone] ?? SKIN.light;
  const hair = HAIR[avatar.hairColor] ?? HAIR.black;
  const eye = EYES[avatar.eyeColor ?? "brown"] ?? EYES.brown;
  const outfit = OUTFIT[avatar.outfitStyle] ?? OUTFIT.starter;
  const female = (avatar.gender ?? "male") === "female";
  const [bgTop, bgBottom] = CLASS_BG[playerClass] ?? CLASS_BG.Unawakened;

  // Gentle breathing motion, only where the avatar is shown large.
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!showAura) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: -3, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [showAura, float]);

  const svgH = size * (H / W);
  const bgId = `bg${uid}`;

  return (
    <View style={{ width: size, height: svgH, borderRadius: size * 0.1, overflow: "hidden" }}>
      <Svg width={size} height={svgH} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute" }}>
        <Defs>
          <LinearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={bgTop} />
            <Stop offset="100%" stopColor={bgBottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={W} height={H} fill={`url(#${bgId})`} />
        <Circle cx={100} cy={118} r={84} fill="#ffffff" opacity={0.1} />
        <Circle cx={100} cy={118} r={60} fill="#ffffff" opacity={0.08} />
      </Svg>
      <Animated.View style={{ position: "absolute", width: size, height: svgH, transform: [{ translateY: float }] }}>
        <Svg width={size} height={svgH} viewBox={`0 0 ${W} ${H}`}>
          <HairBack style={avatar.hairStyle} hair={hair} female={female} />
          <Neck skin={skin} />
          <Body style={avatar.outfitStyle} outfit={outfit} skin={skin} female={female} />
          <Ears skin={skin} />
          <Head face={avatar.faceType} skin={skin} female={female} />
          {!female && avatar.beardStyle === "full_1" && <FullBeard hair={hair} skin={skin} />}
          {!female && avatar.beardStyle === "short_1" && <Goatee hair={hair} skin={skin} />}
          <Face skin={skin} eye={eye} brow={hair.brow} female={female} />
          <HairFront style={avatar.hairStyle} hair={hair} />
        </Svg>
      </Animated.View>
    </View>
  );
}

export default memo(SvgAvatarBase);

type Skin = (typeof SKIN)["light"];
type Hair = (typeof HAIR)["black"];
type OutfitColors = (typeof OUTFIT)["starter"];

// ── Head ───────────────────────────────────────────────────────────────────────
function headPath(face: AvatarConfig["faceType"], female: boolean) {
  const n = female ? 3 : 0; // slightly narrower face for the female base
  const l = 58 + n, r = 142 - n;
  if (face === "sharp_1") {
    return `M 100 58 C ${r - 12} 58 ${r} 78 ${r} 106 C ${r} 132 ${r - 10} 150 ${r - 22} 162 C 114 170 106 173 100 173 C 94 173 86 170 ${l + 22} 162 C ${l + 10} 150 ${l} 132 ${l} 106 C ${l} 78 ${l + 12} 58 100 58 Z`;
  }
  if (face === "soft_1") {
    return `M 100 58 C ${r - 10} 58 ${r + 2} 80 ${r + 2} 108 C ${r + 2} 142 ${r - 14} 168 100 169 C ${l + 14} 168 ${l - 2} 142 ${l - 2} 108 C ${l - 2} 80 ${l + 10} 58 100 58 Z`;
  }
  return `M 100 58 C ${r - 12} 58 ${r} 80 ${r} 108 C ${r} 140 ${r - 18} 170 100 170 C ${l + 18} 170 ${l} 140 ${l} 108 C ${l} 80 ${l + 12} 58 100 58 Z`;
}

function Neck({ skin }: { skin: Skin }) {
  return (
    <G>
      <Path d="M 86 150 L 86 204 C 92 212 108 212 114 204 L 114 150 Z" fill={skin.base} />
      {/* Shadow under the jaw */}
      <Path d="M 86 158 L 86 182 C 94 190 106 190 114 182 L 114 158 Z" fill={skin.shade} />
    </G>
  );
}

function Head({ face, skin, female }: { face: AvatarConfig["faceType"]; skin: Skin; female: boolean }) {
  return <Path d={headPath(face, female)} fill={skin.base} />;
}

function Ears({ skin }: { skin: Skin }) {
  return (
    <G>
      <Ellipse cx={58} cy={116} rx={8} ry={12} fill={skin.base} />
      <Ellipse cx={142} cy={116} rx={8} ry={12} fill={skin.base} />
      <Ellipse cx={59} cy={117} rx={3.5} ry={6.5} fill={skin.shade} />
      <Ellipse cx={141} cy={117} rx={3.5} ry={6.5} fill={skin.shade} />
    </G>
  );
}

// ── Face ───────────────────────────────────────────────────────────────────────
function Eye({ x, y, color, female, flip }: { x: number; y: number; color: string; female: boolean; flip: boolean }) {
  const s = flip ? -1 : 1;
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={7.2} ry={5.6} fill="#ffffff" />
      <Circle cx={x} cy={y + 0.4} r={4.6} fill={color} />
      <Circle cx={x} cy={y + 0.4} r={2.4} fill="#1b1a22" />
      <Circle cx={x - 1.6} cy={y - 1.5} r={1.4} fill="#ffffff" />
      <Path d={`M ${x - 8} ${y + 0.5} Q ${x} ${y - 8.5} ${x + 8} ${y + 0.5}`} stroke="#2a2430" strokeWidth={female ? 2.6 : 2.1} fill="none" strokeLinecap="round" />
      {female && <Path d={`M ${x + 7.5 * s} ${y - 1} L ${x + 10.5 * s} ${y - 3.5}`} stroke="#2a2430" strokeWidth={2} strokeLinecap="round" />}
    </G>
  );
}

function Face({ skin, eye, brow, female }: { skin: Skin; eye: string; brow: string; female: boolean }) {
  return (
    <G>
      {/* Brows */}
      <Path d={female ? "M 74 101 Q 83 96 92 99.5" : "M 73 102 Q 83 97 93 100"} stroke={brow} strokeWidth={female ? 2.8 : 3.6} fill="none" strokeLinecap="round" />
      <Path d={female ? "M 108 99.5 Q 117 96 126 101" : "M 107 100 Q 117 97 127 102"} stroke={brow} strokeWidth={female ? 2.8 : 3.6} fill="none" strokeLinecap="round" />
      {/* Eyes */}
      <Eye x={84} y={114} color={eye} female={female} flip />
      <Eye x={116} y={114} color={eye} female={female} flip={false} />
      {/* Cheeks */}
      <Ellipse cx={74} cy={134} rx={8} ry={4.5} fill="#f08a80" opacity={female ? 0.26 : 0.14} />
      <Ellipse cx={126} cy={134} rx={8} ry={4.5} fill="#f08a80" opacity={female ? 0.26 : 0.14} />
      {/* Nose */}
      <Path d="M 101 119 Q 98.5 128 98 131 Q 100 134 103.5 132.5" stroke={skin.shade} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* Mouth: a calm, closed smile */}
      {female ? (
        <G>
          <Path d="M 91 145 Q 100 141.5 109 145 Q 100 152.5 91 145 Z" fill={skin.lipFill} />
          <Path d="M 91 145 Q 100 148.5 109 145" stroke={skin.lip} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        </G>
      ) : (
        <Path d="M 91 145 Q 100 151 109 145" stroke={skin.lip} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      )}
    </G>
  );
}

function Goatee({ hair, skin }: { hair: Hair; skin: Skin }) {
  return (
    <G>
      <Path d="M 87 143 C 90 136.5 110 136.5 113 143 L 112.5 152 C 111 163 106 167 100 167 C 94 167 89 163 87.5 152 Z" fill={hair.base} />
      <Ellipse cx={100} cy={146.5} rx={9} ry={3.6} fill={skin.base} />
    </G>
  );
}

function FullBeard({ hair, skin }: { hair: Hair; skin: Skin }) {
  return (
    <G>
      <Path d="M 58 112 C 58 146 76 176 100 178 C 124 176 142 146 142 112 C 138 132 128 144 116 147 C 112 138 88 138 84 147 C 72 144 62 132 58 112 Z" fill={hair.base} />
      <Path d="M 85 143 C 90 135.5 110 135.5 115 143 C 108 141 92 141 85 143 Z" fill={hair.base} stroke={hair.base} strokeWidth={3} strokeLinejoin="round" />
      <Ellipse cx={100} cy={146.8} rx={9} ry={3.4} fill={skin.base} />
      <Path d="M 80 162 C 88 170 112 170 120 162" stroke={hair.light} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.45} />
    </G>
  );
}

// ── Hair ───────────────────────────────────────────────────────────────────────
function HairBack({ style, hair, female }: { style: AvatarConfig["hairStyle"]; hair: Hair; female: boolean }) {
  if (style === "long_waves") {
    return <Path d="M 52 110 C 46 62 74 38 100 38 C 128 38 156 60 150 112 C 154 148 162 186 152 226 C 142 214 130 206 124 198 L 76 198 C 70 206 58 214 48 226 C 38 186 46 148 52 110 Z" fill={hair.base} />;
  }
  if (style === "bob") {
    return <Path d="M 52 112 C 46 64 74 40 100 40 C 126 40 154 64 148 112 C 150 140 150 162 143 175 C 136 182 124 180 119 172 L 81 172 C 76 180 64 182 57 175 C 50 162 50 140 52 112 Z" fill={hair.base} />;
  }
  if (style === "ponytail") {
    return (
      <G>
        <Path d="M 126 60 C 158 60 168 96 160 134 C 154 164 162 190 150 212 C 140 192 142 166 144 138 C 146 108 140 84 122 72 Z" fill={hair.base} />
        <Path d="M 150 96 C 156 118 152 140 150 160" stroke={hair.light} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.6} />
        <Ellipse cx={132} cy={66} rx={6} ry={5} fill={female ? "#e76f8c" : "#3b3f4a"} />
      </G>
    );
  }
  return null;
}

function HairFront({ style, hair }: { style: AvatarConfig["hairStyle"]; hair: Hair }) {
  switch (style) {
    case "short_2": // undercut: faded sides, volume on top
      return (
        <G>
          <Path d="M 58.5 104 C 58 92 61 82 66 76 L 69 94 C 64 96 60 99 58.5 104 Z" fill={hair.base} opacity={0.28} />
          <Path d="M 141.5 104 C 142 92 139 82 134 76 L 131 94 C 136 96 140 99 141.5 104 Z" fill={hair.base} opacity={0.28} />
          <Path d="M 62 90 C 58 58 80 38 106 38 C 134 38 150 58 144 90 C 138 80 126 74 112 76 C 98 70 76 72 62 90 Z" fill={hair.base} />
          <Path d="M 84 52 C 98 44 120 44 132 56" stroke={hair.light} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.7} />
        </G>
      );
    case "spiky_1":
      return (
        <G>
          <Path d="M 56 104 L 52 80 L 61 84 L 58 60 L 71 68 L 74 44 L 87 57 L 98 36 L 108 55 L 122 42 L 126 63 L 140 56 L 138 78 L 148 76 L 144 104 C 136 88 120 82 100 82 C 80 82 64 88 56 104 Z" fill={hair.base} />
          <Path d="M 80 64 L 87 57 L 92 70 M 104 62 L 108 55 L 114 66" stroke={hair.light} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />
        </G>
      );
    case "long_waves":
      return (
        <G>
          <Path d="M 54 114 C 50 72 72 46 100 46 C 128 46 150 72 146 114 C 140 96 128 80 112 72 C 108 80 104 86 100 88 C 96 86 92 80 88 72 C 72 80 60 96 54 114 Z" fill={hair.base} />
          <Path d="M 56 104 C 50 130 52 160 58 190 L 68 186 C 63 160 62 132 65 112 Z" fill={hair.base} />
          <Path d="M 144 104 C 150 130 148 160 142 190 L 132 186 C 137 160 138 132 135 112 Z" fill={hair.base} />
          <Path d="M 72 62 C 80 54 90 50 98 50" stroke={hair.light} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.65} />
        </G>
      );
    case "ponytail":
      return (
        <G>
          <Path d="M 56 108 C 52 66 76 44 102 44 C 130 44 150 66 144 106 C 138 86 122 74 100 74 C 84 74 66 84 56 108 Z" fill={hair.base} />
          <Path d="M 80 56 C 92 49 112 49 124 56" stroke={hair.light} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.65} />
        </G>
      );
    case "bob":
      return (
        <G>
          <Path d="M 56 112 C 54 70 76 48 100 48 C 126 48 146 70 144 110 C 138 96 130 88 122 86 C 110 92 90 94 74 88 C 66 94 60 102 56 112 Z" fill={hair.base} />
          <Path d="M 56 106 C 52 130 54 156 60 174 L 72 174 C 66 156 64 130 66 110 Z" fill={hair.base} />
          <Path d="M 144 106 C 148 130 146 156 140 174 L 128 174 C 134 156 136 130 134 110 Z" fill={hair.base} />
          <Path d="M 78 60 C 90 53 110 53 122 60" stroke={hair.light} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.65} />
        </G>
      );
    default: // short_1: clean cut with a side part
      return (
        <G>
          <Path d="M 56 104 C 52 68 72 44 102 44 C 130 44 148 64 145 100 C 143 92 138 84 132 80 C 120 87 94 89 74 82 C 66 87 60 95 56 104 Z" fill={hair.base} />
          <Path d="M 82 56 C 94 49 114 49 126 58" stroke={hair.light} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.65} />
        </G>
      );
  }
}

// ── Body and outfits ───────────────────────────────────────────────────────────
function Body({ style, outfit, skin, female }: { style: AvatarConfig["outfitStyle"]; outfit: OutfitColors; skin: Skin; female: boolean }) {
  const torso = female
    ? "M 24 280 C 26 238 48 210 84 203 L 116 203 C 152 210 174 238 176 280 Z"
    : "M 14 280 C 16 236 40 206 82 200 L 118 200 C 160 206 184 236 186 280 Z";
  const sideShade = female
    ? "M 24 280 C 26 246 40 222 60 212 C 50 232 46 256 48 280 Z M 176 280 C 174 246 160 222 140 212 C 150 232 154 256 152 280 Z"
    : "M 14 280 C 16 244 32 218 54 208 C 44 230 40 256 42 280 Z M 186 280 C 184 244 168 218 146 208 C 156 230 160 256 158 280 Z";

  return (
    <G>
      {style === "shadow" && (
        <Path d="M 46 236 C 42 196 68 180 100 180 C 132 180 158 196 154 236 Z" fill={outfit.base} />
      )}
      {style === "hunter" && (
        <Path d="M 58 212 C 60 190 140 190 142 212 Z" fill={outfit.base} />
      )}
      <Path d={torso} fill={outfit.mid} />
      <Path d={sideShade} fill={outfit.base} opacity={0.7} />
      <OutfitDetails style={style} outfit={outfit} skin={skin} female={female} />
    </G>
  );
}

function OutfitDetails({ style, outfit, skin, female }: { style: AvatarConfig["outfitStyle"]; outfit: OutfitColors; skin: Skin; female: boolean }) {
  switch (style) {
    case "hunter": // zip jacket over a tee
      return (
        <G>
          <Path d="M 84 199 L 100 226 L 116 199 Z" fill={skin.base} />
          <Path d="M 84 199 L 100 226 L 116 199 C 112 204 106 206 100 206 C 94 206 88 204 84 199 Z" fill="#e5e7eb" />
          <Path d="M 80 198 L 98 232 L 98 280 L 76 280 L 70 214 Z" fill={outfit.base} opacity={0.55} />
          <Path d="M 120 198 L 102 232 L 102 280 L 124 280 L 130 214 Z" fill={outfit.base} opacity={0.55} />
          <Path d="M 100 230 L 100 280" stroke={outfit.accent} strokeWidth={2} />
          <Rect x={97} y={238} width={6} height={9} rx={1.5} fill={outfit.accent} />
        </G>
      );
    case "shadow": // hoodie
      return (
        <G>
          <Path d="M 82 200 C 86 216 114 216 118 200" stroke={outfit.base} strokeWidth={7} fill="none" strokeLinecap="round" />
          <Path d="M 92 214 L 90 246 M 108 214 L 110 246" stroke={outfit.accent} strokeWidth={2.2} strokeLinecap="round" />
          <Circle cx={90} cy={248} r={2.6} fill={outfit.accent} />
          <Circle cx={110} cy={248} r={2.6} fill={outfit.accent} />
          <Path d="M 66 262 L 134 262 L 128 280 L 72 280 Z" fill={outfit.base} opacity={0.45} />
        </G>
      );
    case "elegant": // blazer over a shirt
      return (
        <G>
          <Path d="M 82 200 L 100 248 L 118 200 Z" fill={outfit.accent} />
          <Path d="M 86 200 L 94 214 L 100 206 Z M 114 200 L 106 214 L 100 206 Z" fill="#d6d3d1" />
          <Path d="M 80 200 L 100 254 L 86 260 L 68 214 Z" fill={outfit.base} />
          <Path d="M 120 200 L 100 254 L 114 260 L 132 214 Z" fill={outfit.base} />
          {!female && <Path d="M 97 210 L 103 210 L 105 238 L 100 246 L 95 238 Z" fill="#7c2d3a" />}
          <Circle cx={100} cy={266} r={2.6} fill={outfit.base} />
        </G>
      );
    case "sporty": // track jacket with stripes
      return (
        <G>
          <Path d="M 84 192 L 84 206 C 92 210 108 210 116 206 L 116 192 C 110 196 90 196 84 192 Z" fill={outfit.base} />
          <Path d="M 100 206 L 100 280" stroke={outfit.accent} strokeWidth={2} />
          <Path d={female ? "M 40 236 C 50 220 64 212 80 206" : "M 30 234 C 42 216 58 208 78 202"} stroke={outfit.accent} strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d={female ? "M 160 236 C 150 220 136 212 120 206" : "M 170 234 C 158 216 142 208 122 202"} stroke={outfit.accent} strokeWidth={4} fill="none" strokeLinecap="round" />
          <Path d={female ? "M 36 248 C 46 232 60 222 74 216" : "M 26 246 C 38 228 54 218 72 212"} stroke={outfit.accent} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.85} />
          <Path d={female ? "M 164 248 C 154 232 140 222 126 216" : "M 174 246 C 162 228 146 218 128 212"} stroke={outfit.accent} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.85} />
        </G>
      );
    case "mystic": // high-collar coat with gold trim
      return (
        <G>
          <Path d="M 76 182 L 80 210 L 100 220 L 120 210 L 124 182 C 114 194 86 194 76 182 Z" fill={outfit.base} />
          <Path d="M 76 182 L 80 210 L 100 220 L 120 210 L 124 182" stroke={outfit.accent} strokeWidth={2} fill="none" strokeLinejoin="round" />
          <Path d="M 100 220 L 100 280" stroke={outfit.accent} strokeWidth={2} />
          <Path d="M 94 232 L 100 238 L 106 232 L 100 226 Z" fill={outfit.accent} />
        </G>
      );
    default: // starter: crew-neck tee
      return (
        <G>
          <Path d="M 82 199 C 86 214 114 214 118 199 L 114 199 C 110 208 90 208 86 199 Z" fill={outfit.base} />
        </G>
      );
  }
}
