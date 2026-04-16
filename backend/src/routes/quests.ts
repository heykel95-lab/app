import { Router, Request, Response } from "express";
import { z } from "zod";
import { generateQuests, generatePenaltyQuests } from "../services/questService";

export const questRouter = Router();

// ── Input schemas ────────────────────────────────────────────────────────────
const GenerateSchema = z.object({
  focus: z.string().min(1).max(100).trim(),
  styles: z.array(z.string().max(50)).max(6).optional().default([]),
  note: z.string().max(300).optional().default(""),
  userProvidedTitles: z.array(z.string().max(100)).max(4).optional().default([]),
  count: z.number().int().min(1).max(4).optional().default(4),
  userName: z.string().max(60).optional(),
});

// ── POST /api/quests/generate ────────────────────────────────────────────────
// Generates AI daily quest suggestions
questRouter.post("/generate", async (req: Request, res: Response) => {
  const parsed = GenerateSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid request",
      details: parsed.error.flatten().fieldErrors,
    });
  }

  try {
    const result = await generateQuests(parsed.data);
    return res.json(result);
  } catch (err) {
    console.error("[/quests/generate]", err);
    return res.status(500).json({ error: "Quest generation failed" });
  }
});

// ── GET /api/quests/penalty ──────────────────────────────────────────────────
// Returns a set of penalty recovery quests
questRouter.get("/penalty", async (req: Request, res: Response) => {
  const focus = typeof req.query.focus === "string" ? req.query.focus : "discipline";
  try {
    const quests = await generatePenaltyQuests(focus);
    return res.json({ quests });
  } catch (err) {
    console.error("[/quests/penalty]", err);
    return res.status(500).json({ error: "Penalty quest generation failed" });
  }
});

// ── GET /api/quests/pool ─────────────────────────────────────────────────────
// Returns a larger pool of offline suggestions for a given focus
const OFFLINE_POOLS: Record<string, string[]> = {
  fitness: [
    "Walk 8000 steps", "Do 30 push-ups", "Stretch for 10 minutes", "Drink 2L of water",
    "Do a short core workout", "Take a 20-minute brisk walk", "Do 3 sets of squats",
    "Prepare one healthy meal", "Do 20 pull-ups", "Run for 15 minutes",
  ],
  discipline: [
    "Deep work for 45 minutes", "No social media for 2 hours", "Write tomorrow's top 3 priorities",
    "Read 10 pages", "Finish one avoided task", "Clean your workspace before sleep",
    "Start your first task within 5 minutes of waking", "Work in silence for one session",
  ],
  recovery: [
    "No caffeine after 4 PM", "Take a 15-minute recovery walk", "No phone 30 minutes before sleep",
    "Sleep before your target bedtime", "Drink water right after waking", "Do 10 minutes of light stretching",
    "Meditate for 5 minutes", "Take a proper lunch break",
  ],
  confidence: [
    "Initiate one conversation today", "Maintain eye contact in one interaction", "Write 3 wins from today",
    "Practice strong posture for 10 minutes", "Ask one direct question", "Share your opinion once without overthinking",
    "Walk with intention for 10 minutes", "Give someone a genuine compliment",
  ],
  study: [
    "Study for 45 focused minutes", "Summarize one topic", "Solve 5 practice problems",
    "Review your notes", "Explain one concept out loud", "Complete one focused revision block",
    "Write a summary from memory", "Test yourself without any aids",
  ],
};

questRouter.get("/pool", (req: Request, res: Response) => {
  const focus = typeof req.query.focus === "string" ? req.query.focus.toLowerCase() : "discipline";
  const key = Object.keys(OFFLINE_POOLS).find((k) => focus.includes(k)) ?? "discipline";
  const pool = OFFLINE_POOLS[key] ?? [];
  return res.json({ focus: key, pool });
});
