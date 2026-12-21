import AsyncStorage from "@react-native-async-storage/async-storage";
import { parseBackup, type ProgressBackup } from "../backend/src/progress-backup";

const API_BASE = (process.env.EXPO_PUBLIC_ARISE_API_URL ?? "http://localhost:3000").replace(/\/$/, "") + "/api/social";

async function backupRequest(body?: object): Promise<ProgressBackup | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(API_BASE + "/me/backup", {
      method: body ? "POST" : "GET", headers: await makeHeaders(),
      body: body ? JSON.stringify(body) : undefined, signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 404) throw new Error("Backups are not available on this server yet. Your device progress is safe.");
    if (!response.ok || !data.ok) throw new Error(data.error || "Could not reach your backup. Please try again.");
    return data.backup ? parseBackup(data.backup) : null;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw new Error("The server took too long to respond. Try again when your connection is stable.");
    throw error;
  } finally { clearTimeout(timeout); }
}

async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem("arise_social_token");
}

async function makeHeaders(): Promise<Record<string, string>> {
  const t = await getToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (t) headers["Authorization"] = "Bearer " + t;
  return headers;
}

async function apiPost(path: string, body: object): Promise<any> {
  const res = await fetch(API_BASE + path, {
    method: "POST",
    headers: await makeHeaders(),
    body: JSON.stringify(body),
  });
  return res.json();
}

async function apiGet(path: string): Promise<any> {
  const res = await fetch(API_BASE + path, { headers: await makeHeaders() });
  return res.json();
}

export type ItemType = "task" | "note" | "challenge" | "goal";

export type SocialUser = {
  id: string;
  email: string;
  display_name: string;
  player_class?: string;
  aura_level?: number;
  xp?: number;
};

export type SharedItem = {
  id: string;
  from_id: string;
  to_id: string;
  type: ItemType;
  title: string;
  body?: string;
  message?: string;
  seen: number;
  created_at: number;
  from_display_name: string;
  from_class: string;
};

export type Friendship = {
  friendship_id: string;
  user_id: string;
  display_name: string;
  player_class?: string;
  aura_level?: number;
  xp?: number;
};

export const SocialAPI = {
  getBackup: () => backupRequest(),
  saveBackup: (backup: ProgressBackup, expectedSavedAt: number | null) => backupRequest({ backup, expectedSavedAt }),
  async isLoggedIn(): Promise<boolean> {
    return !!(await getToken());
  },

  async register(email: string, display_name: string, password: string): Promise<any> {
    const data = await apiPost("/register", { email, display_name, password });
    if (data.token) {
      await AsyncStorage.setItem("arise_social_token", data.token);
      await AsyncStorage.setItem("arise_social_user", JSON.stringify(data.user));
    }
    return data;
  },

  async login(email: string, password: string): Promise<any> {
    const data = await apiPost("/login", { email, password });
    if (data.token) {
      await AsyncStorage.setItem("arise_social_token", data.token);
      await AsyncStorage.setItem("arise_social_user", JSON.stringify(data.user));
    }
    return data;
  },

  async logout(): Promise<void> {
    await AsyncStorage.multiRemove(["arise_social_token", "arise_social_user"]);
  },

  async forgotPassword(email: string): Promise<any> {
    return apiPost("/forgot-password", { email });
  },

  async resetPassword(token: string, new_password: string): Promise<any> {
    return apiPost("/reset-password", { token, new_password });
  },

  async changePassword(old_password: string, new_password: string): Promise<any> {
    return apiPost("/change-password", { old_password, new_password });
  },

  /** Permanently deletes the account on the server, then signs out on this device. */
  async deleteAccount(password: string): Promise<any> {
    const data = await apiPost("/delete-account", { password });
    if (data.ok) await AsyncStorage.multiRemove(["arise_social_token", "arise_social_user"]);
    return data;
  },

  async getCachedUser(): Promise<SocialUser | null> {
    const raw = await AsyncStorage.getItem("arise_social_user");
    return raw ? JSON.parse(raw) : null;
  },

  async syncProfile(player_class: string, aura_level: number, xp: number): Promise<any> {
    return apiPost("/me/sync", { player_class, aura_level, xp });
  },

  async searchUsers(q: string): Promise<SocialUser[]> {
    const data = await apiGet("/search?q=" + encodeURIComponent(q));
    return data.users ?? [];
  },

  async sendRequest(to_user_id: string): Promise<any> {
    return apiPost("/friends/request", { to_user_id });
  },

  async acceptRequest(friendship_id: string): Promise<any> {
    return apiPost("/friends/accept", { friendship_id });
  },

  async removeRequest(friendship_id: string): Promise<any> {
    return apiPost("/friends/remove", { friendship_id });
  },

  async getFriends(): Promise<{ friends: Friendship[]; pending_in: Friendship[]; pending_out: Friendship[] }> {
    const data = await apiGet("/friends");
    return {
      friends: data.friends ?? [],
      pending_in: data.pending_in ?? [],
      pending_out: data.pending_out ?? [],
    };
  },

  async shareItem(to_user_id: string, type: ItemType, title: string, body?: string, message?: string): Promise<any> {
    return apiPost("/share", { to_user_id, type, title, body, message });
  },

  async getInbox(): Promise<SharedItem[]> {
    const data = await apiGet("/inbox");
    return data.items ?? [];
  },

  async markSeen(id: string): Promise<any> {
    return apiPost("/inbox/" + id + "/seen", {});
  },
};
