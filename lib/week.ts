import { getLocalDayKey, type Mission } from "../stores/game-store";

export type WeekDay = { key: string; date: Date; label: string; won: boolean; tasks: number };

export type WeekSummary = {
  start: Date;
  end: Date;
  days: WeekDay[];
  daysWon: number;
  tasksDone: number;
  goalSteps: number;
  bestDay: WeekDay | null;
};

type Source = {
  questHistory: { date: string; completed: boolean }[];
  missions: Mission[];
  goals: { tapHistory?: number[] }[];
};

/** Monday 00:00 of the week that contains `date`, moved by `offset` weeks. */
export function weekStart(date = new Date(), offset = 0) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const sinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - sinceMonday + offset * 7);
  return d;
}

/** Days won, tasks finished and goal steps for one Monday-to-Sunday week. */
export function summarizeWeek(source: Source, offset = 0, now = new Date()): WeekSummary {
  const start = weekStart(now, offset);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const won = new Set(source.questHistory.filter(h => h.completed).map(h => h.date));

  const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = getLocalDayKey(date);
    const tasks = source.missions.filter(m => m.done && m.completedAt && getLocalDayKey(new Date(m.completedAt)) === key).length;
    return { key, date, label: date.toLocaleDateString("en-GB", { weekday: "narrow" }), won: won.has(key), tasks };
  });

  const inWeek = (t: number) => t >= start.getTime() && t < end.getTime();
  const goalSteps = source.goals.reduce((sum, g) => sum + (g.tapHistory ?? []).filter(inWeek).length, 0);
  const tasksDone = days.reduce((sum, d) => sum + d.tasks, 0);
  const bestDay = days.reduce<WeekDay | null>((best, d) => {
    const score = (d.won ? 3 : 0) + d.tasks;
    const bestScore = best ? (best.won ? 3 : 0) + best.tasks : 0;
    return score > bestScore ? d : best;
  }, null);

  return { start, end, days, daysWon: days.filter(d => d.won).length, tasksDone, goalSteps, bestDay };
}

/** One honest sentence about the week, never guilt. */
export function weekHeadline(week: WeekSummary, previous: WeekSummary) {
  if (week.daysWon === 0 && week.tasksDone === 0) return "A quiet week so far. One small win is enough to start.";
  if (week.daysWon >= 5) return "A strong week. You showed up almost every day.";
  if (week.daysWon > previous.daysWon) return "Better than last week. Keep the rhythm going.";
  if (week.tasksDone > previous.tasksDone) return "More done than last week. Nice steady work.";
  return "Every finished day counts. Pick one thing for tomorrow.";
}
