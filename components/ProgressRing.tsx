import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { fonts } from "../constants/typography";

type Props = {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  textColor?: string;
  caption?: string;
};

/** Circular progress with the count in the middle. */
export default function ProgressRing({ value, max, size = 84, stroke = 8, color = "#ffffff", track = "rgba(255,255,255,0.22)", textColor = "#ffffff", caption }: Props) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: Math.max(1, max), now: value }} style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - pct)} />
      </Svg>
      <Text style={{ color: textColor, fontFamily: fonts.extrabold, fontSize: size * 0.24 }}>{value}/{max}</Text>
      {caption ? <Text style={{ color: textColor, opacity: 0.75, fontSize: 10, fontFamily: fonts.semibold, marginTop: -2 }}>{caption}</Text> : null}
    </View>
  );
}
