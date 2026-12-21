/* Run with node scripts/test-progress.cjs. Uses an isolated database and device store. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const { test, after } = require('node:test');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'arise-progress-test-'));
process.env.DB_PATH = temp;
process.env.JWT_SECRET = 'isolated-test-session-secret';
process.env.NODE_ENV = 'test';
delete process.env.SMTP_HOST;
const storage = new Map();
let failWrite = false;
let scheduled = [];
const cancelled = [];
const deviceStorage = {
  getItem: async key => storage.get(key) ?? null,
  setItem: async (key, value) => { if (failWrite) throw new Error('Storage unavailable'); storage.set(key, value); },
  removeItem: async key => storage.delete(key),
  multiRemove: async keys => keys.forEach(key => storage.delete(key)),
};
const notifications = {
  setNotificationHandler() {}, getPermissionsAsync: async () => ({ status: 'granted' }),
  getAllScheduledNotificationsAsync: async () => scheduled,
  cancelScheduledNotificationAsync: async id => { cancelled.push(id); },
  cancelAllScheduledNotificationsAsync: async () => { cancelled.push('all'); },
};
const originalLoad = Module._load;
Module._load = function(id, ...args) {
  if (id === '@react-native-async-storage/async-storage') return deviceStorage;
  if (id === 'react-native') return { Platform: { OS: 'ios' } };
  if (id === 'expo-notifications') return notifications;
  if (id === 'expo-constants') return { executionEnvironment: 'standalone' };
  return originalLoad.call(this, id, ...args);
};
require.extensions['.ts'] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true }, fileName: filename,
  }).outputText, filename);
};
const { useGameStore: store } = require('../stores/game-store.ts');
const { parseBackup, portableBackup, parseProgress } = require('../backend/src/progress-backup.ts');
const { captureProgress, restoreProgress, getRecoveryPoint } = require('../lib/progress-recovery.ts');
const { clearQuestNotifications } = require('../lib/notifications.ts');
const tick = () => new Promise(resolve => setImmediate(resolve));
let server;
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  assert.equal(path.dirname(path.resolve(temp)), path.resolve(os.tmpdir()));
  assert.ok(path.basename(temp).startsWith('arise-progress-test-'));
  fs.rmSync(temp, { recursive: true, force: true });
});

test('progress, restore and account-backup regression checks', async t => {
  await tick();
  await store.persist.rehydrate();
  const initial = store.getInitialState();
  const reset = async () => { store.setState(initial); await tick(); };

  await t.test('one editable starter challenge, with a reward that can only be claimed once', async () => {
    await reset();
    store.getState().setDailyQuestCount(1);
    store.getState().setManualDailyChallenges('Study', ['Review five words']);
    assert.equal(store.getState().dailyChallenges.length, 1);
    store.getState().toggleDailyChallenge(1);
    store.getState().claimDailyQuestReward();
    const xp = store.getState().xp;
    assert.ok(xp > 0);
    store.getState().claimDailyQuestReward();
    assert.equal(store.getState().xp, xp);
    store.setState({ dailyChallenges: [], dailyRewardClaimed: false });
    store.getState().claimDailyQuestReward();
    assert.equal(store.getState().xp, xp);
  });

  await t.test('validation preserves progress fields and rejects malformed or future backups', async () => {
    await reset();
    const backup = captureProgress();
    assert.deepEqual(Object.keys(backup.data).sort(), Object.keys(initial).filter(key => typeof initial[key] !== 'function').sort());
    assert.equal(parseBackup(backup).data.avatar.hairStyle, initial.avatar.hairStyle);
    assert.throws(() => parseBackup({ ...backup, version: 99 }));
    assert.throws(() => parseBackup({ ...backup, data: { ...backup.data, missions: [{}] } }));
    assert.throws(() => parseBackup({ ...backup, data: { ...backup.data, xp: -10 } }));
    const poisoned = parseBackup({ ...backup, data: { ...backup.data, token: 'not part of progress', toggleMission: 'bad' } });
    assert.equal(poisoned.data.token, undefined);
    assert.equal(poisoned.data.toggleMission, undefined);
    assert.throws(() => parseBackup({ ...backup, data: { ...backup.data, dailyChallenges: [backup.data.dailyChallenges[0], backup.data.dailyChallenges[0]] } }));
  });

  await t.test('portable backups exclude local photos and notification IDs without mutating the device', async () => {
    await reset();
    store.getState().addNote('Note', 'Keep this text', 'blue', undefined, ['file:///private-photo.jpg']);
    store.getState().addMission('Practice German');
    const id = store.getState().missions[0].id;
    store.getState().setMissionDue(id, Date.now() + 3600000, 'device-reminder');
    const portable = portableBackup(captureProgress(false));
    assert.deepEqual(portable.data.notes[0].images, []);
    assert.equal(portable.data.missions[0].notificationId, null);
    assert.equal(store.getState().notes[0].images[0], 'file:///private-photo.jpg');
    assert.equal(store.getState().missions[0].notificationId, 'device-reminder');
  });

  await t.test('restore saves an undo copy, survives reload, and restores original note photos on undo', async () => {
    const original = captureProgress(false);
    const cloud = captureProgress();
    cloud.data.xp = 230;
    cloud.data.onboardingComplete = true;
    await restoreProgress(cloud, 'tester');
    assert.equal(store.getState().xp, 230);
    assert.equal((await getRecoveryPoint('tester')).data.xp, original.data.xp);
    assert.equal(await getRecoveryPoint('different-account'), null);
    await tick();
    await store.persist.rehydrate();
    assert.equal(store.getState().xp, 230);
    await restoreProgress(await getRecoveryPoint('tester'), 'tester', true);
    assert.equal(store.getState().notes[0].images[0], 'file:///private-photo.jpg');
    assert.equal(await getRecoveryPoint('tester'), null);
    assert.equal(typeof store.getState().addMission, 'function');
  });

  await t.test('storage failure aborts restore without changing progress', async () => {
    await tick();
    const before = parseProgress(store.getState());
    const backup = captureProgress(); backup.data.xp = 999;
    failWrite = true;
    await assert.rejects(restoreProgress(backup, 'tester'), /Storage unavailable/);
    failWrite = false;
    assert.deepEqual(parseProgress(store.getState()), before);
  });

  await t.test('refreshing challenge reminders preserves task reminders', async () => {
    scheduled = [
      { identifier: 'daily', content: { data: { type: 'daily_morning' } } },
      { identifier: 'task', content: { data: { missionId: 1 } } },
      { identifier: 'deadline', content: { data: { type: 'deadline_warning' } } },
    ];
    cancelled.length = 0;
    await clearQuestNotifications();
    assert.deepEqual(cancelled.sort(), ['daily', 'deadline']);
  });

  await t.test('server round trip, account isolation, conflict protection and deletion', async () => {
    const express = require(path.join(root, 'backend/node_modules/express'));
    const { initDb, getDb } = require('../backend/src/db.ts');
    await initDb();
    const { socialRouter } = require('../backend/src/routes/social.ts');
    const app = express(); app.use(express.json({ limit: '2mb' })); app.use('/api/social', socialRouter);
    server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/social`;
    const request = async (route, token, body) => {
      const res = await fetch(base + route, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return { status: res.status, data: await res.json() };
    };
    // Fixture users avoid sending registration or welcome email during tests.
    const bcrypt = require(path.join(root, 'backend/node_modules/bcryptjs'));
    const jwt = require(path.join(root, 'backend/node_modules/jsonwebtoken'));
    const password = 'test-only-password';
    const hash = await bcrypt.hash(password, 4);
    for (const id of ['one', 'two']) getDb().prepare('INSERT INTO users (id,email,display_name,password_hash) VALUES (?,?,?,?)').run(id, id + '@example.test', id, hash);
    const token = jwt.sign({ userId: 'one' }, process.env.JWT_SECRET);
    const other = jwt.sign({ userId: 'two' }, process.env.JWT_SECRET);
    assert.equal((await request('/me/backup')).status, 401);
    assert.equal((await request('/me/backup', token)).data.backup, null);
    const snapshot = captureProgress();
    const saved = await request('/me/backup', token, { backup: snapshot, expectedSavedAt: null });
    assert.equal(saved.status, 200);
    assert.equal((await request('/me/backup', token)).data.backup.data.xp, snapshot.data.xp);
    assert.equal((await request('/me/backup', other)).data.backup, null);
    assert.equal((await request('/me/backup', token, { backup: snapshot, expectedSavedAt: null })).status, 409);
    assert.equal((await request('/me/backup', token, { backup: { version: 1 }, expectedSavedAt: saved.data.backup.savedAt })).status, 400);
    const updated = await request('/me/backup', token, { backup: snapshot, expectedSavedAt: saved.data.backup.savedAt });
    assert.equal(updated.status, 200);
    assert.ok(updated.data.backup.savedAt > saved.data.backup.savedAt);
    assert.equal((await request('/delete-account', token, { password })).status, 200);
    assert.equal(getDb().prepare('SELECT user_id FROM progress_backups WHERE user_id=?').get('one'), undefined);
    assert.equal((await request('/me/backup', token)).status, 401);
  });
});
