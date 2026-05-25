import { Stack } from "expo-router";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useGameStore } from "../stores/game-store";
import { useSystemTheme } from "../hooks/use-system-theme";
import { TutorialProvider } from "../components/TutorialOverlay";

export default function RootLayout() {
  const theme = useSystemTheme();
  const rolloverMissionSections = useGameStore((s) => s.rolloverMissionSections);

  useEffect(() => {
    rolloverMissionSections();
  }, [rolloverMissionSections]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <TutorialProvider>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ presentation: "fullScreenModal" }} />
          <Stack.Screen name="modal" options={{ presentation: "modal" }} />
        </Stack>
      </TutorialProvider>
    </GestureHandlerRootView>
  );
}
