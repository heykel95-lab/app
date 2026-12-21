import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSystemTheme } from "../hooks/use-system-theme";
import { LEGAL_UPDATED, PRIVACY_POLICY, TERMS_OF_USE } from "../constants/legal";

export default function LegalScreen() {
  const theme = useSystemTheme();
  const insets = useSafeAreaInsets();
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const isTerms = doc === "terms";
  const sections = isTerms ? TERMS_OF_USE : PRIVACY_POLICY;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} hitSlop={12} accessibilityLabel="Back"
          style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={{ color: theme.text, fontSize: 18, fontWeight: "700" }}>{isTerms ? "Terms of use" : "Privacy policy"}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40, gap: 18 }}>
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>Last updated {LEGAL_UPDATED}</Text>
        {sections.map((s) => (
          <View key={s.heading} style={{ gap: 6 }}>
            <Text style={{ color: theme.text, fontSize: 16, fontWeight: "700" }}>{s.heading}</Text>
            <Text style={{ color: theme.textSoft, fontSize: 15, lineHeight: 22 }}>{s.body}</Text>
          </View>
        ))}
        <Pressable onPress={() => router.setParams({ doc: isTerms ? "privacy" : "terms" })} style={{ paddingVertical: 8 }}>
          <Text style={{ color: theme.glow, fontSize: 15, fontWeight: "600" }}>{isTerms ? "Read the privacy policy" : "Read the terms of use"}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
