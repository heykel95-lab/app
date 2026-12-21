# ARISE

A habit app that works like a game. Pick what you want to work on, get four daily challenges, check them off, earn XP and level up. It also has a task planner with a calendar, notes for each day, monthly goals, an avatar you can customise, and friends you can share with.

Built with Expo (React Native, SDK 54) and a small Node.js backend.

## Project layout

```
app/                 Screens (Expo Router)
  (tabs)/            Home, Challenges, Tasks, Friends, Profile
  onboarding.tsx     First-run setup
  legal.tsx          Privacy policy and terms of use
components/          Shared UI: avatar, status card, panels, tutorial
constants/           Colour tokens, avatar options, legal texts
stores/game-store.ts App state, saved on the device
lib/                 Backend client (challenges, friends) and notifications
backend/             Express API: AI challenges, accounts, friends
docs/                Launch checklist
```

## Run it locally

You need Node.js 20 or newer.

1. Backend
   ```bash
   cd backend
   npm install
   cp .env.example .env    # add OPENAI_API_KEY and JWT_SECRET
   npm run dev             # http://localhost:3000, check /health
   ```
2. App
   ```bash
   npm install
   cp .env.example .env    # set EXPO_PUBLIC_ARISE_API_URL=http://YOUR_PC_IP:3000
   npx expo start --lan
   ```
   Press `w` to open it in the browser, or scan the QR code with Expo Go on a phone on the same Wi-Fi.

Find your PC's IP with `ipconfig` (Windows). If the phone shows "Network request failed", the IP in `.env` is usually out of date.

Without an OpenAI key, or when the account has no credit, the app falls back to its built-in challenge lists.

## Checks

```bash
npx tsc --noEmit           # app types
npx expo lint              # app lint
cd backend && npx tsc --noEmit
```

## Builds

`eas.json` has three profiles: `development`, `preview` (APK to install directly) and `production` (Play Store bundle).

```bash
npx eas login
npx eas build -p android --profile preview
```

## Before publishing

See [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md).
