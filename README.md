# ARISE — Solo Productivity System · Loop 10

A Solo Leveling-inspired productivity RPG built with **Expo + React Native** and a **Node.js/Express backend**.

---

## Project Structure

```
arise_v9/
├── app/                        # Expo Router screens
│   ├── (tabs)/
│   │   ├── index.tsx           # Home — Hunter HUD
│   │   ├── quests.tsx          # Quests — AI Quest Forge
│   │   ├── missions.tsx        # Missions — Planning board
│   │   └── profile.tsx         # Profile — Avatar, class, stats
│   ├── onboarding.tsx          # First-launch onboarding wizard
│   └── _layout.tsx             # Root layout + tutorial provider
├── components/
│   ├── TutorialOverlay.tsx     # In-app tutorial system (8 steps)
│   ├── StatusWindow.tsx        # Solo Leveling-style HUD card
│   ├── SystemQuestBoard.tsx    # Quest list with timer + claim
│   ├── SystemPanel.tsx         # Reusable panel component
│   ├── SystemTimerRing.tsx     # SVG countdown ring
│   └── PackAvatar.tsx          # Pixel avatar renderer
├── stores/
│   └── game-store.ts           # Zustand store (persisted via AsyncStorage)
├── lib/
│   ├── ai.ts                   # Backend API client (quest generation)
│   └── notifications.ts        # Local push notification helpers
├── constants/
│   ├── system-theme.ts         # Dark + Light theme tokens
│   └── avatar-pack.ts          # Avatar config types + color maps
├── backend/                    # ← Secure Node.js API server
│   ├── src/
│   │   ├── server.ts           # Express server entry point
│   │   ├── routes/
│   │   │   ├── quests.ts       # /api/quests/* endpoints
│   │   │   └── health.ts       # /health endpoint
│   │   └── services/
│   │       └── questService.ts # OpenAI logic (server-side only)
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── README.md
└── .env.example                # Mobile app environment template
```

---

## Quick Start

### 1. Start the Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — add your OPENAI_API_KEY
npm run dev
```

Server starts at `http://localhost:3000`. Check `GET /health` to verify.

### 2. Configure the Mobile App

```bash
# In the root arise_v9/ folder:
cp .env.example .env
```

Edit `.env`:
```
EXPO_PUBLIC_ARISE_API_URL=http://YOUR_LAN_IP:3000
```

**Finding your LAN IP:**
- Windows: `ipconfig` → IPv4 Address
- Mac: `System Preferences > Network` or `ifconfig | grep "inet "`
- Example: `http://192.168.1.42:3000`

The phone and computer must be on the **same Wi-Fi network**.

### 3. Start the Mobile App

```bash
# In arise_v9/ root:
npm install
npx expo start -c
```

Scan the QR code with Expo Go, or press `a` for Android emulator / `i` for iOS simulator.

---

## First Run

1. The **Onboarding Wizard** launches automatically (Welcome → Name → Focus → Ready)
2. After entering the app, an **8-step in-app Tutorial** guides you through every feature
3. The **`?` button** in the top-right of any tab replays the tutorial at any time

---

## Features

### Frontend
- **Hunter HUD** — Solo Leveling-style status window with animated shimmer + rails
- **Streak System** — daily streaks tracked with XP multipliers (×1.25 → ×2.0)
- **Onboarding** — 4-step animated first-launch wizard
- **In-App Tutorial** — 8-step modal overlay walkthrough, replayable via `?` button
- **Quest History** — 30-day completion dots on the Home screen
- **Class System** — unlock at 120 XP; Warrior / Sage / Ranger / Guardian / Shadow (500 XP)
- **Outfit Styles** — Starter (free), Hunter (200 XP), Shadow (500 XP)
- **Full Avatar Customization** — skin tone, face shape, hair style/color, beard, outfit
- **Missions Board** — Today / Tomorrow / Planned with inline edit, delete confirm, move arrows
- **Dark + Light themes** — full system-wide theme toggle from Profile
- **Persistent State** — all data saved via AsyncStorage (survives restarts)

### Backend
- **Secure OpenAI calls** — API key lives on the server, never in the app
- **Zod validation** — all request bodies validated before touching OpenAI
- **Helmet + CORS** — security headers + origin allowlist
- **Rate limiting** — 60 requests per 15 minutes per IP
- **Smart fallback** — if OpenAI is down, quality local suggestion pools kick in
- **Backend status indicator** — the Quests screen shows live backend connection status

### Quests Screen
- **Backend connection indicator** — green/yellow pill showing AI status
- **Urgent timer** — turns yellow < 2h, red < 30min, adds seconds countdown
- **AI source badge** — shows whether quests came from GPT-4o or local fallback
- **Streak banner** — shows current streak + XP multiplier
- **Builder hidden during penalty** — clean UX when in recovery mode

---

## Backend API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/api/quests/generate` | Generate AI daily quests |
| `GET` | `/api/quests/penalty` | Get penalty recovery quests |
| `GET` | `/api/quests/pool?focus=fitness` | Offline suggestion pool |

### POST /api/quests/generate

```json
{
  "focus": "Discipline",
  "styles": ["Short tasks", "Quiet focus"],
  "note": "I only have 30 minutes today",
  "userProvidedTitles": ["Read 20 pages"],
  "count": 4,
  "userName": "Heykel"
}
```

Response:
```json
{
  "quests": ["Deep work for 25 minutes", "No social media until noon", "..."],
  "source": "ai",
  "message": null
}
```

---

## Production Deployment

### Backend
Deploy to Railway, Render, Fly.io, or any Node.js host:
```bash
cd backend
npm run build
npm start
```

Set environment variables on your host (especially `OPENAI_API_KEY`, `ALLOWED_ORIGINS`).

### Mobile App
Update `.env`:
```
EXPO_PUBLIC_ARISE_API_URL=https://your-backend.railway.app
```

Build with EAS:
```bash
eas build --platform android --profile preview
```

---

## Notifications
- Morning reminder at 9:00 AM with quest summary
- Afternoon check at 5:30 PM with progress status
- Deadline warning 1 hour before timer expires
- Immediate penalty notification when deadline is missed
- All local (no server needed for notifications)

---

## XP & Progression

| Milestone | XP |
|---|---|
| Daily quest reward (base) | 40 XP × multiplier |
| Penalty quest reward | 20 XP |
| Secret quest reward | 100 XP |
| Level up | Every 100 XP |
| Class unlock | 120 XP |
| Shadow class unlock | 500 XP |

**Streak Multipliers:**
| Streak | Multiplier |
|---|---|
| 1 day | ×1.25 |
| 3 days | ×1.50 |
| 7 days | ×1.75 |
| 14+ days | ×2.00 |
