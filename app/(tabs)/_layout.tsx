import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, View, type ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { fonts } from "../../constants/typography";

export default function TabsLayout() {
  const theme = useSystemTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 10 : 18);

  const icon = (name: keyof typeof Ionicons.glyphMap, active: keyof typeof Ionicons.glyphMap) => {
    function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
      return (
        <View style={{ width: 52, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: focused ? theme.chipBg : "transparent" }}>
          <Ionicons name={focused ? active : name} size={size - 3} color={typeof color === "number" ? undefined : (color ?? undefined)} />
        </View>
      );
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
          backgroundColor: theme.tabBar,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          boxShadow: theme.mode === "light" ? "0 -4px 20px rgba(16,24,40,0.05)" : "none",
          height: 64 + bottomInset,
          paddingTop: 8,
          paddingBottom: bottomInset,
        },
        tabBarActiveTintColor: theme.glow,
        tabBarInactiveTintColor: theme.textDim,
        tabBarLabelStyle: { fontSize: 11, fontFamily: fonts.semibold, marginTop: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: icon("home-outline", "home") }} />
      {/* Challenges open from Home (Edit / Open challenges), so the bar keeps four tabs. */}
      <Tabs.Screen name="quests" options={{ title: "Challenges", href: null }} />
      <Tabs.Screen name="missions" options={{ title: "Tasks", tabBarIcon: icon("checkbox-outline", "checkbox") }} />
      <Tabs.Screen name="social" options={{ title: "Friends", tabBarIcon: icon("people-outline", "people") }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: icon("person-outline", "person") }} />
    </Tabs>
  );
}
