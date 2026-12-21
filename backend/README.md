# Questwell Backend

Secure Express.js + TypeScript server for the Questwell productivity app.

Handles all OpenAI API calls server-side — your API key **never** lives in the mobile app.

---

## Quick Start

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — add your OPENAI_API_KEY
npm run dev
```

The server starts at `http://localhost:3000`.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | ✓ | Your OpenAI key from platform.openai.com |
| `PORT` | optional | Port to listen on (default: 3000) |
| `ALLOWED_ORIGINS` | optional | Comma-separated CORS origins |
| `RATE_LIMIT_MAX` | optional | Max requests per 15 min per IP (default: 60) |
| `NODE_ENV` | optional | `development` or `production` |

---

## API Endpoints

### `GET /health`
Health check. Returns `{ status: "ok", openai: true/false }`.

### `POST /api/quests/generate`
Generates AI daily quest suggestions.

**Body:**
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

**Response:**
```json
{
  "quests": ["Deep work for 25 minutes", "..."],
  "source": "ai",
  "message": null
}
```

`source` is `"ai"` when OpenAI was used, `"fallback"` when using local suggestions.

### `GET /api/quests/penalty?focus=discipline`
Returns 3 penalty recovery quests.

### `GET /api/quests/pool?focus=fitness`
Returns the full local suggestion pool for a focus (useful for offline pre-caching).

---

## Connecting the Mobile App

In your **mobile app's** `.env` file (root of the `arise_v9` folder), set:

```
EXPO_PUBLIC_ARISE_API_URL=http://YOUR_LAN_IP:3000
```

**Finding your LAN IP:**
- Windows: `ipconfig` → look for IPv4 Address
- Mac/Linux: `ifconfig` or `ip addr`
- Example: `http://192.168.1.42:3000`

The mobile app and backend must be on the **same Wi-Fi network** for local testing.

---

## Production Deployment

Any Node.js host works: Railway, Render, Fly.io, DigitalOcean, AWS, etc.

```bash
npm run build        # Compile TypeScript → dist/
npm start            # Run compiled server
```

Set `EXPO_PUBLIC_ARISE_API_URL=https://your-backend-url.com` in the mobile app's production env.

---

## Security Features

- **Helmet** — HTTP security headers
- **CORS** — only configured origins can connect
- **Rate limiting** — 60 requests per 15 minutes per IP
- **Zod validation** — all input validated and sanitized before reaching OpenAI
- **10kb body limit** — prevents oversized request abuse
- OpenAI key is **server-only** — never sent to the mobile client
