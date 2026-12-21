# Launch checklist

What ARISE needs before it can be sold on Google Play and the App Store. Items are in the order they block you.

## Already done (21 December 2026)

- New avatar artwork: flat illustration style, every option drawn, background follows the class.
- Calmer design: one violet accent, plain cards, sentence-case text, no neon glows, frames or emoji in the UI.
- Wording no longer borrows from Solo Leveling ("the System", "Hunter", "Awakening", "Monarch").
- New app icon, Android adaptive icon (with monochrome layer), splash screen and favicon.
- Account deletion in the app (Friends > Account), with a matching backend endpoint. Both stores require this.
- Privacy policy and terms of use inside the app (Settings > About), linked from sign-up.
- The user's name is no longer sent to OpenAI.
- The backend refuses to start in production without a `JWT_SECRET`.
- Dates always show in English, matching the rest of the app.
- Production builds make a Play Store bundle (AAB) and raise the build number automatically.
- Expo template leftovers and unused components removed.

## 1. Decide on the name

"Solo Leveling: ARISE" is a well-known game by Netmarble (2024), and "Arise" is Solo Leveling's best-known catchphrase. A gamified self-improvement app called ARISE could draw a trademark complaint or a store rejection.

- Search the name in the EUIPO, DPMA and USPTO trademark databases, in classes 9 (software) and 41/42.
- Safer: choose your own distinct name before the first public release. Renaming later costs reviews, links and the package name.

## 2. Host the backend

The app currently reaches the backend on your home Wi-Fi only.

- Deploy `backend/` to a host with HTTPS (Render, Railway, Fly.io or a small VPS in the EU, which simplifies GDPR).
- Set `NODE_ENV=production`, a long random `JWT_SECRET`, `OPENAI_API_KEY`, the SMTP settings, and `ALLOWED_ORIGINS`.
- Point `EXPO_PUBLIC_ARISE_API_URL` at the HTTPS address, then remove `"usesCleartextTraffic": true` from `app.json`.
- The database is one SQLite file (sql.js) rewritten on every change. That is fine for a few hundred users; move to Postgres before real growth, and back the file up daily until then.
- Add billing limits on OpenAI and a per-user daily limit for challenge generation. The OpenAI account had no credit on 21 December 2026, so the app was using its built-in lists.

## 3. Legal

- Fill in every `[PLACEHOLDER]` in `constants/legal.ts` (name or company, address, contact email, hosting and email providers).
- Germany: a commercial app needs an Impressum (provider details, §5 DDG). Add it to the app and the store listing.
- Publish the privacy policy on a public web page; both stores ask for the URL.
- Have a lawyer review the privacy policy and terms, especially once you take payments.

## 4. Store accounts and forms

- Google Play Console: one-time fee. New personal accounts must run a closed test with at least 12 testers for 14 days before going to production. Start this early.
- Apple Developer Program: yearly fee. Apple also needs `ios.bundleIdentifier` (set to `com.heykel95.arise`; change it with the name if you rename).
- Play "Data safety" form and Apple "App Privacy" labels: answer them from the privacy policy (email, name, user content shared with friends; nothing sold, no tracking).
- Content rating questionnaire on both stores.
- Store listing: 5 to 8 phone screenshots, a 1024 x 500 feature graphic (Play), a short and a full description.

## 5. Build and test

```bash
npx eas login
npx eas build -p android --profile preview     # APK for your own phone and testers
npx eas build -p android --profile production  # AAB for Play
```

- Remote push notifications only work in a real build, not in Expo Go.
- Test on at least one small Android phone, one large one and an iPhone, in light and dark mode.
- Add crash reporting (for example Sentry) before the closed test, so testers' crashes reach you.
- Set `version` in `app.json` to `1.0.0` for the first public release.

## 6. Make money (choose one model)

- Freemium subscription (most common for habit apps): free core loop; premium unlocks unlimited AI challenges, extra outfits and hairstyles, themes, history and stats. Use RevenueCat to handle Play and App Store billing together.
- One-time unlock: simpler, earns less over time.
- Avoid ads in a focus and habit app; they undercut the product.

## 7. After launch

- A German translation: your home market, and most competitors are English-only.
- Opt-in analytics to see where people drop off in the first week.
- Accessibility pass: screen reader labels on all buttons, larger text sizes.
