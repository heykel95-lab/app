import React from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { Note } from "../../stores/game-store";
import { NOTE_COLORS, NOTE_ACCENT } from "./helpers";

// ── Note card (preview) ───────────────────────────────────────────────────────
export function NoteCard({ note, onPress }: any) {
  const theme = useSystemTheme();
  const accent = NOTE_ACCENT[NOTE_COLORS.indexOf(note.color)] ?? "#38bdf8";
  const adaptiveDefault = note.color === "#ffffff";
  const appIsLight = (theme.mode as string) === "light";
  const noteBg = adaptiveDefault ? (appIsLight ? "#ffffff" : theme.panelStrong) : note.color;
  const lightSurface = adaptiveDefault ? appIsLight : note.color === "#ffffff";
  const primary = lightSurface ? "#111827" : theme.text;
  const secondary = lightSurface ? "#4b5563" : theme.textSoft;
  const muted = lightSurface ? "#9ca3af" : theme.textDim;
  const emptyCheck = lightSurface ? "#9ca3af" : theme.textDim;
  // Parse body for display
  const lines = (note.body ?? "").split("\n").filter((l: string) => l.trim());
  return (
    <Pressable onPress={onPress} style={{
      backgroundColor: noteBg, borderRadius: 14, padding: 12, marginBottom: 8,
      borderWidth: note.pinned ? 2 : 1, borderColor: note.pinned ? accent : lightSurface ? "#e5e7eb" : theme.borderSoft,
    }}>
      {note.pinned && <Text style={{ color: accent, fontSize: 10, marginBottom: 3 }}>Pinned</Text>}
      <Text style={{ color:primary, fontWeight: "700", fontSize: 13, marginBottom: 4 }} numberOfLines={1}>
        {note.title || "Untitled"}
      </Text>
      {lines.slice(0, 4).map((l: string, i: number) => {
        const isCheck = l.startsWith("[ ] ") || l.startsWith("[x] ");
        const isDone  = l.startsWith("[x] ");
        const isBullet = l.startsWith("- ");
        const text = l.replace(/^\[[ x]\] |^- /, "");
        return (
          <View key={i} style={{ flexDirection:"row", alignItems:"center", gap: 6, marginBottom: 2 }}>
            {isCheck && <Text style={{ color: isDone ? accent : emptyCheck, fontSize: 11 }}>{isDone ? "☑" : "☐"}</Text>}
            {isBullet && <Text style={{ color: accent, fontSize: 11 }}>•</Text>}
            <Text style={{ color: isDone ? muted : secondary,
              fontSize: 11, lineHeight: 16, flex:1,
              textDecorationLine: isDone ? "line-through" : "none" }} numberOfLines={1}>{text}</Text>
          </View>
        );
      })}
      {(note.images ?? []).length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          {(note.images as string[]).map((uri: string, i: number) => (
            <Image key={i} source={{ uri }} style={{ width: 56, height: 56, borderRadius: 8, marginRight: 6 }} resizeMode="cover" />
          ))}
        </ScrollView>
      )}
    </Pressable>
  );
}
