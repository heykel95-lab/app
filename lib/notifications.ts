
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";

const isExpoGo =
  Constants.executionEnvironment === "storeClient" ||
  Constants.appOwnership === "expo";

const notificationsEnabled = !(Platform.OS === "android" && isExpoGo);

if (notificationsEnabled) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

const DAILY_CHANNEL_ID = "daily-quest-reminders";

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!notificationsEnabled) return false;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(DAILY_CHANNEL_ID, {
      name: "Daily Quest Reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: "#67E8F9",
      sound: "default",
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let finalStatus = existing.status;

  if (finalStatus !== "granted") {
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    finalStatus = requested.status;
  }

  return finalStatus === "granted";
}

function nextTimeTodayOrTomorrow(hour: number, minute: number) {
  const now = new Date();
  const next = new Date();
  next.setHours(hour, minute, 0, 0);

  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }

  return next;
}

function buildQuestStatusLines(
  quests: { title: string; done: boolean }[],
  maxItems = 4
): string {
  return quests
    .slice(0, maxItems)
    .map((quest, index) => {
      const mark = quest.done ? "✓" : "•";
      return `${index + 1}. ${mark} ${quest.title}`;
    })
    .join("\n");
}

export async function clearQuestNotifications() {
  if (!notificationsEnabled) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleQuestReminderNotifications(params: {
  systemFocus: string;
  dailyChallenges: { title: string; done: boolean }[];
  dailyQuestStartedAt: number;
  dailyQuestDurationMs: number;
}) {
  if (!notificationsEnabled) return;

  const granted = await ensureNotificationPermission();
  if (!granted) return;

  await clearQuestNotifications();

  const { systemFocus, dailyChallenges, dailyQuestStartedAt, dailyQuestDurationMs } =
    params;

  const summary = buildQuestStatusLines(dailyChallenges);
  const deadline = new Date(dailyQuestStartedAt + dailyQuestDurationMs);
  const now = Date.now();

  const morningDate = nextTimeTodayOrTomorrow(9, 0);
  const afternoonDate = nextTimeTodayOrTomorrow(17, 30);
  const deadlineWarningDate = new Date(deadline.getTime() - 60 * 60 * 1000);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "ARISE // Morning System Reminder",
      body:
        `Focus: ${systemFocus}\n\n` +
        `Today's quests:\n${summary}\n\n` +
        `Complete them before the timer ends.`,
      data: { url: "/quests", type: "daily_morning" },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: morningDate,
      channelId: DAILY_CHANNEL_ID,
    },
  });

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "ARISE // Afternoon Quest Check",
      body:
        `Daily quest status:\n${summary}\n\n` +
        `Do not let the System assign a penalty quest.`,
      data: { url: "/quests", type: "daily_afternoon" },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: afternoonDate,
      channelId: DAILY_CHANNEL_ID,
    },
  });

  if (deadlineWarningDate.getTime() > now) {
    const remainingMinutes = Math.max(
      1,
      Math.floor((deadline.getTime() - deadlineWarningDate.getTime()) / 60000)
    );

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "ARISE // Deadline Warning",
        body:
          `Only about ${remainingMinutes} minutes remain before your daily quest window ends.\n\n` +
          `Unfinished quests:\n${summary}\n\n` +
          `Miss it and a penalty quest will be assigned.`,
        data: { url: "/quests", type: "deadline_warning" },
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: deadlineWarningDate,
        channelId: DAILY_CHANNEL_ID,
      },
    });
  }
}

export async function sendPenaltyActivatedNotification(params: {
  penaltyChallenges: { title: string; done: boolean }[];
}) {
  if (!notificationsEnabled) return;

  const granted = await ensureNotificationPermission();
  if (!granted) return;

  const summary = buildQuestStatusLines(params.penaltyChallenges, 2);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "ARISE // Penalty Quest Assigned",
      body:
        `You failed to complete the daily quest in time.\n\n` +
        `Penalty directive:\n${summary}\n\n` +
        `Open the app and recover momentum.`,
      data: { url: "/quests", type: "penalty_assigned" },
      sound: "default",
    },
    trigger: null,
  });
}

const MISSION_CHANNEL_ID = "mission-reminders";

export async function scheduleMissionReminder(params: {
  missionId: number;
  title: string;
  dueAt: number; // timestamp
}): Promise<string | null> {
  if (!notificationsEnabled) return null;
  const granted = await ensureNotificationPermission();
  if (!granted) return null;
  if (params.dueAt <= Date.now()) return null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(MISSION_CHANNEL_ID, {
      name: "Mission Reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 100, 250],
      lightColor: "#a78bfa",
      sound: "default",
    });
  }

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "ARISE // Mission Due",
        body: `📋 ${params.title}\nYour mission deadline is now.`,
        data: { url: "/missions", missionId: params.missionId },
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(params.dueAt),
        channelId: MISSION_CHANNEL_ID,
      },
    });
    return id;
  } catch {
    return null;
  }
}

export async function cancelMissionReminder(notificationId: string) {
  if (!notificationsEnabled) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {}
}
