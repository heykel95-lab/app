import React from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";

type Props = {
  size?: number;
  variant?: "icon" | "full" | "wordmark";
};

export default function AriseLogo({ size = 120, variant = "icon" }: Props) {
  if (variant === "wordmark") return <WordmarkLogo size={size} />;
  if (variant === "full") return <FullLogo size={size} />;
  return <IconLogo size={size} />;
}

function IconLogo({ size }: { size: number }) {
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Defs>
          <LinearGradient id="markBg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#111827" />
            <Stop offset="54%" stopColor="#15162a" />
            <Stop offset="100%" stopColor="#050816" />
          </LinearGradient>
          <LinearGradient id="markAccent" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#7dd3fc" />
            <Stop offset="48%" stopColor="#8b5cf6" />
            <Stop offset="100%" stopColor="#22c55e" />
          </LinearGradient>
        </Defs>
        <Rect x="4" y="4" width="112" height="112" rx="28" fill="url(#markBg)" />
        <Circle cx="60" cy="60" r="38" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="12" />
        <Path
          d="M31 78 L54 28 C56 24 64 24 66 28 L89 78 C91 82 88 86 84 86 H75 C72 86 70 84 69 81 L65 71 H55 L51 81 C50 84 48 86 45 86 H36 C32 86 29 82 31 78 Z"
          fill="url(#markAccent)"
        />
        <Path d="M58 54 L62 54 L66 64 H54 Z" fill="#050816" opacity="0.72" />
      </Svg>
    </View>
  );
}

function WordmarkLogo({ size }: { size: number }) {
  const height = size * 0.3;
  return (
    <View style={{ width: size, height }}>
      <Svg width={size} height={height} viewBox={`0 0 ${size} ${height}`}>
        <SvgText
          x="0"
          y={height * 0.72}
          fill="#e5e7eb"
          fontSize={height * 0.72}
          fontWeight="900"
          letterSpacing="2"
        >
          ARISE
        </SvgText>
        <Rect x="0" y={height - 5} width={size * 0.36} height="3" rx="1.5" fill="#8b5cf6" />
      </Svg>
    </View>
  );
}

function FullLogo({ size }: { size: number }) {
  return (
    <View style={{ alignItems: "center", gap: 10 }}>
      <IconLogo size={size} />
      <WordmarkLogo size={size * 1.35} />
    </View>
  );
}
