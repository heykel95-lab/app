import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSystemTheme } from "../../hooks/use-system-theme";

// Shared settings open signal — profile screen listens for this
export let openProfileSettings: (() => void) | null = null;
export function registerSettingsOpener(fn: () => void) { openProfileSettings = fn; }

function GearButton() {
  const theme = useSystemTheme();
  return (
    <Pressable
      onPress={() => openProfileSettings?.()}
      style={{
        width: 34, height: 34, borderRadius: 17,
        backgroundColor: theme.chipBg,
        borderWidth: 1, borderColor: theme.chipBorder,
        alignItems: "center", justifyContent: "center",
        marginRight: 14,
      }}
      hitSlop={8}
    >
      <Text style={{ fontSize: 17 }}>⚙️</Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const theme = useSystemTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 12 : 20);

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: theme.bg },
        headerTitleStyle: { color: "transparent" },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: theme.bg },
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: theme.panelStrong,
          borderTopColor: theme.borderStrong,
          borderTopWidth: 1,
          height: 62 + bottomInset,
          paddingTop: 8,
          paddingBottom: bottomInset,
          paddingHorizontal: 4,
        },
        tabBarActiveTintColor: theme.cyan,
        tabBarInactiveTintColor: theme.textDim,
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700", marginBottom: 2 },
        tabBarIconStyle: { marginTop: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "home" : "home-outline"} size={size} color={color} /> }} />
      <Tabs.Screen name="quests" options={{ title: "Challenges", tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "flash" : "flash-outline"} size={size} color={color} /> }} />
      <Tabs.Screen name="missions" options={{ title: "Tasks", tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "list" : "list-outline"} size={size} color={color} /> }} />
      <Tabs.Screen name="social" options={{ title: "Friends", tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "people" : "people-outline"} size={size} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", headerRight: () => <GearButton />, tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? "person" : "person-outline"} size={size} color={color} /> }} />
    </Tabs>
  );
}
