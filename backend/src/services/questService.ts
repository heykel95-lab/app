import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Focus-specific fallback pools — used when AI is unavailable
const FALLBACK_POOLS: Record<string, string[]> = {
  fitness: [
    "Walk 8000 steps",
    "Do 30 push-ups",
    "Stretch for 10 minutes",
    "Drink 2L of water",
    "Do a short core workout",
    "Take a 20-minute brisk walk",
    "Do 3 sets of squats",
    "Prepare one healthy meal",
    "Do 20 pull-ups or negatives",
    "Run for 15 minutes at moderate pace",
    "Do a 7-minute workout circuit",
    "Take the stairs instead of the elevator",
  ],
  discipline: [
    "Deep work for 45 minutes",
    "No social media for 2 hours",
    "Write tomorrow's top 3 priorities",
    "Read 10 pages",
    "Finish one avoided task",
    "Clean your workspace before sleep",
    "Start your first task within 5 minutes of waking",
    "Work in silence for one full session",
    "Plan your week in 10 minutes",
    "Do one 25-min Pomodoro session",
    "Write a daily reflection",
    "Identify and eliminate one time-wasting habit today",
  ],
  recovery: [
    "No caffeine after 4 PM",
    "Take a 15-minute recovery walk",
    "No phone 30 minutes before sleep",
    "Sleep before your target bedtime",
    "Lay out tomorrow's things tonight",
    "Drink 500ml of water right after waking",
    "Do 10 minutes of light stretching",
    "Keep lights low after 9 PM",
    "Meditate for 5 minutes",
    "Take a proper 30-minute lunch break",
    "Do a breathing exercise (4-7-8 method)",
    "Write 3 things you're grateful for",
  ],
  confidence: [
    "Initiate one conversation today",
    "Maintain eye contact consciously in one interaction",
    "Write 3 wins from today",
    "Practice strong posture for 10 minutes",
    "Speak slowly and clearly in one key interaction",
    "Ask one direct question without hesitation",
    "Share your opinion once without overthinking",
    "Walk with intention for 10 minutes",
    "Give someone a genuine, specific compliment",
    "Record yourself speaking for 1 minute and review it",
    "Say no to one thing that drains you",
    "Make one decision quickly without second-guessing",
  ],
  study: [
    "Study for 45 focused minutes",
    "Summarize one topic in your own words",
    "Solve 5 practice problems",
    "Review your notes from yesterday",
    "Explain one concept out loud as if teaching",
    "Complete one focused revision block",
    "Write a summary from memory without looking",
    "Test yourself without any aids",
    "Create a mind map for one topic",
    "Read one chapter actively with annotations",
    "Write 3 key takeaways from today's study session",
    "Teach a concept to someone (or explain to yourself)",
  ],
  general: [
    "Walk 6000 steps",
    "Read 10 pages",
    "Focus for 25 minutes",
    "Check in with one friend",
    "Write 3 wins from today",
    "Complete one avoided task",
    "Drink more water today",
    "Organize one small area of your space",
    "Do 5 minutes of stretching",
    "Plan tomorrow before you sleep",
  ],
};

function normalizeFocusKey(focus: string): string {
  const f = focus.toLowerCase();
  if (f.includes("fitness") || f.includes("gym") || f.includes("body") || f.includes("strength")) return "fitness";
  if (f.includes("discipline") || f.includes("focus") || f.includes("productivity")) return "discipline";
  if (f.includes("recovery") || f.includes("sleep") || f.includes("health") || f.includes("rest")) return "recovery";
  if (f.includes("confidence") || f.includes("social") || f.includes("confidence")) return "confidence";
  if (f.includes("study") || f.includes("learn") || f.includes("school") || f.includes("reading")) return "study";
  return "general";
}

function getFallback(focus: string, count: number, exclude: string[]): string[] {
  const key = normalizeFocusKey(focus);
  const pool = FALLBACK_POOLS[key] ?? FALLBACK_POOLS.general;
  const excludeLower = new Set(exclude.map((e) => e.toLowerCase()));
  const filtered = pool.filter((t) => !excludeLower.has(t.toLowerCase()));
  // Shuffle for variety
  const shuffled = [...filtered].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function cleanTitle(title: unknown): string | null {
  if (typeof title !== "string") return null;
  const t = title.trim();
  if (t.length < 5) return null;
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length < 2) return null;
  const letters = (t.match(/[a-zA-Z]/g) ?? []).length;
  if (letters < 4) return null;
  return t;
}

export interface GenerateQuestsInput {
  focus: string;
  styles?: string[];
  note?: string;
  userProvidedTitles?: string[];
  count: number;
  userName?: string;
}

export interface GenerateQuestsResult {
  quests: string[];
  source: "ai" | "fallback";
  message?: string;
}

export async function generateQuests(input: GenerateQuestsInput): Promise<GenerateQuestsResult> {
  const { focus, styles = [], note, userProvidedTitles = [], count, userName } = input;
  const safeCount = Math.max(1, Math.min(4, count));

  if (!process.env.OPENAI_API_KEY) {
    const fallback = getFallback(focus, safeCount, userProvidedTitles);
    return { quests: fallback, source: "fallback", message: "AI unavailable — using smart local suggestions." };
  }

  const composedFocus = [focus, ...styles].join(", ");
  const userContext = userName ? `Hunter name: ${userName}. ` : "";
  const noteContext = note?.trim() ? `Additional context from the user: "${note.trim()}". ` : "";
  const excludeContext = userProvidedTitles.length > 0
    ? `Do not include any of these already-provided quests: ${userProvidedTitles.map((t) => `"${t}"`).join(", ")}. `
    : "";

  const systemPrompt = `You are the System from a Solo Leveling-inspired productivity app called ARISE. You generate short, practical, actionable daily self-improvement quests for real people.

Rules:
- Each quest must be 3–10 words, clear, specific, and achievable in one day
- Quests must match the focus and style filters provided
- Quests must be safe, realistic self-improvement tasks — no jokes, no dangerous activities
- Return ONLY a JSON object: {"quests": ["Quest 1", "Quest 2", ...]}
- No markdown, no explanation, no extra text`;

  const userPrompt = `${userContext}${noteContext}${excludeContext}Generate exactly ${safeCount} daily quests for focus: "${composedFocus}".`;

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.65,
      max_tokens: 300,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const raw = response.choices[0]?.message?.content;
    if (!raw) throw new Error("No content from OpenAI");

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.quests)) throw new Error("Invalid response shape");

    const cleaned = parsed.quests
      .map(cleanTitle)
      .filter((t: string | null): t is string => t !== null)
      .slice(0, safeCount);

    if (cleaned.length === 0) throw new Error("No valid quests extracted");

    // If AI returned fewer than needed, fill with fallback
    const needed = safeCount - cleaned.length;
    const extra = needed > 0 ? getFallback(focus, needed, [...userProvidedTitles, ...cleaned]) : [];

    return {
      quests: [...cleaned, ...extra],
      source: "ai",
    };
  } catch (err) {
    console.error("[Quest AI Error]", err instanceof Error ? err.message : err);
    const fallback = getFallback(focus, safeCount, userProvidedTitles);
    return {
      quests: fallback,
      source: "fallback",
      message: "AI encountered an issue — using smart local suggestions.",
    };
  }
}

export async function generatePenaltyQuests(focus: string): Promise<string[]> {
  const penaltyPool: string[] = [
    "Complete one recovery walk",
    "Focus for 30 minutes without distraction",
    "Write down 3 lessons from today",
    "Drink 500ml of water and rest for 10 minutes",
    "Do 10 minutes of light stretching or breathing",
    "Write one thing you'll do differently tomorrow",
  ];
  return penaltyPool.sort(() => Math.random() - 0.5).slice(0, 3);
}
