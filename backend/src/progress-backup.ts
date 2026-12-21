/** Shared, dependency-free validation for server backups and device recovery. */
type Parser<T = unknown> = (value: unknown) => T;
const fail = (): never => { throw new Error("This backup is incomplete or incompatible. Your progress has not been changed."); };
const object = (value: unknown): Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : fail();
const text = (max = 200): Parser<string> => value => typeof value === "string" && value.length <= max ? value : fail();
const num = (min = 0, max = Number.MAX_SAFE_INTEGER): Parser<number> => value => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : fail();
const bool: Parser<boolean> = value => typeof value === "boolean" ? value : fail();
const choice = <T extends string>(...values: T[]): Parser<T> => value => typeof value === "string" && values.includes(value as T) ? value as T : fail();
const optional = <T>(parser: Parser<T>): Parser<T | undefined> => value => value === undefined ? undefined : parser(value);
const nullable = <T>(parser: Parser<T>): Parser<T | null> => value => value === null ? null : parser(value);
const list = <T>(parser: Parser<T>, max = 10000): Parser<T[]> => value => Array.isArray(value) && value.length <= max ? value.map(parser) : fail();
const shape = <S extends Record<string, Parser>>(schema: S): Parser<{ [K in keyof S]: ReturnType<S[K]> }> => value => {
  const input = object(value);
  return Object.fromEntries(Object.entries(schema).map(([key, parse]) => [key, parse(input[key])])) as { [K in keyof S]: ReturnType<S[K]> };
};
const stats = shape({ strength: num(), intelligence: num(), focus: num(), happiness: num() });
const challenge = shape({ id: num(), title: text(2000), done: bool });
const fields = {
  missions: list(shape({ id: num(), title: text(2000), done: bool, section: choice("today", "tomorrow", "planned"), createdAt: num(), completedAt: nullable(num()), color: optional(text()), dueAt: optional(nullable(num())), notificationId: optional(nullable(text())), note: optional(text(50000)) })),
  notes: list(shape({ id: num(), title: text(2000), body: text(100000), color: text(), createdAt: num(), updatedAt: num(), pinned: bool, dateKey: optional(text()), images: optional(list(text(5000), 100)) })),
  goals: list(shape({ id: num(), title: text(2000), totalTriangles: num(1), filledTriangles: num(), color: text(), createdAt: num(), completedAt: nullable(num()), terminatedAt: optional(nullable(num())), tapHistory: optional(list(num())), monthStart: optional(num()), monthEnd: optional(num()), monthlyTarget: optional(num(1)) })),
  dailyChallenges: list(challenge, 6), penaltyChallenges: list(challenge, 10),
  xp: num(), stats,
  profile: shape({ name: text(), height: text(), weight: text(), age: text() }),
  avatar: shape({ skinTone: choice("light", "tan", "brown", "dark"), faceType: choice("round_1", "sharp_1", "soft_1"), hairStyle: choice("short_1", "short_2", "spiky_1", "long_waves", "ponytail", "bob"), hairColor: choice("black", "brown", "blonde", "silver"), beardStyle: choice("none", "short_1", "full_1"), outfitStyle: choice("starter", "hunter", "shadow", "elegant", "sporty", "mystic"), eyeColor: choice("brown", "blue", "green", "gray", "hazel", "amber"), gender: choice("male", "female") }),
  playerClass: text(), systemFocus: text(2000), dailyQuestStartedAt: num(), dailyQuestDurationMs: num(1),
  dailyRewardClaimed: bool, penaltyRewardClaimed: bool, secretRewardClaimed: bool, penaltyActive: bool, xpMultiplier: num(0, 10),
  learnedQuestMemory: ((value: unknown) => {
    const entries = Object.entries(object(value));
    if (entries.length > 1000) return fail();
    return Object.fromEntries(entries.map(([key, titles]) => {
      if (["__proto__", "constructor", "prototype"].includes(key)) return fail();
      return [text(2000)(key), list(text(2000), 100)(titles)];
    }));
  }) as Parser<Record<string, string[]>>,
  lastMissionRollDate: text(), appTheme: choice("dark", "light"), dailyQuestCount: num(1, 6),
  lastStatReward: nullable(stats), auraLevel: num(0, 5), missionsDoneTotal: num(),
  streak: shape({ currentStreak: num(), longestStreak: num(), lastCompletedDate: text(), totalQuestsCompleted: num(), totalDaysPlayed: num() }),
  onboardingComplete: bool, onboardingStep: choice("welcome", "profile", "focus", "firstQuest", "complete"), hasSeenTutorial: bool,
  questHistory: list(shape({ date: text(), focus: text(2000), completed: bool }), 1000),
};

export type ProgressData = { [K in keyof typeof fields]: ReturnType<typeof fields[K]> };
export type ProgressBackup = { version: 1; savedAt: number; data: ProgressData };
export const parseProgress = shape(fields);

export function parseBackup(value: unknown): ProgressBackup {
  const input = object(value);
  if (input.version !== 1) return fail();
  if (JSON.stringify(value).length > 500000) throw new Error("This backup is too large. The limit is 500,000 characters.");
  const data = parseProgress(input.data);
  if (!Number.isInteger(data.dailyQuestCount)) return fail();
  for (const items of [data.missions, data.goals, data.notes, data.dailyChallenges, data.penaltyChallenges]) {
    if (new Set(items.map(item => item.id)).size !== items.length) return fail();
  }
  if (data.goals.some(goal => goal.filledTriangles > goal.totalTriangles)) return fail();
  return { version: 1, savedAt: num(1)(input.savedAt), data };
}

export function portableBackup(value: unknown): ProgressBackup {
  const backup = parseBackup(value);
  backup.data.notes = backup.data.notes.map(note => ({ ...note, images: [] }));
  backup.data.missions = backup.data.missions.map(mission => ({ ...mission, notificationId: null }));
  return backup;
}
