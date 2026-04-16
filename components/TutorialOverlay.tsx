/**
 * ARISE First-Launch Tutorial
 * Full-screen illustrated onboarding — runs once after onboarding completes.
 * - Top 3/4: SVG illustration of the screen being explained with callouts
 * - Bottom 1/4: Short description + chain-of-steps progress logos
 * No restart button in profile — this only shows on first launch.
 */
import React, {
  createContext, useCallback, useContext, useEffect, useRef, useState,
} from "react";
import {
  Animated, Dimensions, Easing, Pressable, Text, View,
} from "react-native";
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useGameStore } from "../stores/game-store";
import { useSystemTheme } from "../hooks/use-system-theme";

const { width: W, height: H } = Dimensions.get("window");

// ── Chain steps shown as progress logos ──────────────────────────────────────
const CHAIN = [
  { emoji: "🎯", label: "Focus" },
  { emoji: "⚡", label: "Challenge" },
  { emoji: "✓",  label: "Complete" },
  { emoji: "🏆", label: "Claim XP" },
  { emoji: "📈", label: "Level Up" },
  { emoji: "🌟", label: "Aura" },
];

// ── Step definitions ──────────────────────────────────────────────────────────
type TutStep = {
  id: string;
  title: string;
  desc: string;         // ≤ 2 lines
  chainActive: number;  // which chain step is highlighted (-1 = all dim)
  screen: "overview" | "challenges" | "generate" | "complete" | "claim" | "tasks" | "goals" | "avatar";
  cta: string;
  navigateTo?: string;
};

const STEPS: TutStep[] = [
  {
    id: "welcome",
    title: "The ARISE System",
    desc: "Every day is a mission. Complete challenges, earn XP, level up for real.",
    chainActive: -1,
    screen: "overview",
    cta: "Begin →",
  },
  {
    id: "focus",
    title: "Pick Your Focus",
    desc: "Choose what you want to master — fitness, discipline, study, or more.",
    chainActive: 0,
    screen: "challenges",
    cta: "Next →",
  },
  {
    id: "generate",
    title: "AI Generates Challenges",
    desc: "Tap ✨ AI Suggest — the system creates challenges tailored to your focus.",
    chainActive: 1,
    screen: "generate",
    cta: "Next →",
    navigateTo: "/(tabs)/quests",
  },
  {
    id: "complete",
    title: "Check Off Each Challenge",
    desc: "Tap the circle to mark done. Complete all challenges before midnight.",
    chainActive: 2,
    screen: "complete",
    cta: "Next →",
  },
  {
    id: "claim",
    title: "Claim Your XP Reward",
    desc: "All done? Tap CLAIM REWARD to collect XP and level up your aura.",
    chainActive: 3,
    screen: "claim",
    cta: "Next →",
  },
  {
    id: "tasks",
    title: "Track Daily Tasks",
    desc: "Add tasks to Today, Tomorrow, or leave them Unscheduled. Set reminders.",
    chainActive: 4,
    screen: "tasks",
    cta: "Next →",
    navigateTo: "/(tabs)/missions",
  },
  {
    id: "goals",
    title: "Build Life Goals",
    desc: "Add long-term goals. Every tap fills your Progress Map — one triangle per session.",
    chainActive: 4,
    screen: "goals",
    cta: "Next →",
    navigateTo: "/(tabs)/index",
  },
  {
    id: "avatar",
    title: "Level Up Your Hunter",
    desc: "XP → levels → Hunter Class. Customize your avatar and grow your aura.",
    chainActive: 5,
    screen: "avatar",
    cta: "Got it →",
  },
  {
    id: "done",
    title: "The System is Ready",
    desc: "Your journey starts now. The ARISE system will track everything.",
    chainActive: -1,
    screen: "overview",
    cta: "Enter the System →",
  },
];

// ── SVG Screen Illustrations ──────────────────────────────────────────────────
const CYAN   = "#67e8f9";
const BLUE   = "#0ea5e9";
const PURPLE = "#a78bfa";
const GREEN  = "#4ade80";
const GOLD   = "#fbbf24";
const DARK   = "#0b1628";
const PANEL  = "#0f2040";
const MUTED  = "#4a7a9b";

function IllustrationOverview() {
  // The chain process: icons connected by arrows
  const cx = W * 0.5;
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      {/* Title */}
      <SvgText x={W/2} y={52} textAnchor="middle" fill={CYAN} fontSize={22} fontWeight="900" letterSpacing={2}>ARISE</SvgText>
      <SvgText x={W/2} y={76} textAnchor="middle" fill={MUTED} fontSize={12}>Daily Life · Gamified</SvgText>

      {/* Central loop: 6 icons in a hexagon */}
      {CHAIN.map((c, i) => {
        const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const r = W * 0.28;
        const x = cx + r * Math.cos(angle);
        const y = H * 0.3 + r * Math.sin(angle);
        const nextAngle = ((i + 1) / 6) * Math.PI * 2 - Math.PI / 2;
        const nx = cx + r * Math.cos(nextAngle);
        const ny = H * 0.3 + r * Math.sin(nextAngle);
        return (
          <G key={i}>
            <Line x1={x} y1={y} x2={nx} y2={ny} stroke={CYAN} strokeWidth={1} strokeOpacity={0.3} strokeDasharray="4 4"/>
            <Circle cx={x} cy={y} r={28} fill={PANEL} stroke={CYAN} strokeWidth={1.5} strokeOpacity={0.6}/>
            <SvgText x={x} y={y+2} textAnchor="middle" fontSize={20}>{c.emoji}</SvgText>
            <SvgText x={x} y={y+20} textAnchor="middle" fill={CYAN} fontSize={9} fontWeight="700" opacity={0.8}>{c.label}</SvgText>
          </G>
        );
      })}

      {/* Center circle */}
      <Circle cx={cx} cy={H * 0.3} r={36} fill={BLUE} opacity={0.15} stroke={BLUE} strokeWidth={2}/>
      <SvgText x={cx} y={H * 0.3 - 6} textAnchor="middle" fill="#fff" fontSize={24} fontWeight="900">⚡</SvgText>
      <SvgText x={cx} y={H * 0.3 + 14} textAnchor="middle" fill={CYAN} fontSize={10} fontWeight="800">DAILY LOOP</SvgText>

      {/* Bottom tagline */}
      <SvgText x={W/2} y={H * 0.58} textAnchor="middle" fill={MUTED} fontSize={11}>Complete the loop every day to grow stronger</SvgText>
    </Svg>
  );
}

function IllustrationChallenges() {
  const y0 = 60;
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={W/2} y={36} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>⚡ CHALLENGES</SvgText>
      {/* Focus chips row */}
      {["Discipline","Fitness","Study","Recovery"].map((f, i) => {
        const active = i === 1;
        const chipW = 80, chipH = 28, gap = 8;
        const total = 4 * chipW + 3 * gap;
        const x = (W - total) / 2 + i * (chipW + gap);
        return (
          <G key={f}>
            <Rect x={x} y={y0} width={chipW} height={chipH} rx={14}
              fill={active ? BLUE : PANEL} stroke={active ? CYAN : MUTED} strokeWidth={active ? 1.5 : 0.5} strokeOpacity={0.5}/>
            <SvgText x={x + chipW/2} y={y0 + 14} textAnchor="middle" fill={active ? "#fff" : MUTED} fontSize={10} fontWeight={active?"800":"400"}>{f}</SvgText>
          </G>
        );
      })}
      {/* Arrow pointing to focus chips */}
      <SvgText x={W - 20} y={y0 + 14} textAnchor="end" fill={GOLD} fontSize={10} fontWeight="800">← tap a focus</SvgText>

      {/* Challenges panel */}
      <Rect x={16} y={108} width={W-32} height={H * 0.62 - 130} rx={16} fill={PANEL} stroke={CYAN} strokeWidth={1} strokeOpacity={0.3}/>
      <SvgText x={30} y={130} fill={CYAN} fontSize={10} fontWeight="900" letterSpacing={1}>DAILY CHALLENGES</SvgText>

      {/* 4 quest slots */}
      {["Go for a 20 min run", "Drink 2L of water", "No junk food today", "Read for 30 minutes"].map((q, i) => {
        const sy = 142 + i * 44;
        const colors = [CYAN, PURPLE, GREEN, GOLD];
        return (
          <G key={i}>
            <Rect x={24} y={sy} width={W-48} height={36} rx={10} fill="#0a1a30" stroke={colors[i]} strokeWidth={2} strokeOpacity={0.4} strokeDasharray={i === 0 ? "none" : "3 3"}/>
            <Rect x={24} y={sy} width={4} height={36} rx={2} fill={colors[i]} opacity={0.8}/>
            <SvgText x={38} y={sy+22} fill={i === 0 ? "#fff" : MUTED} fontSize={11}>{q}</SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

function IllustrationGenerate() {
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={W/2} y={36} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>⚡ CHALLENGES</SvgText>

      {/* Count stepper + AI button row */}
      <Rect x={16} y={55} width={120} height={38} rx={12} fill={PANEL} stroke={MUTED} strokeWidth={0.5}/>
      <SvgText x={30} y={70} fill={MUTED} fontSize={9} fontWeight="800">CHALLENGES</SvgText>
      <SvgText x={30} y={84} fill={"#fff"} fontSize={14} fontWeight="900">− 4 +</SvgText>

      {/* AI Suggest button — highlighted with pulse ring */}
      <Circle cx={W - 80} cy={74} r={42} fill={BLUE} opacity={0.12} stroke={CYAN} strokeWidth={1.5} strokeDasharray="4 4"/>
      <Rect x={W - 152} y={54} width={120} height={38} rx={12} fill={BLUE} stroke={CYAN} strokeWidth={2}/>
      <SvgText x={W - 92} y={78} textAnchor="middle" fill="#fff" fontSize={13} fontWeight="900">✨ AI Suggest</SvgText>

      {/* Arrow pointing to button */}
      <Path d={`M ${W-92} 100 L ${W-92} 112`} stroke={GOLD} strokeWidth={2} strokeLinecap="round"/>
      <Path d={`M ${W-98} 110 L ${W-92} 118 L ${W-86} 110`} stroke={GOLD} strokeWidth={2} strokeLinecap="round" fill="none"/>
      <SvgText x={W-92} y={132} textAnchor="middle" fill={GOLD} fontSize={10} fontWeight="800">TAP THIS</SvgText>

      {/* Quest slots filling in with animation dots */}
      {[0,1,2,3].map(i => {
        const sy = 150 + i * 44;
        const colors = [CYAN, PURPLE, GREEN, GOLD];
        const texts = ["Go for a 20 min run ✓", "Drink 2L of water ✓", "No junk food today…", "Read for 30 minutes…"];
        return (
          <G key={i}>
            <Rect x={16} y={sy} width={W-32} height={36} rx={10} fill="#0a1a30" stroke={colors[i]} strokeWidth={1.5} strokeOpacity={0.5}/>
            <Rect x={16} y={sy} width={4} height={36} rx={2} fill={colors[i]}/>
            <SvgText x={30} y={sy+22} fill={i < 2 ? "#fff" : MUTED} fontSize={11}>{texts[i]}</SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

function IllustrationComplete() {
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={W/2} y={36} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>TODAY'S CHALLENGES</SvgText>

      {[0,1,2,3].map(i => {
        const sy = 55 + i * 50;
        const colors = [CYAN, PURPLE, GREEN, GOLD];
        const done = i < 2;
        const tasks = ["20 min run", "Drink 2L water", "No junk food", "Read 30 min"];
        return (
          <G key={i}>
            <Rect x={16} y={sy} width={W-32} height={40} rx={10}
              fill={done ? "#0a2a1a" : "#0a1a30"}
              stroke={done ? GREEN : colors[i]} strokeWidth={1.5} strokeOpacity={done ? 0.7 : 0.3}/>
            <Rect x={16} y={sy} width={4} height={40} rx={2} fill={colors[i]}/>
            {/* Checkbox */}
            <Circle cx={W-42} cy={sy+20} r={13}
              fill={done ? GREEN : "transparent"} stroke={done ? GREEN : MUTED} strokeWidth={2}/>
            {done && <SvgText x={W-42} y={sy+25} textAnchor="middle" fill="#fff" fontSize={13} fontWeight="900">✓</SvgText>}
            <SvgText x={34} y={sy+24} fill={done ? "#aaa" : "#fff"} fontSize={12}
             >{tasks[i]}</SvgText>
            {/* Arrow on first incomplete */}
            {i === 2 && (
              <G>
                <Path d={`M ${W-42} 140 L ${W-42} 128`} stroke={GOLD} strokeWidth={2}/>
                <SvgText x={W-42} y={158} textAnchor="middle" fill={GOLD} fontSize={9} fontWeight="800">tap to check</SvgText>
              </G>
            )}
          </G>
        );
      })}

      {/* Progress bar */}
      <Rect x={16} y={265} width={W-32} height={8} rx={4} fill={PANEL}/>
      <Rect x={16} y={265} width={(W-32)*0.5} height={8} rx={4} fill={GREEN}/>
      <SvgText x={W/2} y={285} textAnchor="middle" fill={MUTED} fontSize={10}>2 / 4 complete</SvgText>
    </Svg>
  );
}

function IllustrationClaim() {
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={W/2} y={36} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>ALL CHALLENGES DONE!</SvgText>

      {/* All 4 done */}
      {[0,1,2,3].map(i => {
        const sy = 50 + i * 44;
        const tasks = ["20 min run", "Drink 2L water", "No junk food", "Read 30 min"];
        return (
          <G key={i}>
            <Rect x={16} y={sy} width={W-32} height={36} rx={10} fill="#0a2a1a" stroke={GREEN} strokeWidth={1} strokeOpacity={0.6}/>
            <Circle cx={W-38} cy={sy+18} r={11} fill={GREEN}/>
            <SvgText x={W-38} y={sy+22} textAnchor="middle" fill="#fff" fontSize={11} fontWeight="900">✓</SvgText>
            <SvgText x={30} y={sy+22} fill="#888" fontSize={11}>{tasks[i]}</SvgText>
          </G>
        );
      })}

      {/* Progress bar full */}
      <Rect x={16} y={232} width={W-32} height={8} rx={4} fill={GREEN}/>
      <SvgText x={W/2} y={252} textAnchor="middle" fill={GREEN} fontSize={10} fontWeight="800">4 / 4 ✓</SvgText>

      {/* Claim button — glowing, pulsing */}
      <Rect x={16} y={265} width={W-32} height={52} rx={14} fill={BLUE} stroke={CYAN} strokeWidth={2}/>
      <Circle cx={W/2} cy={291} r={70} fill={BLUE} opacity={0.15}/>
      <SvgText x={W/2} y={296} textAnchor="middle" fill="#fff" fontSize={16} fontWeight="900">🏆 CLAIM REWARD · +50 XP</SvgText>

      {/* Arrow */}
      <Path d={`M ${W/2} 325 L ${W/2} 337`} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round"/>
      <Path d={`M ${W/2-8} 333 L ${W/2} 341 L ${W/2+8} 333`} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" fill="none"/>
      <SvgText x={W/2} y={355} textAnchor="middle" fill={GOLD} fontSize={11} fontWeight="800">TAP TO CLAIM XP</SvgText>
    </Svg>
  );
}

function IllustrationTasks() {
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={W/2} y={28} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>📋 TASKS</SvgText>

      {/* Mini calendar */}
      <Rect x={16} y={36} width={W-32} height={110} rx={14} fill={PANEL} stroke={CYAN} strokeWidth={1} strokeOpacity={0.3}/>
      <SvgText x={W/2} y={56} textAnchor="middle" fill="#fff" fontSize={12} fontWeight="800">April 2026</SvgText>
      {["Su","Mo","Tu","We","Th","Fr","Sa"].map((d,i) => (
        <SvgText key={d} x={28 + i * ((W-44)/7)} y={74} fill={MUTED} fontSize={9} fontWeight="700">{d}</SvgText>
      ))}
      {[1,2,3,4,5,6,7,8,9,10,11,12,13,14].map((d,i) => {
        const row = Math.floor(i/7), col = i%7;
        const isToday = d === 12, hasDot = [3,7,10].includes(d);
        return (
          <G key={d}>
            {isToday && <Circle cx={28 + col*((W-44)/7)} cy={92 + row*20} r={10} fill={BLUE}/>}
            <SvgText x={28 + col*((W-44)/7)} y={96 + row*20} textAnchor="middle"
              fill={isToday ? "#fff" : "#ccc"} fontSize={10} fontWeight={isToday?"800":"400"}>{d}</SvgText>
            {hasDot && !isToday && <Circle cx={28 + col*((W-44)/7)} cy={100 + row*20} r={2.5} fill={CYAN}/>}
          </G>
        );
      })}

      {/* Today panel */}
      <Rect x={16} y={154} width={W-32} height={50} rx={12} fill={PANEL} stroke={CYAN} strokeWidth={1.5}/>
      <SvgText x={28} y={172} fill={CYAN} fontSize={9} fontWeight="900">SUNDAY, 12 APRIL · TODAY</SvgText>
      <Rect x={24} y={178} width={W-64} height={20} rx={8} fill="#0a1a30" stroke={MUTED} strokeWidth={0.5}/>
      <SvgText x={36} y={192} fill={MUTED} fontSize={10}>New task…</SvgText>
      <SvgText x={W-42} y={178} fill={GOLD} fontSize={9} fontWeight="800">← type here</SvgText>

      {/* Task rows */}
      {["Prepare presentation", "Call the dentist"].map((t,i) => (
        <G key={i}>
          <Rect x={16} y={214+i*42} width={W-32} height={34} rx={9} fill="#0a1a30" stroke={MUTED} strokeWidth={0.5}/>
          <SvgText x={28} y={214+i*42+8} fill={MUTED} fontSize={13}>≡</SvgText>
          <Circle cx={50} cy={214+i*42+17} r={9} fill="transparent" stroke={BLUE} strokeWidth={2}/>
          <SvgText x={68} y={214+i*42+21} fill="#ccc" fontSize={11}>{t}</SvgText>
          <SvgText x={W-28} y={214+i*42+21} textAnchor="middle" fill={MUTED} fontSize={11}>⏰</SvgText>
        </G>
      ))}
    </Svg>
  );
}

function IllustrationGoals() {
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={W/2} y={28} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>🎯 LIFE GOALS</SvgText>

      {/* Progress Map triangle */}
      <Rect x={16} y={38} width={W-32} height={160} rx={14} fill={PANEL} stroke={CYAN} strokeWidth={1} strokeOpacity={0.3}/>
      <SvgText x={30} y={58} fill={CYAN} fontSize={10} fontWeight="900" letterSpacing={1}>PROGRESS MAP · MONTH 1</SvgText>

      {/* Triangle cells */}
      {(() => {
        const cells = [];
        const colors = [CYAN, PURPLE, GREEN, CYAN, PURPLE];
        let tapIdx = 0;
        const S = 14, GAP = 4;
        for (let row = 0; row < 5; row++) {
          for (let col = 0; col <= row; col++) {
            const totalW = (row+1)*S + row*GAP;
            const startX = W/2 - totalW/2;
            const x = startX + col*(S+GAP);
            const y = 68 + row*18;
            const filled = tapIdx < 8;
            cells.push(
              <Path key={`${row}-${col}`}
                d={`M ${x} ${y+S*0.86} L ${x+S/2} ${y} L ${x+S} ${y+S*0.86} Z`}
                fill={filled ? colors[tapIdx % colors.length] : "transparent"}
                stroke={filled ? colors[tapIdx % colors.length] : MUTED}
                strokeWidth={0.8} opacity={filled ? 0.85 : 0.25}/>
            );
            tapIdx++;
          }
        }
        return cells;
      })()}
      <SvgText x={W/2} y={168} textAnchor="middle" fill={MUTED} fontSize={9}>8/21 cells · tap a goal to fill</SvgText>

      {/* Goal cards */}
      {[
        { title: "Run a 5K", pct: 38, color: CYAN },
        { title: "Learn Spanish", pct: 19, color: PURPLE },
      ].map((g, i) => (
        <G key={i}>
          <Rect x={16} y={210+i*72} width={W-32} height={60} rx={12} fill="#0a1a30" stroke={g.color} strokeWidth={1.5} strokeOpacity={0.5}/>
          <SvgText x={28} y={233+i*72} fill={g.color} fontSize={13} fontWeight="800">{g.title}</SvgText>
          <Rect x={24} y={240+i*72} width={W-64} height={6} rx={3} fill={PANEL}/>
          <Rect x={24} y={240+i*72} width={(W-64)*g.pct/100} height={6} rx={3} fill={g.color}/>
          <SvgText x={28} y={258+i*72} fill={MUTED} fontSize={9}>{g.pct}% complete · tap to log progress</SvgText>
        </G>
      ))}

      {/* + Goal button hint */}
      <Rect x={W-110} y={210} width={90} height={30} rx={10} fill={BLUE} stroke={CYAN} strokeWidth={1}/>
      <SvgText x={W-65} y={230} textAnchor="middle" fill="#fff" fontSize={11} fontWeight="900">+ Goal</SvgText>
      <Path d={`M ${W-65} 245 L ${W-65} 255`} stroke={GOLD} strokeWidth={2} strokeLinecap="round"/>
      <SvgText x={W-65} y={265} textAnchor="middle" fill={GOLD} fontSize={9} fontWeight="800">tap here</SvgText>
    </Svg>
  );
}

function IllustrationAvatar() {
  const cx = W / 2;
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={cx} y={28} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>👤 PROFILE</SvgText>

      {/* Avatar card */}
      <Rect x={60} y={40} width={W-120} height={180} rx={18} fill={PANEL} stroke={PURPLE} strokeWidth={1.5}/>
      {/* Aura glow rings */}
      {[80,60,40].map((r,i) => (
        <Ellipse key={i} cx={cx} cy={120} rx={r} ry={r*1.1} fill="none" stroke={PURPLE} strokeWidth={1} strokeOpacity={0.2+i*0.1}/>
      ))}
      {/* Avatar figure */}
      <Circle cx={cx} cy={95} r={28} fill="#c07d44"/>
      <Rect x={cx-22} y={118} width={44} height={60} rx={8} fill="#2d3748"/>
      {/* Level badge */}
      <Rect x={cx-22} y={210} width={44} height={20} rx={10} fill={BLUE}/>
      <SvgText x={cx} y={224} textAnchor="middle" fill="#fff" fontSize={10} fontWeight="900">LV 4</SvgText>
      {/* Name */}
      <SvgText x={cx} y={248} textAnchor="middle" fill="#fff" fontSize={16} fontWeight="900">Hunter</SvgText>
      <SvgText x={cx} y={264} textAnchor="middle" fill={PURPLE} fontSize={12}>Warrior Class</SvgText>

      {/* XP bar */}
      <Rect x={40} y={278} width={W-80} height={10} rx={5} fill="#0a1a30"/>
      <Rect x={40} y={278} width={(W-80)*0.62} height={10} rx={5} fill={PURPLE}/>
      <SvgText x={W/2} y={302} textAnchor="middle" fill={MUTED} fontSize={9}>620 / 1000 XP to next level</SvgText>

      {/* Stats row */}
      {[["STR","68",GREEN],["INT","45",CYAN],["FOC","71",BLUE],["HAP","55",GOLD]].map(([stat,val,col],i) => {
        const bx = 20 + i * ((W-40)/4);
        return (
          <G key={stat}>
            <Rect x={bx} y={318} width={(W-40)/4 - 8} height={36} rx={8} fill={PANEL}/>
            <SvgText x={bx+(W-40)/8-4} y={333} textAnchor="middle" fill={col as string} fontSize={12} fontWeight="900">{val}</SvgText>
            <SvgText x={bx+(W-40)/8-4} y={348} textAnchor="middle" fill={MUTED} fontSize={8}>{stat}</SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

const ILLUSTRATIONS: Record<TutStep["screen"], React.ComponentType> = {
  overview:   IllustrationOverview,
  challenges: IllustrationChallenges,
  generate:   IllustrationGenerate,
  complete:   IllustrationComplete,
  claim:      IllustrationClaim,
  tasks:      IllustrationTasks,
  goals:      IllustrationGoals,
  avatar:     IllustrationAvatar,
};

// ── Context ───────────────────────────────────────────────────────────────────
type CtxVal = { startTutorial: () => void };
const Ctx = createContext<CtxVal>({ startTutorial: () => {} });
export function useTutorial() { return useContext(Ctx); }

// ── Provider ──────────────────────────────────────────────────────────────────
export function TutorialProvider({ children }: { children: React.ReactNode }) {
  const { markTutorialSeen } = useGameStore();
  const [active, setActive] = useState(false);
  const [idx, setIdx]       = useState(0);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const startTutorial = useCallback(() => {
    if (!isMounted.current) return;
    setIdx(0);
    setActive(true);
  }, []);

  function advance() {
    if (!isMounted.current) return;
    const step = STEPS[idx];
    const isLast = idx >= STEPS.length - 1;
    if (isLast) {
      markTutorialSeen();
      setActive(false);
      try { router.replace("/(tabs)/index" as any); } catch {}
      return;
    }
    if (step.navigateTo) { try { router.replace(step.navigateTo as any); } catch {} }
    setIdx(i => i + 1);
  }

  function skip() {
    if (!isMounted.current) return;
    setActive(false);
    markTutorialSeen();
  }

  return (
    <Ctx.Provider value={{ startTutorial }}>
      {children}
      {active && (
        <TutorialScreen
          step={STEPS[idx]} idx={idx} total={STEPS.length}
          onAdvance={advance} onSkip={skip}
        />
      )}
    </Ctx.Provider>
  );
}

// ── Full-screen tutorial screen ───────────────────────────────────────────────
function TutorialScreen({ step, idx, total, onAdvance, onSkip }: {
  step: TutStep; idx: number; total: number;
  onAdvance: () => void; onSkip: () => void;
}) {
  const insets = useSafeAreaInsets();
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    fadeAnim.setValue(0); slideAnim.setValue(30);
    const anim = Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 320, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 320, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [idx]);

  const Illustration = ILLUSTRATIONS[step.screen];

  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, backgroundColor: DARK }}>
      {/* Skip */}
      <Pressable
        onPress={onSkip}
        hitSlop={16}
        style={{ position: "absolute", top: insets.top + 14, right: 20, zIndex: 10001,
          backgroundColor: "rgba(103,232,249,0.1)", borderRadius: 20,
          paddingHorizontal: 16, paddingVertical: 8,
          borderWidth: 1, borderColor: "rgba(103,232,249,0.3)" }}>
        <Text style={{ color: CYAN, fontWeight: "700", fontSize: 13 }}>Skip</Text>
      </Pressable>

      {/* Illustration — top ~62% */}
      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        <Illustration/>
      </Animated.View>

      {/* Bottom panel — ~38% of screen */}
      <Animated.View style={{
        flex: 1,
        backgroundColor: "#080f1c",
        borderTopWidth: 1, borderTopColor: "rgba(103,232,249,0.2)",
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: Math.max(insets.bottom + 12, 20),
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}>
        {/* Chain progress */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
          {CHAIN.map((c, i) => {
            const isActive = step.chainActive === i;
            const isDone   = step.chainActive > i;
            const isLast   = i === CHAIN.length - 1;
            return (
              <View key={i} style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={{
                  width: isActive ? 42 : 30, height: isActive ? 42 : 30,
                  borderRadius: isActive ? 21 : 15,
                  backgroundColor: isActive ? BLUE : isDone ? "rgba(34,197,94,0.2)" : "rgba(255,255,255,0.05)",
                  borderWidth: isActive ? 2 : 1,
                  borderColor: isActive ? CYAN : isDone ? GREEN : "rgba(255,255,255,0.1)",
                  alignItems: "center", justifyContent: "center",
                }}>
                  <Text style={{ fontSize: isActive ? 18 : 13 }}>{c.emoji}</Text>
                </View>
                {!isLast && (
                  <View style={{ width: 18, height: 1.5, backgroundColor: isDone ? GREEN : "rgba(255,255,255,0.1)", marginHorizontal: 2 }}/>
                )}
              </View>
            );
          })}
        </View>

        {/* Step title */}
        <Text style={{ color: "#fff", fontSize: 20, fontWeight: "900", marginBottom: 6, letterSpacing: 0.2 }}>
          {step.title}
        </Text>

        {/* Step description */}
        <Text style={{ color: "#87a7c7", fontSize: 14, lineHeight: 20, marginBottom: 16, flex: 1 }}>
          {step.desc}
        </Text>

        {/* CTA + progress dots row */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          {/* Dots */}
          <View style={{ flexDirection: "row", gap: 4, flex: 1 }}>
            {Array.from({ length: total }).map((_, i) => (
              <View key={i} style={{
                height: 5, borderRadius: 3, flex: i === idx ? 2 : 1,
                backgroundColor: i === idx ? CYAN : i < idx ? GREEN : "rgba(255,255,255,0.12)",
              }}/>
            ))}
          </View>
          {/* Button */}
          <Pressable onPress={onAdvance} style={{
            backgroundColor: BLUE, borderRadius: 14,
            paddingHorizontal: 24, paddingVertical: 13,
          }}>
            <Text style={{ color: "#fff", fontWeight: "900", fontSize: 15 }}>{step.cta}</Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}
