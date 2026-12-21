import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { questRouter } from "./routes/quests";
import { healthRouter } from "./routes/health";
import { socialRouter } from "./routes/social";
import { initDb } from "./db";

const app = express();
const PORT = parseInt(process.env.PORT ?? "3000", 10);

// ── Security ──────────────────────────────────────────────────────────────────
app.use(helmet());

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl)
      if (!origin || allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "X-App-Token", "Authorization"],
  })
);

// ── Rate limiting ─────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX ?? "60", 10),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again in a few minutes." },
});
app.use(limiter);

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use("/api/social/me/backup", express.json({ limit: "2mb" }));
app.use(express.json({ limit: "10kb" }));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/health", healthRouter);
app.use("/api/quests", questRouter);
app.use("/api/social", socialRouter);

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// ── Error handler ─────────────────────────────────────────────────────────────
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if ((err as Error & { status?: number }).status === 413) {
      res.status(413).json({ error: "This backup is too large. Your saved backup has not changed." }); return;
    }
    console.error("[Questwell Backend Error]", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
);

// ── Start ─────────────────────────────────────────────────────────────────────
async function start() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`\n🗡  Questwell Backend running on http://localhost:${PORT}`);
    console.log(`   OpenAI key: ${process.env.OPENAI_API_KEY ? "✓ set" : "✗ missing"}`);
    console.log(`   Environment: ${process.env.NODE_ENV ?? "development"}\n`);
  });
}

start().catch(err => { console.error("Failed to start:", err); process.exit(1); });

export default app;
