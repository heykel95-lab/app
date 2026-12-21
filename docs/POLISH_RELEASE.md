# Daily experience and progress recovery

## Implemented

- Home leads with the next action. Challenges can be completed directly, and completed days offer a reward without another trip through the app. The animated avatar remains in a compact progress card and the full editor remains in Profile.
- New users choose a focus, a suggested duration and one editable challenge in two screens. Registration, profile details and the optional tour are deferred. Existing users keep their current challenge count and progress.
- Startup waits for saved state before redirects or daily rollover. Returning to the app refreshes daily status.
- Profile settings now scroll on small screens and contain a Backups entry.
- Manual account backups include tasks, goals, note text, profile, avatar, challenges and progress. Photo attachments and device reminder identifiers are excluded. The user sees the scope and confirms saving or restoring.
- Restore validates the entire snapshot, saves a local undo copy first, and aborts on a failed safety-copy write. Undo is limited to the account that performed the restore. Restores clear scheduled notifications; task reminders need to be set again on the destination device.
- Saving refuses to overwrite a newer backup from another device. Account deletion also removes the account backup. Deleted-account sessions cannot access the backup endpoints.
- The Friends screen accurately distinguishes device progress from account backups. The privacy text describes this optional data transfer; existing provider placeholders still need completion before publication.
- Challenge suggestions report whether the built-in library was used. The server now supports the same six-challenge limit as the app.
- Challenge reminder refreshes preserve separate task reminders. Notification copy is calmer and more direct.

## Running and deploying

The app and backend changes must be deployed together. The existing local database gains a `progress_backups` table at backend startup. No production data is migrated or uploaded by this source change. A user must explicitly save a backup.

The backend needs persistent storage for its SQLite file and operational backups of that storage. App backups do not replace database disaster recovery. They are explicit snapshots, not automatic cross-device synchronization. The app explains when an older server does not support this feature.

Run `npm run test:progress` from the app root. This exercises snapshot validation, portable data, restore/undo, failed storage, reminder preservation, reward idempotence, authenticated HTTP backup round trips, account isolation, conflict handling and deletion. It uses fixture accounts and a temporary database, without sending email or calling AI services.

## Commercial validation before adding payments

Proposed positioning to test: “Turn your daily priorities into quests, and watch your character grow.” Start with students and young professionals who enjoy RPG progression; this audience is a hypothesis.

Recruit 15–20 willing testers. Observe the first session without coaching. Record time to the first completed challenge, where they hesitate, whether they return on days 1 and 7, and what benefit they describe in their own words. Record consented feedback; no tracking SDK was added.

Keep basic tasks and progression free. Test interest in original cosmetic packs, structured challenge programs and useful progress insights. Choose pricing only after observing repeat use and willingness to pay. Payments, store submissions, brand changes and production deployment are separate release decisions; no paywalls or subscriptions are added by this update.

Phone checks before release: fresh onboarding and existing accounts; larger text; light/dark mode; app restart after completion; airplane mode; save/restore on two devices; restoring an expired challenge cycle; an account deleted on another device; and real scheduled notifications. A web preview cannot validate native delivery or mobile storage behavior.
