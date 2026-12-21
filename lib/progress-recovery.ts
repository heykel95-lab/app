import AsyncStorage from "@react-native-async-storage/async-storage";
import { parseBackup, parseProgress, portableBackup, type ProgressBackup } from "../backend/src/progress-backup";
import { useGameStore } from "../stores/game-store";
import { clearAllProgressNotifications } from "./notifications";

const RECOVERY_KEY = "arise-before-restore-v1";
const STORE_KEY = "arise-game-store-v10";

export function captureProgress(portable = true): ProgressBackup {
  if (!useGameStore.persist.hasHydrated()) throw new Error("Your saved progress is still loading. Please try again.");
  const backup = { version: 1 as const, savedAt: Date.now(), data: parseProgress(useGameStore.getState()) };
  return portable ? portableBackup(backup) : parseBackup(backup);
}

export async function getRecoveryPoint(userId: string): Promise<ProgressBackup | null> {
  const raw = await AsyncStorage.getItem(RECOVERY_KEY);
  if (!raw) return null;
  const point = JSON.parse(raw);
  return point.userId === userId ? parseBackup(point.backup) : null;
}

export async function restoreProgress(backup: ProgressBackup, userId: string, undo = false) {
  const validated = parseBackup(backup);
  const before = captureProgress(false);
  // Keep a local safety copy before changing anything; storage failures abort restore.
  if (!undo) await AsyncStorage.setItem(RECOVERY_KEY, JSON.stringify({ userId, backup: before }));
  await clearAllProgressNotifications();
  const data = {
    ...validated.data,
    missions: validated.data.missions.map(mission => ({ ...mission, notificationId: null })),
  };
  await AsyncStorage.setItem(STORE_KEY, JSON.stringify({ state: data, version: 10 }));
  useGameStore.setState(data);
  if (undo) await AsyncStorage.removeItem(RECOVERY_KEY);
}
