# Questwell Social Feature — Setup Guide

## Quick Start

### 1. Set up the Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — add OPENAI_API_KEY and set JWT_SECRET to a random string
npm run dev
```

The server starts at `http://localhost:3000`. 

The SQLite database (`arise.db`) is created automatically in `backend/data/` on first run.

### 2. Connect the Mobile App

Find your computer's local IP address:
- **Mac/Linux**: `ifconfig | grep "inet " | grep -v 127.0.0.1`
- **Windows**: `ipconfig` → look for IPv4

Create or edit `.env` in the root of the project:

```
EXPO_PUBLIC_ARISE_API_URL=http://192.168.1.XX:3000
```

Both your phone and computer must be on the **same Wi-Fi network**.

### 3. Use Social Features

1. Open the app → tap the **👥 Friends** tab
2. Create an account with a username + 4-digit PIN
3. Search for friends by username
4. Send friend requests — they'll see it in their Friends tab
5. Once you're friends, tap **Share** on any friend's card
6. Share tasks, notes, challenges, or goals with a personal message
7. Friends receive items in their **📥 Inbox** and can add them with one tap

## Production Deployment

Deploy the backend to any Node.js host (Railway, Render, Fly.io):

```bash
cd backend
npm run build
npm start
```

Set `EXPO_PUBLIC_ARISE_API_URL=https://your-backend.railway.app` in your production env.

## Database

SQLite file at `backend/data/arise.db`. No setup required — tables are created automatically.

To inspect: `sqlite3 backend/data/arise.db ".tables"`

## API Summary

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/social/register | — | Create account |
| POST | /api/social/login | — | Get JWT token |
| GET  | /api/social/me | ✓ | Get own profile |
| POST | /api/social/me/sync | ✓ | Sync XP/class/aura |
| GET  | /api/social/search?q= | ✓ | Search users |
| POST | /api/social/friends/request | ✓ | Send friend request |
| POST | /api/social/friends/accept | ✓ | Accept request |
| POST | /api/social/friends/remove | ✓ | Remove friend |
| GET  | /api/social/friends | ✓ | List all friends |
| POST | /api/social/share | ✓ | Share item with friend |
| GET  | /api/social/inbox | ✓ | Get shared items |
| POST | /api/social/inbox/:id/seen | ✓ | Mark item seen |
