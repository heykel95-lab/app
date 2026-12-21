import { Stack } from "expo-router";
import React, { useEffect } from "react";
import { AppState } from "react-native";
import { useStoreReady } from "../hooks/use-store-ready";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useGameStore } from "../stores/game-store";
import { useSystemTheme } from "../hooks/use-system-theme";
import { TutorialProvider } from "../components/TutorialOverlay";
import { useFonts, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from "@expo-google-fonts/plus-jakarta-sans";

export default function RootLayout() {
  const theme = useSystemTheme();
  const rolloverMissionSections = useGameStore((s) => s.rolloverMissionSections);
  const checkDailyQuestState = useGameStore((s) => s.checkDailyQuestState);
  const ready = useStoreReady();
  const [fontsLoaded, fontError] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });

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

  // Wait for the heading font so titles do not jump; if it fails, the system font is used.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <TutorialProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ presentation: "fullScreenModal" }} />
          <Stack.Screen name="legal" />
          <Stack.Screen name="backups" />
          <Stack.Screen name="weekly-review" />
        </Stack>
      </TutorialProvider>
    </GestureHandlerRootView>
  );
}
