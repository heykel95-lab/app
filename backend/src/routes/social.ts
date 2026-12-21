/**
 * Questwell Social Routes — Email + Password auth with reset
 *
 * POST /api/social/register           — email + password + display_name
 * POST /api/social/login              — email + password → JWT
 * POST /api/social/forgot-password    — send reset email
 * POST /api/social/reset-password     — token + new password
 * POST /api/social/change-password    — old + new password (auth)
 * GET  /api/social/me                 — own profile (auth)
 * POST /api/social/me/sync            — sync XP/class/aura (auth)
 * GET  /api/social/search?q=          — search by display_name or email (auth)
 * POST /api/social/friends/request    — send friend request (auth)
 * POST /api/social/friends/accept     — accept request (auth)
 * POST /api/social/friends/remove     — remove/decline friend (auth)
 * GET  /api/social/friends            — list friends + pending (auth)
 * POST /api/social/share              — share item with friend (auth)
 * GET  /api/social/inbox              — shared items received (auth)
 * POST /api/social/inbox/:id/seen     — mark seen (auth)
 * POST /api/social/delete-account     — password → delete the account and all its data (auth)
 */
import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { v4 as uuid } from "uuid";
import { getDb } from "../db";
import { portableBackup } from "../progress-backup";
import { sendPasswordReset, sendWelcome, isEmailConfigured } from "../services/mailer";

const db = { prepare: (sql: string) => getDb().prepare(sql), exec: (sql: string) => getDb().exec(sql) };

export const socialRouter = Router();

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be set in production");
}
const JWT_SECRET  = process.env.JWT_SECRET ?? "arise-dev-secret-CHANGE-IN-PROD";
const SALT_ROUNDS = 10;
const RESET_TTL   = 60 * 60; // 1 hour in seconds

// ── Auth middleware ───────────────────────────────────────────────────────────
function auth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? "";
  const token  = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) { res.status(401).json({ error: "No token — please sign in" }); return; }
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
    if (!db.prepare("SELECT id FROM users WHERE id=?").get(payload.userId)) {
      res.status(401).json({ error: "Please sign in again." }); return;
    }
    (req as any).userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ error: "Session expired — please sign in again" });
  }
}

function safeUser(u: any) {
  return { id: u.id, email: u.email, display_name: u.display_name, player_class: u.player_class, aura_level: u.aura_level, xp: u.xp };
}

// ── Register ──────────────────────────────────────────────────────────────────
const RegisterSchema = z.object({
  email:        z.string().email("Invalid email address"),
  display_name: z.string().min(1).max(32).trim(),
  password:     z.string().min(8, "Password must be at least 8 characters"),
});

socialRouter.post("/register", async (req, res) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    const msg = parsed.error.errors[0]?.message ?? "Invalid input";
    res.status(400).json({ error: msg }); return;
  }
  const { email, display_name, password } = parsed.data;

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email.toLowerCase());
  if (existing) { res.status(409).json({ error: "An account with this email already exists" }); return; }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
  const id = uuid();
  db.prepare("INSERT INTO users (id, email, display_name, password_hash) VALUES (?,?,?,?)")
    .run(id, email.toLowerCase(), display_name, password_hash);

  // Send welcome email (non-blocking)
  if (isEmailConfigured()) {
    sendWelcome(email, display_name).catch(err => console.error("[Mail] Welcome failed:", err.message));
  }

  const token = jwt.sign({ userId: id }, JWT_SECRET, { expiresIn: "90d" });
  const user  = db.prepare("SELECT * FROM users WHERE id=?").get(id) as any;
  res.status(201).json({ token, user: safeUser(user) });
});

// ── Login ─────────────────────────────────────────────────────────────────────
socialRouter.post("/login", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password) { res.status(400).json({ error: "Email and password required" }); return; }

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase()) as any;
  // Constant-time-ish response to avoid user enumeration
  if (!user) { await bcrypt.hash("dummy", 4); res.status(401).json({ error: "Invalid email or password" }); return; }

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) { res.status(401).json({ error: "Invalid email or password" }); return; }

  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "90d" });
  res.json({ token, user: safeUser(user) });
});

// ── Forgot password ───────────────────────────────────────────────────────────
socialRouter.post("/forgot-password", async (req, res) => {
  const { email } = req.body as { email: string };
  if (!email) { res.status(400).json({ error: "Email required" }); return; }

  // Always respond OK to avoid user enumeration
  res.json({ ok: true, message: "If an account exists for this email, a reset link has been sent." });

  const user = db.prepare("SELECT * FROM users WHERE email=?").get(email.toLowerCase()) as any;
  if (!user) return; // silently do nothing

  // Generate a secure random token (not stored directly — store its hash)
  const rawToken   = crypto.randomBytes(32).toString("hex");
  const tokenHash  = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt  = Math.floor(Date.now() / 1000) + RESET_TTL;

  // Invalidate old tokens for this user
  db.prepare("DELETE FROM password_resets WHERE user_id=?").run(user.id);
  db.prepare("INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES (?,?,?,?)")
    .run(uuid(), user.id, tokenHash, expiresAt);

  if (isEmailConfigured()) {
    sendPasswordReset(email, rawToken).catch(err => console.error("[Mail] Reset failed:", err.message));
  } else {
    // Dev mode: log token to console
    console.log(`\n[DEV] Password reset token for ${email}: ${rawToken}\n`);
  }
});

// ── Reset password (from link) ─────────────────────────────────────────────────
socialRouter.post("/reset-password", async (req, res) => {
  const { token, new_password } = req.body as { token: string; new_password: string };
  if (!token || !new_password) { res.status(400).json({ error: "Token and new password required" }); return; }
  if (new_password.length < 8) { res.status(400).json({ error: "Password must be at least 8 characters" }); return; }

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const now       = Math.floor(Date.now() / 1000);
  const reset     = db.prepare("SELECT * FROM password_resets WHERE token_hash=? AND used=0 AND expires_at>?").get(tokenHash, now) as any;

  if (!reset) { res.status(400).json({ error: "Reset link is invalid or has expired. Please request a new one." }); return; }

  const password_hash = await bcrypt.hash(new_password, SALT_ROUNDS);
  db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(password_hash, reset.user_id);
  db.prepare("UPDATE password_resets SET used=1 WHERE id=?").run(reset.id);

  res.json({ ok: true, message: "Password updated. You can now sign in." });
});

// ── Change password (logged in) ───────────────────────────────────────────────
socialRouter.post("/change-password", auth, async (req, res) => {
  const { old_password, new_password } = req.body as { old_password: string; new_password: string };
  if (!old_password || !new_password) { res.status(400).json({ error: "Both old and new password required" }); return; }
  if (new_password.length < 8) { res.status(400).json({ error: "New password must be at least 8 characters" }); return; }

  const user = db.prepare("SELECT * FROM users WHERE id=?").get((req as any).userId) as any;
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  const ok   = await bcrypt.compare(old_password, user.password_hash);
  if (!ok) { res.status(401).json({ error: "Current password is incorrect" }); return; }

  const password_hash = await bcrypt.hash(new_password, SALT_ROUNDS);
  db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(password_hash, user.id);
  res.json({ ok: true });
});

// ── Delete account (logged in) ────────────────────────────────────────────────
// Required by Google Play and the App Store: removes the user and everything linked to them.
socialRouter.post("/delete-account", auth, async (req, res) => {
  const { password } = req.body as { password?: string };
  if (!password) { res.status(400).json({ error: "Enter your password to confirm" }); return; }
  const userId = (req as any).userId;
  const user = db.prepare("SELECT * FROM users WHERE id=?").get(userId) as any;
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) { res.status(401).json({ error: "Password is incorrect" }); return; }

  db.prepare("DELETE FROM shared_items WHERE from_id=? OR to_id=?").run(userId, userId);
  db.prepare("DELETE FROM friendships WHERE from_id=? OR to_id=?").run(userId, userId);
  db.prepare("DELETE FROM password_resets WHERE user_id=?").run(userId);
  db.prepare("DELETE FROM progress_backups WHERE user_id=?").run(userId);
  db.prepare("DELETE FROM users WHERE id=?").run(userId);
  res.json({ ok: true });
});

// ── Me ────────────────────────────────────────────────────────────────────────
socialRouter.get("/me", auth, (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id=?").get((req as any).userId) as any;
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({ user: safeUser(user) });
});

// ── Sync profile stats ────────────────────────────────────────────────────────
socialRouter.post("/me/sync", auth, (req, res) => {
  const { player_class, aura_level, xp } = req.body as any;
  const userId = (req as any).userId;
  db.prepare("UPDATE users SET player_class=?, aura_level=?, xp=? WHERE id=?")
    .run(player_class ?? "Unawakened", aura_level ?? 0, xp ?? 0, userId);
  res.json({ ok: true });
});

// ── Search users ──────────────────────────────────────────────────────────────
socialRouter.get("/search", auth, (req, res) => {
  const q    = (req.query.q as string ?? "").trim().toLowerCase();
  const myId = (req as any).userId;
  if (q.length < 2) { res.json({ users: [] }); return; }
  const users = db.prepare(`
    SELECT id, email, display_name, player_class, aura_level, xp FROM users
    WHERE (LOWER(display_name) LIKE ? OR LOWER(email) LIKE ?) AND id != ? LIMIT 10
  `).all(`%${q}%`, `%${q}%`, myId);
  // Never expose full email in search results — mask it
  const masked = (users as any[]).map(u => ({
    ...u,
    email: u.email.replace(/(.{2}).*(@.*)/, "$1***$2"),
  }));
  res.json({ users: masked });
});

// ── Friend request ────────────────────────────────────────────────────────────
socialRouter.post("/friends/request", auth, (req, res) => {
  const fromId     = (req as any).userId;
  const { to_user_id } = req.body as { to_user_id: string };
  const toUser = db.prepare("SELECT id FROM users WHERE id=?").get(to_user_id) as any;
  if (!toUser) { res.status(404).json({ error: "User not found" }); return; }
  if (toUser.id === fromId) { res.status(400).json({ error: "Can't add yourself" }); return; }

  const existing = db.prepare("SELECT * FROM friendships WHERE (from_id=? AND to_id=?) OR (from_id=? AND to_id=?)").get(fromId, toUser.id, toUser.id, fromId) as any;
  if (existing) { res.status(409).json({ error: existing.status === "accepted" ? "Already friends" : "Request already sent" }); return; }

  const id = uuid();
  db.prepare("INSERT INTO friendships (id, from_id, to_id, status) VALUES (?,?,?,'pending')").run(id, fromId, toUser.id);
  res.status(201).json({ ok: true, friendship_id: id });
});

// ── Accept friend request ─────────────────────────────────────────────────────
socialRouter.post("/friends/accept", auth, (req, res) => {
  const myId           = (req as any).userId;
  const { friendship_id } = req.body as { friendship_id: string };
  const f = db.prepare("SELECT * FROM friendships WHERE id=? AND to_id=? AND status='pending'").get(friendship_id, myId) as any;
  if (!f) { res.status(404).json({ error: "Request not found" }); return; }
  db.prepare("UPDATE friendships SET status='accepted' WHERE id=?").run(friendship_id);
  res.json({ ok: true });
});

// ── Remove / decline friend ───────────────────────────────────────────────────
socialRouter.post("/friends/remove", auth, (req, res) => {
  const myId           = (req as any).userId;
  const { friendship_id } = req.body as { friendship_id: string };
  db.prepare("DELETE FROM friendships WHERE id=? AND (from_id=? OR to_id=?)").run(friendship_id, myId, myId);
  res.json({ ok: true });
});

// ── List friends ──────────────────────────────────────────────────────────────
socialRouter.get("/friends", auth, (req, res) => {
  const myId = (req as any).userId;
  const accepted = db.prepare(`
    SELECT f.id as friendship_id, f.status, f.created_at,
      CASE WHEN f.from_id=? THEN u2.id ELSE u1.id END as user_id,
      CASE WHEN f.from_id=? THEN u2.display_name ELSE u1.display_name END as display_name,
      CASE WHEN f.from_id=? THEN u2.player_class ELSE u1.player_class END as player_class,
      CASE WHEN f.from_id=? THEN u2.aura_level ELSE u1.aura_level END as aura_level,
      CASE WHEN f.from_id=? THEN u2.xp ELSE u1.xp END as xp
    FROM friendships f
    JOIN users u1 ON f.from_id=u1.id JOIN users u2 ON f.to_id=u2.id
    WHERE (f.from_id=? OR f.to_id=?) AND f.status='accepted'
  `).all(myId, myId, myId, myId, myId, myId, myId);

  const pending_in = db.prepare(`
    SELECT f.id as friendship_id, u.id as user_id, u.display_name, u.player_class, u.aura_level
    FROM friendships f JOIN users u ON f.from_id=u.id WHERE f.to_id=? AND f.status='pending'
  `).all(myId);

  const pending_out = db.prepare(`
    SELECT f.id as friendship_id, u.id as user_id, u.display_name
    FROM friendships f JOIN users u ON f.to_id=u.id WHERE f.from_id=? AND f.status='pending'
  `).all(myId);

  res.json({ friends: accepted, pending_in, pending_out });
});

// ── Share item ────────────────────────────────────────────────────────────────
const ShareSchema = z.object({
  to_user_id: z.string().uuid(),
  type:       z.enum(["task", "note", "challenge", "goal"]),
  title:      z.string().min(1).max(200),
  body:       z.string().optional(),
  message:    z.string().max(300).optional(),
});

socialRouter.post("/share", auth, (req, res) => {
  const myId   = (req as any).userId;
  const parsed = ShareSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.errors[0]?.message ?? "Invalid" }); return; }
  const { to_user_id, type, title, body, message } = parsed.data;

  const friendship = db.prepare(`
    SELECT id FROM friendships WHERE ((from_id=? AND to_id=?) OR (from_id=? AND to_id=?)) AND status='accepted'
  `).get(myId, to_user_id, to_user_id, myId);
  if (!friendship) { res.status(403).json({ error: "You must be friends to share" }); return; }

  const id = uuid();
  db.prepare("INSERT INTO shared_items (id, from_id, to_id, type, title, body, message) VALUES (?,?,?,?,?,?,?)")
    .run(id, myId, to_user_id, type, title, body ?? null, message ?? null);
  res.status(201).json({ ok: true, id });
});

// ── Inbox ─────────────────────────────────────────────────────────────────────
socialRouter.get("/inbox", auth, (req, res) => {
  const myId = (req as any).userId;
  const items = db.prepare(`
    SELECT s.*, u.display_name as from_display_name, u.player_class as from_class
    FROM shared_items s JOIN users u ON s.from_id=u.id
    WHERE s.to_id=? ORDER BY s.created_at DESC LIMIT 50
  `).all(myId);
  res.json({ items });
});

// ── Mark seen ─────────────────────────────────────────────────────────────────
socialRouter.post("/inbox/:id/seen", auth, (req, res) => {
  db.prepare("UPDATE shared_items SET seen=1 WHERE id=? AND to_id=?").run(req.params.id, (req as any).userId);
  res.json({ ok: true });
});

// Manual backups: no automatic merging or overwriting another device's progress.
socialRouter.get("/me/backup", auth, (req, res) => {
  const row = db.prepare("SELECT payload FROM progress_backups WHERE user_id=?").get((req as any).userId) as { payload: string } | undefined;
  res.json({ ok: true, backup: row ? JSON.parse(row.payload) : null });
});

socialRouter.post("/me/backup", auth, (req, res) => {
  try {
    const backup = portableBackup(req.body.backup);
    const userId = (req as any).userId;
    const previous = db.prepare("SELECT saved_at FROM progress_backups WHERE user_id=?").get(userId) as { saved_at: number } | undefined;
    if (req.body.expectedSavedAt !== (previous?.saved_at ?? null)) {
      res.status(409).json({ error: "Your backup changed on another device. Refresh before replacing it." }); return;
    }
    backup.savedAt = Math.max(Date.now(), (previous?.saved_at ?? 0) + 1);
    db.prepare("INSERT INTO progress_backups (user_id, payload, saved_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET payload=excluded.payload, saved_at=excluded.saved_at")
      .run(userId, JSON.stringify(backup), backup.savedAt);
    res.json({ ok: true, backup });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : "Could not save this backup." });
  }
});
