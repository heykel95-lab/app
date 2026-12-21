import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, type ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSystemTheme } from "../../hooks/use-system-theme";

export default function TabsLayout() {
  const theme = useSystemTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 10 : 18);

  const icon = (name: keyof typeof Ionicons.glyphMap, active: keyof typeof Ionicons.glyphMap) => {
    function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
      return <Ionicons name={focused ? active : name} size={size - 2} color={typeof color === "number" ? undefined : (color ?? undefined)} />;
    }
    return TabIcon;
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.bg, paddingTop: insets.top },
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: theme.panelStrong,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          height: 58 + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset,
        },
        tabBarActiveTintColor: theme.glow,
        tabBarInactiveTintColor: theme.textDim,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: icon("home-outline", "home") }} />
      <Tabs.Screen name="quests" options={{ title: "Challenges", tabBarIcon: icon("trophy-outline", "trophy") }} />
      <Tabs.Screen name="missions" options={{ title: "Tasks", tabBarIcon: icon("checkbox-outline", "checkbox") }} />
      <Tabs.Screen name="social" options={{ title: "Friends", tabBarIcon: icon("people-outline", "people") }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: icon("person-outline", "person") }} />
    </Tabs>
  );
}
