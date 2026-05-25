/**
 * ARISE First-Launch Tutorial
 * Full-screen illustrated onboarding — runs once after onboarding completes.
 * - Top 3/4: SVG illustration of the screen being explained with callouts
 * - Bottom 1/4: Short description + chain-of-steps progress logos
 * Can be shown after onboarding or restarted from profile settings.
 */
import React, {
  createContext, useCallback, useContext, useEffect, useRef, useState,
} from "react";
import {
  Animated, Dimensions, Easing, InteractionManager, Pressable, Text, View,
} from "react-native";
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, usePathname } from "expo-router";
import { useGameStore } from "../stores/game-store";

const { width: W, height: H } = Dimensions.get("window");

// ── Chain steps shown as progress logos ──────────────────────────────────────
const CHAIN = [
  { emoji: "01", label: "Focus" },
  { emoji: "02", label: "Generate" },
  { emoji: "03", label: "Claim XP" },
  { emoji: "04", label: "Tasks" },
  { emoji: "05", label: "Goals" },
  { emoji: "06", label: "Avatar" },
];

// ── Step definitions ──────────────────────────────────────────────────────────
type TutStep = {
  id: string;
  title: string;
  desc: string;         // ≤ 2 lines
  chainActive: number;  // which chain step is highlighted (-1 = all dim)
  screen: "overview" | "challenges" | "generate" | "complete" | "claim" | "tasks" | "notes" | "goals" | "avatar";
  cta: string;
  navigateTo?: string;
};

const STEPS: TutStep[] = [
  {
    id: "welcome",
    title: "Your Command Center",
    desc: "ARISE links quests, tasks, date notes, goals, XP, and avatar growth into one daily loop.",
    chainActive: -1,
    screen: "overview",
    cta: "Begin ->",
  },
  {
    id: "focus",
    title: "Choose the Direction",
    desc: "Pick focus areas and styles so generated quests match the kind of day you want.",
    chainActive: 0,
    screen: "challenges",
    cta: "Next ->",
  },
  {
    id: "generate",
    title: "Generate Your Quest Set",
    desc: "Choose 4 to 6 quests, lock the ones you like, then generate the rest.",
    chainActive: 1,
    screen: "generate",
    cta: "Next ->",
    navigateTo: "/quests",
  },
  {
    id: "complete",
    title: "Complete the Day",
    desc: "Check quests off as you finish them. When the set is done, the reward is ready.",
    chainActive: 2,
    screen: "complete",
    cta: "Next ->",
  },
  {
    id: "claim",
    title: "Claim XP and Stats",
    desc: "Claiming rewards grows XP, stats, level, class progress, and aura.",
    chainActive: 2,
    screen: "claim",
    cta: "Next ->",
  },
  {
    id: "tasks",
    title: "Plan With Drag and Drop",
    desc: "Drag tasks across the Unscheduled divider to plan or unplan them, then reorder inside each area.",
    chainActive: 3,
    screen: "tasks",
    cta: "Next ->",
    navigateTo: "/missions",
  },
  {
    id: "notes",
    title: "Write Notes by Date",
    desc: "Each calendar day has its own notes. Mix plain text, bullets, and checkboxes in one note.",
    chainActive: 3,
    screen: "notes",
    cta: "Next ->",
  },
  {
    id: "goals",
    title: "See Active Goals First",
    desc: "Running monthly goals appear high on Home with combined progress and nearest deadline.",
    chainActive: 4,
    screen: "goals",
    cta: "Next ->",
    navigateTo: "/",
  },
  {
    id: "avatar",
    title: "Preview and Modify Avatar",
    desc: "Tap your avatar to open a preview window, rotate it, then jump into customization.",
    chainActive: 5,
    screen: "avatar",
    navigateTo: "/profile",
    cta: "Next ->",
  },
  {
    id: "done",
    title: "The System is Ready",
    desc: "Use the daily loop: generate quests, drag tasks, write notes, push goals, and claim growth.",
    chainActive: -1,
    screen: "overview",
    cta: "Enter ->",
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

function normalizeTutorialReturnPath(pathname: string | null | undefined) {
  if (!pathname || pathname === "/onboarding") return "/";
  return pathname;
}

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
      <SvgText x={cx} y={H * 0.3 + 4} textAnchor="middle" fill="#fff" fontSize={22} fontWeight="900">A</SvgText>
      <SvgText x={cx} y={H * 0.3 + 24} textAnchor="middle" fill={CYAN} fontSize={10} fontWeight="800">DAILY LOOP</SvgText>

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
      <SvgText x={W/2} y={36} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>CHALLENGES</SvgText>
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
      <SvgText x={W/2} y={36} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>CHALLENGES</SvgText>

      {/* Count stepper + AI button row */}
      <Rect x={16} y={55} width={120} height={38} rx={12} fill={PANEL} stroke={MUTED} strokeWidth={0.5}/>
      <SvgText x={30} y={70} fill={MUTED} fontSize={9} fontWeight="800">CHALLENGES</SvgText>
      <SvgText x={30} y={84} fill={"#fff"} fontSize={14} fontWeight="900">− 4 +</SvgText>

      {/* AI Suggest button — highlighted with pulse ring */}
      <Circle cx={W - 80} cy={74} r={42} fill={BLUE} opacity={0.12} stroke={CYAN} strokeWidth={1.5} strokeDasharray="4 4"/>
      <Rect x={W - 152} y={54} width={120} height={38} rx={12} fill={BLUE} stroke={CYAN} strokeWidth={2}/>
      <SvgText x={W - 92} y={78} textAnchor="middle" fill="#fff" fontSize={13} fontWeight="900">Generate</SvgText>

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
      <SvgText x={W/2} y={36} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>TODAY{"'"}S CHALLENGES</SvgText>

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
      <SvgText x={W/2} y={296} textAnchor="middle" fill="#fff" fontSize={16} fontWeight="900">CLAIM REWARD · +50 XP</SvgText>

      {/* Arrow */}
      <Path d={`M ${W/2} 325 L ${W/2} 337`} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round"/>
      <Path d={`M ${W/2-8} 333 L ${W/2} 341 L ${W/2+8} 333`} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" fill="none"/>
      <SvgText x={W/2} y={355} textAnchor="middle" fill={GOLD} fontSize={11} fontWeight="800">TAP TO CLAIM XP</SvgText>
    </Svg>
  );
}

function IllustrationNotes() {
  const days = ["10", "11", "12", "13", "14"];
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={W/2} y={28} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>DATE NOTES</SvgText>

      <Rect x={16} y={42} width={W-32} height={54} rx={16} fill={PANEL} stroke={CYAN} strokeWidth={1} strokeOpacity={0.3}/>
      {days.map((day, i) => {
        const x = 44 + i * ((W - 88) / 4);
        const active = day === "12";
        return (
          <G key={day}>
            <Rect x={x - 18} y={54} width={36} height={30} rx={12} fill={active ? BLUE : "#0a1a30"} stroke={active ? CYAN : MUTED} strokeWidth={1} strokeOpacity={0.55}/>
            <SvgText x={x} y={74} textAnchor="middle" fill={active ? "#fff" : MUTED} fontSize={12} fontWeight="900">{day}</SvgText>
          </G>
        );
      })}

      <Rect x={24} y={116} width={W-48} height={204} rx={18} fill="#f8fafc" stroke="#e5e7eb" strokeWidth={1}/>
      <SvgText x={42} y={148} fill="#111827" fontSize={18} fontWeight="900">Today</SvgText>
      <SvgText x={42} y={176} fill="#374151" fontSize={12}>Plan gym session</SvgText>
      <Circle cx={48} cy={202} r={4} fill={BLUE}/>
      <SvgText x={64} y={206} fill="#374151" fontSize={12}>Buy groceries</SvgText>
      <Rect x={42} y={226} width={16} height={16} rx={4} fill="none" stroke={BLUE} strokeWidth={2}/>
      <Path d="M46 234 L50 238 L56 230" fill="none" stroke={BLUE} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
      <SvgText x={64} y={239} fill="#374151" fontSize={12}>Review quests</SvgText>
      <Line x1={42} y1={268} x2={W-42} y2={268} stroke="#e5e7eb" strokeWidth={1}/>
      <SvgText x={42} y={292} fill="#6b7280" fontSize={11}>One note can mix text, bullets, and checks.</SvgText>

      <Rect x={24} y={330} width={W-48} height={42} rx={16} fill="#ffffff" stroke="#e5e7eb" strokeWidth={1}/>
      <SvgText x={50} y={356} fill={BLUE} fontSize={14} fontWeight="900">[ ]</SvgText>
      <SvgText x={94} y={356} fill={BLUE} fontSize={20} fontWeight="900">-</SvgText>
      <Circle cx={142} cy={350} r={9} fill="#ffffff" stroke="#cbd5e1" strokeWidth={1}/>
      <Circle cx={174} cy={350} r={9} fill="#fef3c7" stroke="#fbbf24" strokeWidth={1}/>
      <Circle cx={206} cy={350} r={9} fill="#dbeafe" stroke={BLUE} strokeWidth={1}/>
      <SvgText x={W-54} y={356} textAnchor="middle" fill={MUTED} fontSize={12} fontWeight="900">Aa</SvgText>
    </Svg>
  );
}

function IllustrationTasksModern() {
  const rows = [
    { label: "Prepare presentation", section: "today", y: 86 },
    { label: "Call the dentist", section: "today", y: 132 },
    { label: "Read finance article", section: "unscheduled", y: 232 },
    { label: "Clean desk", section: "unscheduled", y: 278 },
  ];
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={W/2} y={28} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>TASK BOARD</SvgText>

      <Rect x={16} y={48} width={W-32} height={154} rx={18} fill={PANEL} stroke={CYAN} strokeWidth={1} strokeOpacity={0.35}/>
      <SvgText x={30} y={72} fill={CYAN} fontSize={11} fontWeight="900">TODAY</SvgText>
      <Rect x={W-88} y={58} width={58} height={24} rx={12} fill="#0a1a30" stroke={GREEN} strokeWidth={1} strokeOpacity={0.6}/>
      <SvgText x={W-59} y={75} textAnchor="middle" fill={GREEN} fontSize={9} fontWeight="900">2 TASKS</SvgText>

      <Rect x={16} y={214} width={W-32} height={128} rx={18} fill="#0a1a30" stroke={MUTED} strokeWidth={1} strokeOpacity={0.45}/>
      <Line x1={30} y1={214} x2={W-30} y2={214} stroke={GOLD} strokeWidth={2} strokeDasharray="6 6"/>
      <SvgText x={30} y={238} fill={GOLD} fontSize={11} fontWeight="900">UNSCHEDULED</SvgText>

      {rows.map((row, i) => {
        const isToday = row.section === "today";
        return (
          <G key={row.label}>
            <Rect x={28} y={row.y} width={W-56} height={36} rx={12} fill={isToday ? "#0b2440" : "#101827"} stroke={isToday ? CYAN : MUTED} strokeWidth={1} strokeOpacity={0.55}/>
            <SvgText x={44} y={row.y + 23} fill={MUTED} fontSize={15} fontWeight="900">=</SvgText>
            <Circle cx={70} cy={row.y + 18} r={9} fill="transparent" stroke={isToday ? CYAN : BLUE} strokeWidth={2}/>
            <SvgText x={88} y={row.y + 23} fill="#e5eef7" fontSize={11}>{row.label}</SvgText>
            {i === 1 && (
              <G>
                <Path d={`M ${W-70} ${row.y + 40} C ${W-42} ${row.y + 66}, ${W-42} 202, ${W-70} 220`} fill="none" stroke={GOLD} strokeWidth={2} strokeLinecap="round"/>
                <Path d={`M ${W-76} 216 L ${W-70} 224 L ${W-62} 218`} fill="none" stroke={GOLD} strokeWidth={2} strokeLinecap="round"/>
              </G>
            )}
          </G>
        );
      })}
      <SvgText x={W/2} y={366} textAnchor="middle" fill={MUTED} fontSize={10}>Drag to reorder or move across the divider</SvgText>
    </Svg>
  );
}

function IllustrationGoalsModern() {
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={W/2} y={28} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>RUNNING GOALS</SvgText>

      <Rect x={16} y={46} width={W-32} height={92} rx={18} fill={PANEL} stroke={CYAN} strokeWidth={1} strokeOpacity={0.4}/>
      <SvgText x={32} y={74} fill="#fff" fontSize={16} fontWeight="900">Running Now</SvgText>
      <SvgText x={32} y={98} fill={MUTED} fontSize={11}>2 active goals - 14 / 42 cells</SvgText>
      <Rect x={32} y={112} width={W-64} height={8} rx={4} fill="#0a1a30"/>
      <Rect x={32} y={112} width={(W-64)*0.33} height={8} rx={4} fill={GREEN}/>
      <SvgText x={W-34} y={75} textAnchor="end" fill={GOLD} fontSize={10} fontWeight="900">9 DAYS LEFT</SvgText>

      {[
        { title: "Run 60 km", filled: 9, color: CYAN, y: 158 },
        { title: "Study German", filled: 5, color: PURPLE, y: 250 },
      ].map(goal => (
        <G key={goal.title}>
          <Rect x={16} y={goal.y} width={W-32} height={76} rx={16} fill="#0a1a30" stroke={goal.color} strokeWidth={1} strokeOpacity={0.45}/>
          <SvgText x={30} y={goal.y + 24} fill={goal.color} fontSize={13} fontWeight="900">{goal.title}</SvgText>
          {Array.from({ length: 7 }).map((_, i) => (
            <Rect key={i} x={30 + i * 28} y={goal.y + 40} width={18} height={18} rx={5} fill={i < goal.filled / 3 ? goal.color : "transparent"} stroke={i < goal.filled / 3 ? goal.color : MUTED} strokeWidth={1} opacity={i < goal.filled / 3 ? 0.9 : 0.35}/>
          ))}
          <SvgText x={W-30} y={goal.y + 54} textAnchor="end" fill={MUTED} fontSize={10}>{goal.filled}/21</SvgText>
        </G>
      ))}
      <SvgText x={W/2} y={356} textAnchor="middle" fill={MUTED} fontSize={10}>Active monthly goals stay visible on Home</SvgText>
    </Svg>
  );
}

function IllustrationAvatarModern() {
  const cx = W / 2;
  return (
    <Svg width={W} height={H * 0.62} viewBox={`0 0 ${W} ${H * 0.62}`}>
      <Rect width={W} height={H * 0.62} fill={DARK}/>
      <SvgText x={cx} y={28} textAnchor="middle" fill={CYAN} fontSize={13} fontWeight="900" letterSpacing={1}>AVATAR PREVIEW</SvgText>

      <Rect x={34} y={48} width={W-68} height={246} rx={22} fill={PANEL} stroke={PURPLE} strokeWidth={1.5} strokeOpacity={0.75}/>
      <Circle cx={cx} cy={154} r={82} fill={PURPLE} opacity={0.08}/>
      <Ellipse cx={cx} cy={180} rx={76} ry={24} fill="none" stroke={CYAN} strokeWidth={1.4} strokeDasharray="6 6" strokeOpacity={0.65}/>
      <SvgText x={cx-86} y={184} fill={CYAN} fontSize={18} fontWeight="900">{"<"}</SvgText>
      <SvgText x={cx+86} y={184} fill={CYAN} fontSize={18} fontWeight="900">{">"}</SvgText>

      <Circle cx={cx} cy={112} r={30} fill="#c07d44"/>
      <Rect x={cx-28} y={142} width={56} height={74} rx={12} fill="#1f2937" stroke={CYAN} strokeWidth={1} strokeOpacity={0.45}/>
      <Rect x={cx-22} y={154} width={44} height={18} rx={9} fill={BLUE} opacity={0.75}/>
      <Rect x={cx-34} y={224} width={68} height={24} rx={12} fill="#0a1a30" stroke={PURPLE} strokeWidth={1}/>
      <SvgText x={cx} y={241} textAnchor="middle" fill="#fff" fontSize={11} fontWeight="900">LV 4</SvgText>

      <Rect x={44} y={314} width={W-88} height={42} rx={16} fill={BLUE} stroke={CYAN} strokeWidth={1.5}/>
      <SvgText x={cx} y={340} textAnchor="middle" fill="#fff" fontSize={13} fontWeight="900">MODIFY AVATAR</SvgText>
      <SvgText x={cx} y={276} textAnchor="middle" fill={MUTED} fontSize={10}>Tap avatar, rotate preview, then customize</SvgText>
    </Svg>
  );
}

const ILLUSTRATIONS: Record<TutStep["screen"], React.ComponentType> = {
  overview:   IllustrationOverview,
  challenges: IllustrationChallenges,
  generate:   IllustrationGenerate,
  complete:   IllustrationComplete,
  claim:      IllustrationClaim,
  tasks:      IllustrationTasksModern,
  notes:      IllustrationNotes,
  goals:      IllustrationGoalsModern,
  avatar:     IllustrationAvatarModern,
};

// ── Context ───────────────────────────────────────────────────────────────────
type CtxVal = { startTutorial: () => void };
const Ctx = createContext<CtxVal>({ startTutorial: () => {} });
export function useTutorial() { return useContext(Ctx); }

// ── Provider ──────────────────────────────────────────────────────────────────
export function TutorialProvider({ children }: { children: React.ReactNode }) {
  const { markTutorialSeen } = useGameStore();
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [idx, setIdx]       = useState(0);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const isMounted = useRef(true);
  const returnPathRef = useRef("/");

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const startTutorial = useCallback(() => {
    if (!isMounted.current) return;
    returnPathRef.current = normalizeTutorialReturnPath(pathname);
    setIdx(0);
    setIsAdvancing(false);
    setActive(true);
  }, [pathname]);

  const closeTutorial = useCallback(() => {
    markTutorialSeen();
    setIsAdvancing(false);
    setActive(false);
    const returnPath = returnPathRef.current;
    InteractionManager.runAfterInteractions(() => {
      if (!isMounted.current) return;
      try { router.replace(returnPath as any); } catch {}
    });
  }, [markTutorialSeen]);

  function advance() {
    if (!isMounted.current || isAdvancing) return;
    const step = STEPS[idx];
    const isLast = idx >= STEPS.length - 1;
    if (isLast) {
      closeTutorial();
      return;
    }
    setIsAdvancing(true);
    const nextIdx = Math.min(idx + 1, STEPS.length - 1);
    InteractionManager.runAfterInteractions(() => {
      if (!isMounted.current) return;
      if (step.navigateTo) {
        try { router.replace(step.navigateTo as any); } catch {}
      }
      setIdx(nextIdx);
      setIsAdvancing(false);
    });
  }

  function skip() {
    if (!isMounted.current) return;
    closeTutorial();
  }

  return (
    <Ctx.Provider value={{ startTutorial }}>
      {children}
      {active && STEPS[idx] && (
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
  }, [fadeAnim, idx, slideAnim]);

  const Illustration = ILLUSTRATIONS[step.screen];

  return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, backgroundColor: DARK }}>
      {/* Top bar: step counter + skip */}
      <View style={{ position: "absolute", top: insets.top + 10, left: 20, right: 20, zIndex: 10001,
        flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ backgroundColor: "rgba(103,232,249,0.1)", borderRadius: 20,
          paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1, borderColor: "rgba(103,232,249,0.2)" }}>
          <Text style={{ color: CYAN, fontWeight: "900", fontSize: 13 }}>{idx + 1} / {total}</Text>
        </View>
        <Pressable onPress={onSkip} hitSlop={16}
          style={{ backgroundColor: "rgba(103,232,249,0.1)", borderRadius: 20,
            paddingHorizontal: 16, paddingVertical: 7,
            borderWidth: 1, borderColor: "rgba(103,232,249,0.3)" }}>
          <Text style={{ color: CYAN, fontWeight: "700", fontSize: 13 }}>Skip</Text>
        </Pressable>
      </View>

      {/* Illustration — top ~62%, padded for status bar */}
      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }], paddingTop: insets.top + 50 }}>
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
