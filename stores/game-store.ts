import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type MissionSection = "today" | "tomorrow" | "planned";

type Mission = {
  id: number;
  title: string;
  done: boolean;
  section: MissionSection;
  createdAt: number;
  completedAt: number | null;
  color?: string;
  dueAt?: number | null;           // scheduled timestamp for reminder
  notificationId?: string | null;  // expo notification id to cancel if needed
  note?: string;                   // optional note attached to mission
};

export type { Mission };

// Notes system
export type Note = {
  id: number;
  title: string;
  body: string;
  color: string;  // background tint
  createdAt: number;
  updatedAt: number;
  pinned: boolean;
  dateKey?: string;
  images?: string[];
};

type Goal = {
  id: number; title: string;
  totalTriangles: number; filledTriangles: number;
  color: string; createdAt: number; completedAt: number | null;
  terminatedAt?: number | null;
  tapHistory?: number[];
  monthStart?: number;
  monthEnd?: number;
  monthlyTarget?: number;
};

type DailyChallenge = {
  id: number;
  title: string;
  done: boolean;
};

type PenaltyChallenge = {
  id: number;
  title: string;
  done: boolean;
};

type Stats = {
  strength: number;
  intelligence: number;
  focus: number;
  happiness: number;
};

type Profile = {
  name: string;
  height: string;
  weight: string;
  age: string;
};

type Avatar = {
  skinTone: "light" | "tan" | "brown" | "dark";
  faceType: "round_1" | "sharp_1" | "soft_1";
  hairStyle: "short_1" | "short_2" | "spiky_1" | "long_waves" | "ponytail" | "bob";
  hairColor: "black" | "brown" | "blonde" | "silver";
  beardStyle: "none" | "short_1" | "full_1";
  outfitStyle: "starter" | "hunter" | "shadow" | "elegant" | "sporty" | "mystic";
  eyeColor: "brown" | "blue" | "green" | "gray" | "hazel" | "amber";
  gender: "male" | "female";
};

type LearnedQuestMemory = Record<string, string[]>;
type AppThemeMode = "dark" | "light";

// ── Streak / Multiplier ─────────────────────────────────────────────────────
type StreakData = {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string;
  totalQuestsCompleted: number;
  totalDaysPlayed: number;
};

// ── Onboarding ──────────────────────────────────────────────────────────────
type OnboardingStep =
  | "welcome"
  | "profile"
  | "focus"
  | "firstQuest"
  | "complete";

type GameStore = {
  missions: Mission[];
  dailyChallenges: DailyChallenge[];
  penaltyChallenges: PenaltyChallenge[];
  xp: number;
  stats: Stats;
  profile: Profile;
  avatar: Avatar;
  playerClass: string;
  systemFocus: string;
  dailyQuestStartedAt: number;
  dailyQuestDurationMs: number;
  dailyRewardClaimed: boolean;
  penaltyRewardClaimed: boolean;
  secretRewardClaimed: boolean;
  penaltyActive: boolean;
  xpMultiplier: number;
  learnedQuestMemory: LearnedQuestMemory;
  lastMissionRollDate: string;
  appTheme: AppThemeMode;
  dailyQuestCount: number;
  lastStatReward: { strength: number; intelligence: number; focus: number; happiness: number } | null;
  auraLevel: number;       // 0-5, drives aura color/intensity
  missionsDoneTotal: number; // cumulative completed missions counter
  goals: Goal[];
  notes: Note[];
  streak: StreakData;
  onboardingComplete: boolean;
  onboardingStep: OnboardingStep;
  hasSeenTutorial: boolean;
  questHistory: { date: string; focus: string; completed: boolean }[];

  // Mission actions
  addMission: (title: string, section?: MissionSection, color?: string, dueAt?: number | null, note?: string) => void;
  setMissionDue: (id: number, dueAt: number | null, notificationId?: string | null) => void;
  setMissionNote: (id: number, note: string) => void;
  updateMission: (id: number, newTitle: string) => void;
  deleteMission: (id: number) => void;
  toggleMission: (id: number) => void;
  moveMission: (id: number, section: MissionSection) => void;
  rolloverMissionSections: () => void;
  setMissionsOrder: (missions: Mission[]) => void;

  // Quest actions
  toggleDailyChallenge: (id: number) => void;
  togglePenaltyChallenge: (id: number) => void;
  claimDailyQuestReward: () => void;
  claimPenaltyQuestReward: () => void;
  claimSecretQuestReward: () => void;

  // Profile / Avatar
  updateProfile: (field: keyof Profile, value: string) => void;
  setAppTheme: (theme: AppThemeMode) => void;
  setDailyQuestCount: (count: number) => void;
  addGoal: (title: string, totalTriangles: number, color: string) => void;
  addNote: (title: string, body: string, color: string, dateKey?: string, images?: string[]) => void;
  updateNote: (id: number, title: string, body: string, color?: string, dateKey?: string, images?: string[]) => void;
  deleteNote: (id: number) => void;
  toggleNotePin: (id: number) => void;
  tapGoal: (id: number) => void;
  deleteGoal: (id: number) => void;
  terminateGoal: (id: number) => void;
  updateAvatar: (field: keyof Avatar, value: string) => void;

  // Quest generation
  setSystemFocus: (focus: string) => void;
  generateDailyQuestFromFocus: (focus: string) => void;
  setManualDailyChallenges: (focus: string, titles: string[]) => void;
  fillDailyChallengesWithSuggestions: (focus: string, titles: string[]) => void;
  checkDailyQuestState: () => void;
  resetDailyQuestCycle: () => void;

  // Onboarding
  completeOnboarding: () => void;
  setOnboardingStep: (step: OnboardingStep) => void;
  markTutorialSeen: () => void;

  // Class
  setPlayerClass: (cls: string) => void;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_GOAL_STEPS = 21;
const MONTH_GOAL_DURATION_MS = 30 * DAY_MS;

function getGoalMonthRange(now = Date.now()): { monthStart: number; monthEnd: number } {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return { monthStart: start.getTime(), monthEnd: start.getTime() + MONTH_GOAL_DURATION_MS };
}

function normalizeGoal(goal: any): Goal {
  const createdAt = typeof goal.createdAt === "number" ? goal.createdAt : Date.now();
  const range = getGoalMonthRange(createdAt);
  const monthlyTarget = MONTH_GOAL_STEPS;
  return {
    ...goal,
    createdAt,
    monthStart: typeof goal.monthStart === "number" ? goal.monthStart : range.monthStart,
    monthEnd: typeof goal.monthEnd === "number" ? goal.monthEnd : range.monthEnd,
    monthlyTarget,
    totalTriangles: monthlyTarget,
    filledTriangles: Math.min(goal.filledTriangles ?? 0, monthlyTarget),
    completedAt: goal.completedAt ?? null,
    terminatedAt: goal.terminatedAt ?? null,
    tapHistory: goal.tapHistory ?? [],
  };
}

const penaltyRecoveryChallenges: PenaltyChallenge[] = [
  { id: 1, title: "Complete one recovery walk", done: false },
  { id: 2, title: "Focus for 30 minutes without distraction", done: false },
  { id: 3, title: "Write down 3 lessons from today", done: false },
];

function normalizeFocusKey(focus: string): string {
  const f = focus.trim().toLowerCase();
  if (f.includes("fitness") || f.includes("body") || f.includes("strength") || f.includes("muscle") || f.includes("gym")) return "fitness";
  if (f.includes("focus") || f.includes("discipline") || f.includes("productivity")) return "discipline";
  if (f.includes("sleep") || f.includes("recovery") || f.includes("health")) return "recovery";
  if (f.includes("confidence") || f.includes("social")) return "confidence";
  if (f.includes("study") || f.includes("learn") || f.includes("intelligence")) return "study";
  return f || "general";
}

function uniqueTitles(titles: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const title of titles) {
    const trimmed = title.trim();
    const key = trimmed.toLowerCase();
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildDefaultDailyQuestPoolFromFocus(focus: string): string[] {
  const key = normalizeFocusKey(focus);

  if (key === "fitness") return [
    "Do 30 push-ups", "Walk 8000 steps", "Drink 2L of water",
    "Stretch for 10 minutes", "Do a short core workout",
    "Take a 20 minute brisk walk", "Do 3 sets of squats",
    "Prepare one healthy meal", "Do 20 pull-ups", "Run for 15 minutes",
  ];

  if (key === "discipline") return [
    "Deep work for 45 minutes", "No social media for 2 hours",
    "Write tomorrow's top 3 tasks", "Read 10 pages",
    "Finish one avoided task", "Clean your desk before sleep",
    "Do one task immediately after waking up", "Work in silence for one session",
    "Plan your week in 10 minutes", "Do a 25-min Pomodoro session",
  ];

  if (key === "recovery") return [
    "No caffeine after 4 PM", "Take a 15 minute walk",
    "No phone 30 minutes before sleep", "Sleep before your target bedtime",
    "Prepare tomorrow's bedtime routine", "Drink water right after waking up",
    "Do 10 minutes of light stretching", "Keep lights low before sleep",
    "Meditate for 5 minutes", "Take a proper lunch break",
  ];

  if (key === "confidence") return [
    "Start one conversation", "Hold eye contact consciously",
    "Write 3 wins from today", "Train posture for 10 minutes",
    "Speak clearly and slowly in one interaction", "Ask one direct question",
    "Say your opinion once without overthinking", "Practice confident walking for 10 minutes",
    "Give someone a genuine compliment", "Record yourself speaking for 1 minute",
  ];

  if (key === "study") return [
    "Study for 45 minutes", "Summarize one topic",
    "Solve 5 practice questions", "Review your notes",
    "Explain a concept out loud", "Do one focused revision block",
    "Write one short summary from memory", "Test yourself without notes",
    "Create a mind map for one topic", "Read one chapter actively",
  ];

  return [
    "Walk 6000 steps", "Read 10 pages", "Focus for 25 minutes",
    "Message a friend", "Write 3 wins from today",
    "Do one avoided task", "Drink more water today", "Organize one small area",
  ];
}

function buildLearnedQuestPool(focus: string, learnedQuestMemory: LearnedQuestMemory): string[] {
  const key = normalizeFocusKey(focus);
  return learnedQuestMemory[key] ?? [];
}

function pickDailyChallenges(focus: string, learnedQuestMemory: LearnedQuestMemory, count = 4): DailyChallenge[] {
  const learnedPool = buildLearnedQuestPool(focus, learnedQuestMemory);
  const defaultPool = buildDefaultDailyQuestPoolFromFocus(focus);
  const combined = uniqueTitles([...shuffleArray(learnedPool), ...shuffleArray(defaultPool)]);
  return combined.slice(0, count).map((title, index) => ({ id: index + 1, title, done: false }));
}
// keep old name for backward compat
function pickFourDailyChallenges(focus: string, learnedQuestMemory: LearnedQuestMemory): DailyChallenge[] {
  return pickDailyChallenges(focus, learnedQuestMemory, 4);
}

function buildFilledDailyChallenges(focus: string, learnedQuestMemory: LearnedQuestMemory, manualTitles: string[], count = 4): DailyChallenge[] {
  const cleanedManual = uniqueTitles(manualTitles).slice(0, count);
  const autoPool = uniqueTitles([
    ...shuffleArray(buildLearnedQuestPool(focus, learnedQuestMemory)),
    ...shuffleArray(buildDefaultDailyQuestPoolFromFocus(focus)),
  ]).filter((title) => !cleanedManual.some((m) => m.toLowerCase() === title.toLowerCase()));
  return [...cleanedManual, ...autoPool].slice(0, count).map((title, index) => ({ id: index + 1, title, done: false }));
}

function mergeLearnedMemory(current: LearnedQuestMemory, focus: string, titles: string[]): LearnedQuestMemory {
  const key = normalizeFocusKey(focus);
  const merged = uniqueTitles([...(current[key] ?? []), ...titles]);
  return { ...current, [key]: merged.slice(-30) };
}

type StatKey = keyof Stats;
function inferQuestStatType(title: string, focus: string): StatKey {
  const t = title.toLowerCase();
  const nf = normalizeFocusKey(focus);
  if (t.includes("push-up") || t.includes("walk") || t.includes("steps") || t.includes("squat") || t.includes("stretch") || t.includes("workout") || t.includes("core") || t.includes("run") || t.includes("pull-up") || t.includes("healthy meal") || t.includes("water")) return "strength";
  if (t.includes("study") || t.includes("review") || t.includes("notes") || t.includes("summary") || t.includes("concept") || t.includes("practice question") || t.includes("revision") || t.includes("read") || t.includes("mind map") || t.includes("chapter")) return "intelligence";
  if (t.includes("deep work") || t.includes("focus") || t.includes("no social media") || t.includes("avoided task") || t.includes("work in silence") || t.includes("desk") || t.includes("pomodoro") || t.includes("plan")) return "focus";
  if (t.includes("conversation") || t.includes("eye contact") || t.includes("wins") || t.includes("posture") || t.includes("speak") || t.includes("opinion") || t.includes("friend") || t.includes("sleep") || t.includes("bedtime") || t.includes("meditat") || t.includes("caffeine") || t.includes("compliment")) return "happiness";
  if (nf === "fitness") return "strength";
  if (nf === "study") return "intelligence";
  if (nf === "discipline") return "focus";
  if (nf === "confidence" || nf === "recovery") return "happiness";
  return "focus";
}

function calculateDailyStatRewards(challenges: DailyChallenge[], focus: string): Stats {
  const reward: Stats = { strength: 0, intelligence: 0, focus: 0, happiness: 0 };
  for (const challenge of challenges) {
    const statType = inferQuestStatType(challenge.title, focus);
    reward[statType] += 2;
  }
  return reward;
}

export function getLocalDayKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function rolloverMissionsIfNeeded(missions: Mission[], lastMissionRollDate: string): { missions: Mission[]; lastMissionRollDate: string } {
  const todayKey = getLocalDayKey();
  if (lastMissionRollDate === todayKey) return { missions, lastMissionRollDate };
  const rolled = missions
    .filter((m) => !(m.section === "today" && m.done))
    .map((m) => m.section === "tomorrow" ? { ...m, section: "today" as MissionSection, done: false, completedAt: null } : m);
  return { missions: rolled, lastMissionRollDate: todayKey };
}


// ── XP System — Curved progression (exported for UI) ──────────────────────────
export function getLevel(xp: number): number {
  let level = 1, threshold = 0, cost = 100;
  while (xp >= threshold + cost) { threshold += cost; cost += 50; level++; }
  return level;
}
export function getXpIntoLevel(xp: number): number {
  let threshold = 0, cost = 100;
  while (xp >= threshold + cost) { threshold += cost; cost += 50; }
  return xp - threshold;
}
export function getXpForNextLevel(xp: number): number {
  let threshold = 0, cost = 100;
  while (xp >= threshold + cost) { threshold += cost; cost += 50; }
  return cost;
}
export const LEVEL_TITLES: Record<number, string> = {
  1:"Newcomer",2:"Starter",3:"Bronze I",4:"Bronze II",5:"Bronze III",
  6:"Silver I",7:"Silver II",8:"Silver III",9:"Gold I",10:"Gold II",
  11:"Gold III",12:"Platinum I",13:"Platinum II",14:"Diamond I",15:"Diamond II",
  16:"Master",17:"Grandmaster",18:"Champion",19:"Elite",20:"Legend",
};
export function getLevelTitle(level: number): string {
  return LEVEL_TITLES[Math.min(level, 20)] ?? `Legend ${level - 19}`;
}

// "Unawakened" stays the stored key so existing saves keep working; people see "Beginner".
export function getClassLabel(playerClass: string): string {
  return playerClass === "Unawakened" ? "Beginner" : playerClass;
}

function computeXpMultiplier(streak: number): number {
  if (streak >= 14) return 2.0;
  if (streak >= 7) return 1.75;
  if (streak >= 3) return 1.5;
  if (streak >= 1) return 1.25;
  return 1.0;
}

function updateStreak(streak: StreakData, completed: boolean): StreakData {
  const today = getLocalDayKey();
  const yesterday = getLocalDayKey(new Date(Date.now() - DAY_MS));
  if (!completed) return streak;
  if (streak.lastCompletedDate === today) return streak; // already counted
  const isConsecutive = streak.lastCompletedDate === yesterday;
  const newStreak = isConsecutive ? streak.currentStreak + 1 : 1;
  return {
    currentStreak: newStreak,
    longestStreak: Math.max(streak.longestStreak, newStreak),
    lastCompletedDate: today,
    totalQuestsCompleted: streak.totalQuestsCompleted + 4,
    totalDaysPlayed: streak.totalDaysPlayed + 1,
  };
}

const defaultStreak: StreakData = {
  currentStreak: 0,
  longestStreak: 0,
  lastCompletedDate: "",
  totalQuestsCompleted: 0,
  totalDaysPlayed: 0,
};

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      missions: [],
      dailyChallenges: pickFourDailyChallenges("discipline", {}),
      penaltyChallenges: penaltyRecoveryChallenges,
      xp: 0,
      stats: { strength: 40, intelligence: 40, focus: 40, happiness: 40 },
      profile: { name: "", height: "", weight: "", age: "" },
      avatar: {
        skinTone: "tan",
        faceType: "round_1",
        hairStyle: "short_1",
        hairColor: "black",
        beardStyle: "none",
        outfitStyle: "starter",
        eyeColor: "brown",
        gender: "male",
      },
      playerClass: "Unawakened",
      systemFocus: "discipline",
      dailyQuestStartedAt: Date.now(),
      dailyQuestDurationMs: DAY_MS,
      dailyRewardClaimed: false,
      penaltyRewardClaimed: false,
      secretRewardClaimed: false,
      penaltyActive: false,
      xpMultiplier: 1,
      lastMissionRollDate: getLocalDayKey(),
      appTheme: "light",
      dailyQuestCount: 4,
      lastStatReward: null,
      auraLevel: 0,
      missionsDoneTotal: 0,
      goals: [],
      notes: [],
      streak: defaultStreak,
      onboardingComplete: false,
      onboardingStep: "welcome",
      hasSeenTutorial: false,
      questHistory: [],
      learnedQuestMemory: {
        discipline: ["Deep work for 45 minutes", "Finish one avoided task", "No social media for 2 hours", "Write tomorrow's top 3 tasks"],
        study: ["Study for 45 minutes", "Solve 5 practice questions", "Review your notes", "Explain a concept out loud"],
        fitness: ["Walk 8000 steps", "Do 30 push-ups", "Stretch for 10 minutes", "Drink 2L of water"],
      },

      addMission: (title, section = "today", color = "blue", dueAt = null, note = "") => {
        const trimmed = title.trim();
        if (!trimmed) return;
        set((state) => ({
          missions: [{
            id: Date.now() + Math.floor(Math.random() * 1000),
            title: trimmed, done: false, section, color,
            createdAt: Date.now(), completedAt: null,
            dueAt: dueAt, notificationId: null, note: note ?? '',
          }, ...state.missions],
        }));
      },

      updateMission: (id, newTitle) => {
        const trimmed = newTitle.trim();
        if (!trimmed) return;
        set((state) => ({ missions: state.missions.map((m) => m.id === id ? { ...m, title: trimmed } : m) }));
      },

      deleteMission: (id) => set((state) => ({ missions: state.missions.filter((m) => m.id !== id) })),

      toggleMission: (id) => set((state) => {
        const mission = state.missions.find((m) => m.id === id);
        const wasUndone = mission ? !mission.done : false;
        const newTotal = wasUndone ? state.missionsDoneTotal + 1 : Math.max(0, state.missionsDoneTotal - 1);
        const newAuraFromMissions = Math.min(5, Math.floor(newTotal / 3));
        return {
          missions: state.missions.map((m) => m.id === id ? { ...m, done: !m.done, completedAt: !m.done ? Date.now() : null } : m),
          missionsDoneTotal: newTotal,
          auraLevel: Math.max(state.auraLevel, newAuraFromMissions),
        };
      }),

      setMissionDue: (id, dueAt, notificationId = null) => set((state) => ({
        missions: state.missions.map((m) => m.id === id ? { ...m, dueAt, notificationId } : m),
      })),
      setMissionNote: (id, note) => set((state) => ({
        missions: state.missions.map((m) => m.id === id ? { ...m, note } : m),
      })),
      setMissionsOrder: (newMissions) => set({ missions: newMissions }),
      moveMission: (id, section) => set((state) => ({
        missions: state.missions.map((m) => m.id === id ? { ...m, section, done: section === "today" ? m.done : false, completedAt: section === "today" ? m.completedAt : null } : m),
      })),

      rolloverMissionSections: () => {
        const { missions, lastMissionRollDate } = get();
        const rolled = rolloverMissionsIfNeeded(missions, lastMissionRollDate);
        if (rolled.lastMissionRollDate !== lastMissionRollDate || rolled.missions.length !== missions.length || rolled.missions.some((m, i) => m !== missions[i])) {
          set(rolled);
        }
      },

      toggleDailyChallenge: (id) => {
        const { dailyRewardClaimed, penaltyActive } = get();
        if (dailyRewardClaimed || penaltyActive) return;
        set((state) => ({ dailyChallenges: state.dailyChallenges.map((c) => c.id === id ? { ...c, done: !c.done } : c) }));
      },

      togglePenaltyChallenge: (id) => {
        const { penaltyActive, penaltyRewardClaimed } = get();
        if (!penaltyActive || penaltyRewardClaimed) return;
        set((state) => ({ penaltyChallenges: state.penaltyChallenges.map((c) => c.id === id ? { ...c, done: !c.done } : c) }));
      },

      claimDailyQuestReward: () => {
        const { dailyChallenges, dailyRewardClaimed, xpMultiplier, penaltyActive, systemFocus, streak } = get();
        if (!dailyChallenges.length || !dailyChallenges.every((c) => c.done) || dailyRewardClaimed || penaltyActive) return;
        // Update auraLevel on quest completion
        const questsDone = (get().questHistory.filter(h => h.completed).length) + 1;
        const newAuraFromQuests = Math.min(5, Math.floor(questsDone / 3));
        const rewardedXp = Math.round(40 * xpMultiplier);
        const statReward = calculateDailyStatRewards(dailyChallenges, systemFocus);
        set((state) => ({ lastStatReward: statReward }));
        const newStreak = updateStreak(streak, true);
        const newMultiplier = computeXpMultiplier(newStreak.currentStreak);
        const today = getLocalDayKey();
        set((state) => ({
          xp: state.xp + rewardedXp,
          stats: {
            strength: state.stats.strength + statReward.strength,
            intelligence: state.stats.intelligence + statReward.intelligence,
            focus: state.stats.focus + statReward.focus,
            happiness: state.stats.happiness + statReward.happiness,
          },
          dailyRewardClaimed: true,
          streak: newStreak,
          xpMultiplier: newMultiplier,
          questHistory: [...state.questHistory.slice(-29), { date: today, focus: systemFocus, completed: true }],
          auraLevel: Math.max(state.auraLevel, newAuraFromQuests),
        }));
      },

      claimPenaltyQuestReward: () => {
        const { penaltyActive, penaltyRewardClaimed, penaltyChallenges, systemFocus, learnedQuestMemory } = get();
        if (!penaltyActive || !penaltyChallenges.every((c) => c.done) || penaltyRewardClaimed) return;
        set((state) => ({
          xp: state.xp + 20,
          stats: { ...state.stats, strength: state.stats.strength + 2, focus: state.stats.focus + 2 },
          penaltyRewardClaimed: true,
          penaltyActive: false,
          xpMultiplier: 1,
          dailyQuestStartedAt: Date.now(),
          dailyRewardClaimed: false,
          dailyChallenges: pickDailyChallenges(systemFocus, learnedQuestMemory, get().dailyQuestCount ?? 4),
          penaltyChallenges: penaltyRecoveryChallenges.map((c) => ({ ...c, done: false })),
        }));
      },

      claimSecretQuestReward: () => {
        const { missions, dailyChallenges, secretRewardClaimed, xp } = get();
        if (xp < 60 || missions.filter((m) => m.done).length < 3 || !dailyChallenges.every((c) => c.done) || secretRewardClaimed) return;
        set((state) => ({
          xp: state.xp + 100,
          stats: { strength: state.stats.strength + 5, intelligence: state.stats.intelligence + 5, focus: state.stats.focus + 5, happiness: state.stats.happiness + 5 },
          secretRewardClaimed: true,
        }));
      },

      updateProfile: (field, value) => set((state) => ({ profile: { ...state.profile, [field]: value } })),

      updateAvatar: (field, value) => set((state) => ({ avatar: { ...state.avatar, [field]: value } as Avatar })),

      setAppTheme: (theme) => set({ appTheme: theme }),
      setDailyQuestCount: (count) => set({ dailyQuestCount: Math.max(1, Math.min(6, count)) }),

      addNote: (title, body, color, dateKey, images) => set((state) => ({
        notes: [{ id: Date.now(), title, body, color, images: images ?? [], createdAt: Date.now(), updatedAt: Date.now(), pinned: false, dateKey: dateKey ?? getLocalDayKey() }, ...state.notes],
      })),
      updateNote: (id, title, body, color, dateKey, images) => set((state) => ({
        notes: state.notes.map((n) => n.id === id ? { ...n, title, body, color: color ?? n.color, dateKey: dateKey ?? n.dateKey, images: images ?? n.images ?? [], updatedAt: Date.now() } : n),
      })),
      deleteNote: (id) => set((state) => ({ notes: state.notes.filter((n) => n.id !== id) })),
      toggleNotePin: (id) => set((state) => ({ notes: state.notes.map((n) => n.id === id ? { ...n, pinned: !n.pinned } : n) })),

      addGoal: (title, _totalTriangles, color) => set((state) => {
        const now = Date.now();
        const range = getGoalMonthRange(now);
        return {
          goals: [...state.goals, {
            id: now,
            title,
            totalTriangles: MONTH_GOAL_STEPS,
            filledTriangles: 0,
            color,
            createdAt: now,
            completedAt: null,
            terminatedAt: null,
            tapHistory: [],
            monthlyTarget: MONTH_GOAL_STEPS,
            ...range,
          }],
        };
      }),
      tapGoal: (id) => set((state) => ({
        goals: state.goals.map((g) => {
          if (g.id !== id) return g;
          const now = Date.now();
          const goal = normalizeGoal(g);
          if (goal.terminatedAt || goal.completedAt) return goal;
          if (now > goal.monthEnd!) return { ...goal, terminatedAt: goal.monthEnd };
          const nextFilled = Math.min(goal.filledTriangles + 1, MONTH_GOAL_STEPS);
          const newHistory = [...(goal.tapHistory ?? []), now];
          return {
            ...goal,
            filledTriangles: nextFilled,
            totalTriangles: MONTH_GOAL_STEPS,
            monthlyTarget: MONTH_GOAL_STEPS,
            completedAt: nextFilled >= MONTH_GOAL_STEPS ? now : null,
            tapHistory: newHistory,
          };
        }),
        auraLevel: Math.min(5, state.auraLevel + (Math.random() < 0.15 ? 1 : 0)), // small chance to level up aura on goal tap
      })),

      terminateGoal: (id) => set((state) => ({
        goals: state.goals.map((g) => g.id !== id ? g : { ...g, terminatedAt: Date.now() }),
      })),
      deleteGoal: (id) => set((state) => ({ goals: state.goals.filter((g) => g.id !== id) })),

      setSystemFocus: (focus) => set({ systemFocus: focus }),

      generateDailyQuestFromFocus: (focus) => {
        const { learnedQuestMemory } = get();
        const trimmedFocus = focus.trim() || "general";
        const qCount = get().dailyQuestCount ?? 4;
        set({
          systemFocus: trimmedFocus,
          dailyChallenges: pickDailyChallenges(trimmedFocus, learnedQuestMemory, qCount),
          dailyQuestStartedAt: Date.now(),
          dailyRewardClaimed: false,
          penaltyActive: false,
          penaltyRewardClaimed: false,
          penaltyChallenges: penaltyRecoveryChallenges.map((c) => ({ ...c, done: false })),
          xpMultiplier: computeXpMultiplier(get().streak.currentStreak),
        });
      },

      setManualDailyChallenges: (focus, titles) => {
        const trimmedFocus = focus.trim() || "general";
        const maxCount = get().dailyQuestCount ?? 4;
        const cleanedTitles = uniqueTitles(titles).slice(0, maxCount);
        if (cleanedTitles.length < 1) return;
        const { learnedQuestMemory } = get();
        const nextMemory = mergeLearnedMemory(learnedQuestMemory, trimmedFocus, cleanedTitles);
        set({
          systemFocus: trimmedFocus,
          learnedQuestMemory: nextMemory,
          dailyChallenges: buildFilledDailyChallenges(trimmedFocus, nextMemory, cleanedTitles, maxCount),
          dailyQuestStartedAt: Date.now(),
          dailyRewardClaimed: false,
          penaltyActive: false,
          penaltyRewardClaimed: false,
          penaltyChallenges: penaltyRecoveryChallenges.map((c) => ({ ...c, done: false })),
          xpMultiplier: computeXpMultiplier(get().streak.currentStreak),
        });
      },

      fillDailyChallengesWithSuggestions: (focus, titles) => {
        const { learnedQuestMemory } = get();
        const trimmedFocus = focus.trim() || "general";
        const maxCount = get().dailyQuestCount ?? 4;
        const cleanedTitles = uniqueTitles(titles).slice(0, maxCount);
        set({
          systemFocus: trimmedFocus,
          dailyChallenges: buildFilledDailyChallenges(trimmedFocus, learnedQuestMemory, cleanedTitles, maxCount),
          dailyQuestStartedAt: Date.now(),
          dailyRewardClaimed: false,
          penaltyActive: false,
          penaltyRewardClaimed: false,
          penaltyChallenges: penaltyRecoveryChallenges.map((c) => ({ ...c, done: false })),
          xpMultiplier: computeXpMultiplier(get().streak.currentStreak),
        });
      },

      checkDailyQuestState: () => {
        const { dailyQuestStartedAt, dailyQuestDurationMs, dailyChallenges, penaltyActive, dailyRewardClaimed } = get();
        if (penaltyActive || dailyRewardClaimed) return;
        const expired = Date.now() >= dailyQuestStartedAt + dailyQuestDurationMs;
        if (expired && !dailyChallenges.every((c) => c.done)) {
          set({
            penaltyActive: true,
            xpMultiplier: Math.max(0.5, get().xpMultiplier * 0.85),
            penaltyRewardClaimed: false,
            penaltyChallenges: penaltyRecoveryChallenges.map((c) => ({ ...c, done: false })),
          });
        }
      },

      resetDailyQuestCycle: () => {
        const { systemFocus, learnedQuestMemory } = get();
        set({
          dailyChallenges: pickDailyChallenges(systemFocus, learnedQuestMemory, get().dailyQuestCount ?? 4),
          penaltyChallenges: penaltyRecoveryChallenges.map((c) => ({ ...c, done: false })),
          dailyQuestStartedAt: Date.now(),
          dailyRewardClaimed: false,
          penaltyRewardClaimed: false,
          penaltyActive: false,
          xpMultiplier: computeXpMultiplier(get().streak.currentStreak),
        });
      },

      completeOnboarding: () => set({ onboardingComplete: true, onboardingStep: "complete" }),
      setOnboardingStep: (step) => set({ onboardingStep: step }),
      markTutorialSeen: () => set({ hasSeenTutorial: true }),
      setPlayerClass: (cls) => set({ playerClass: cls }),
    }),
    {
      name: "arise-game-store-v10",
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState: any, version: number) => {
        // v9 -> v10: add notes array and mission dueAt fields
        const state = persistedState as any;
        if (!state.notes) state.notes = [];
        state.notes = state.notes.map((n: any) => ({
          ...n,
          dateKey: n.dateKey ?? getLocalDayKey(new Date(n.createdAt ?? Date.now())),
        }));
        if (!state.goals) state.goals = [];
        state.goals = state.goals.map(normalizeGoal);
        if (state.missions) {
          state.missions = state.missions.map((m: any) => ({
            ...m,
            dueAt: m.dueAt ?? null,
            notificationId: m.notificationId ?? null,
            note: m.note ?? "",
          }));
        }
        return state;
      },
      version: 10,
    }
  )
);
