/**
 * Questwell AI Client
 *
 * All AI calls go through the Questwell backend server, which holds the OpenAI key securely.
 * The app never directly contacts OpenAI — your API key stays on the server only.
 *
 * Set EXPO_PUBLIC_ARISE_API_URL in your .env:
 *   Local dev:    http://localhost:3000
 *   LAN testing:  http://192.168.1.x:3000  (find your IP with ipconfig/ifconfig)
 *   Production:   https://api.yourdomain.com
 */

declare const process: { env: Record<string, string | undefined> };

const API_BASE =
  (process.env.EXPO_PUBLIC_ARISE_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

type GenerateQuestParams = {
  focus: string;
  styles?: string[];
  note?: string;
  userProvidedTitles?: string[];
  count: number;
  userName?: string;
};

const FALLBACK_POOLS: Record<string, string[]> = {
  fitness: ["Walk 8000 steps","Do 30 push-ups","Stretch for 10 minutes","Drink 2L of water","Do a short core workout","Take a 20-minute brisk walk","Do 3 sets of squats","Prepare one healthy meal"],
  discipline: ["Deep work for 45 minutes","No social media for 2 hours","Write tomorrow's top 3 priorities","Read 10 pages","Finish one avoided task","Clean your workspace before sleep","Work in silence for one session","Do one 25-min Pomodoro"],
  recovery: ["No caffeine after 4 PM","Take a 15-minute recovery walk","No phone 30 minutes before sleep","Sleep before your target bedtime","Drink water right after waking","Do 10 minutes of light stretching","Meditate for 5 minutes","Take a proper lunch break"],
  confidence: ["Initiate one conversation today","Maintain eye contact consciously","Write 3 wins from today","Practice strong posture for 10 minutes","Ask one direct question","Say your opinion once without overthinking","Give someone a genuine compliment","Walk with intention for 10 minutes"],
  study: ["Study for 45 focused minutes","Summarize one topic","Solve 5 practice problems","Review your notes","Explain one concept out loud","Complete one focused revision block","Write a summary from memory","Test yourself without any aids"],
  general: ["Walk 6000 steps","Read 10 pages","Focus for 25 minutes","Write 3 wins from today","Finish one avoided task","Drink more water today","Organize one small area","Plan tomorrow tonight"],
};

function normalizeFocus(focus: string): string {
  const f = focus.toLowerCase();
  if (f.includes("fitness")||f.includes("gym")||f.includes("body")) return "fitness";
  if (f.includes("discipline")||f.includes("focus")||f.includes("productivity")) return "discipline";
  if (f.includes("recovery")||f.includes("sleep")||f.includes("health")) return "recovery";
  if (f.includes("confidence")||f.includes("social")) return "confidence";
  if (f.includes("study")||f.includes("learn")) return "study";
  return "general";
}

function uniqueTitles(titles: string[]): string[] {
  const seen = new Set<string>();
  return titles.filter((t) => {
    const k = t.trim().toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k); return true;
  });
}

function localFallback(focus: string, count: number, exclude: string[]): string[] {
  const key = normalizeFocus(focus);
  const pool = [...(FALLBACK_POOLS[key] ?? FALLBACK_POOLS.general)];
  const excludeSet = new Set(exclude.map((e) => e.toLowerCase()));
  return pool.filter((t) => !excludeSet.has(t.toLowerCase())).sort(() => Math.random() - 0.5).slice(0, count);
}

export async function generateAiDailyQuestSuggestions(params: GenerateQuestParams): Promise<{ quests: string[]; source: "ai" | "fallback" | "mixed" }> {
  const { focus, styles = [], note, userProvidedTitles = [], count } = params;
  const safeCount = Math.max(1, Math.min(6, count));

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(`${API_BASE}/api/quests/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({ focus, styles, note, userProvidedTitles, count: safeCount }),
    });
    clearTimeout(timeout);
    if (!response.ok) throw new Error(`Backend ${response.status}`);
    const data = await response.json();
    const cleaned = uniqueTitles((data.quests ?? []).filter((q: unknown) => typeof q === "string" && (q as string).trim().length > 4));
    if (cleaned.length === 0) throw new Error("Empty");
    if (cleaned.length < safeCount) {
      return { quests: uniqueTitles([...cleaned, ...localFallback(focus, safeCount - cleaned.length, [...userProvidedTitles, ...cleaned])]).slice(0, safeCount), source: data.source === "ai" ? "mixed" : "fallback" };
    }
    return { quests: cleaned.slice(0, safeCount), source: data.source === "ai" ? "ai" : "fallback" };
  } catch (err) {
    console.warn("[Questwell AI] Fallback:", err instanceof Error ? err.message : err);
    return { quests: localFallback(focus, safeCount, userProvidedTitles), source: "fallback" };
  }
}

export async function fetchPenaltyQuests(focus: string): Promise<string[]> {
  const defaultPenalty = ["Complete one recovery walk","Focus for 30 minutes without distraction","Write down 3 lessons from today"];
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(`${API_BASE}/api/quests/penalty?focus=${encodeURIComponent(focus)}`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const data = await response.json();
    if (Array.isArray(data.quests) && data.quests.length > 0) return data.quests;
    return defaultPenalty;
  } catch { return defaultPenalty; }
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(`${API_BASE}/health`, { signal: controller.signal });
    clearTimeout(timeout);
    return response.ok;
  } catch { return false; }
}
