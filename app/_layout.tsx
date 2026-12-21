import { Stack } from "expo-router";
import React, { useEffect } from "react";
import { AppState } from "react-native";
import { useStoreReady } from "../hooks/use-store-ready";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useGameStore } from "../stores/game-store";
import { useSystemTheme } from "../hooks/use-system-theme";
import { TutorialProvider } from "../components/TutorialOverlay";

export default function RootLayout() {
  const theme = useSystemTheme();
  const rolloverMissionSections = useGameStore((s) => s.rolloverMissionSections);
  const checkDailyQuestState = useGameStore((s) => s.checkDailyQuestState);
  const ready = useStoreReady();

  useEffect(() => {
    if (!ready) return;
    const refresh = () => {
      rolloverMissionSections();
      if (useGameStore.getState().onboardingComplete) checkDailyQuestState();
    };
    refresh();
    const subscription = AppState.addEventListener("change", state => { if (state === "active") refresh(); });
    const timer = setInterval(refresh, 30000);
    return () => { subscription.remove(); clearInterval(timer); };
  }, [ready, rolloverMissionSections, checkDailyQuestState]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <TutorialProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ presentation: "fullScreenModal" }} />
          <Stack.Screen name="legal" />
          <Stack.Screen name="backups" />
        </Stack>
      </TutorialProvider>
    </GestureHandlerRootView>
  );
}
