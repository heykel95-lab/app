import React from "react";
import { View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";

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
          <LinearGradient id="ariseMarkBg" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#7d6ff8" />
            <Stop offset="100%" stopColor="#4f3fd6" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="120" height="120" rx="30" fill="url(#ariseMarkBg)" />
        <Path d="M 36 88 L 60 32 L 84 88" stroke="#ffffff" strokeWidth="13" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M 49 70 L 71 70" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" />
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
          fontWeight="700"
          letterSpacing="0.3"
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
