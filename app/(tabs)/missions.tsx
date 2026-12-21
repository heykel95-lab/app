import React, { useEffect, useRef, useState } from "react";
import DraggableFlatList from "react-native-draggable-flatlist";
import {
  Alert, Animated, Image, Keyboard, KeyboardAvoidingView, Modal, Platform,
  Pressable, ScrollView, Share, StyleSheet,
  Text, TextInput, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as MediaLibrary from "expo-media-library/legacy";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { Mission, MissionSection, Note, useGameStore } from "../../stores/game-store";
import { scheduleMissionReminder, cancelMissionReminder } from "../../lib/notifications";
import ScreenHeader from "../../components/ScreenHeader";
import { fonts } from "../../constants/typography";

// ── helpers ───────────────────────────────────────────────────────────────────
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function fmt(d: Date) {
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}
function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fmtShort(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const NOTE_COLORS = [
  "#ffffff", // white
  "#fef9c3", // yellow
  "#dbeafe", // blue
  "#dcfce7", // green
  "#fce7f3", // pink
  "#ede9fe", // purple
  "#ffedd5", // orange
  "#1e293b", // dark slate
  "#1e1a2e", // dark purple
  "#14291a", // dark green
];
const NOTE_ACCENT = [
  "#2563eb", // white → blue
  "#ca8a04", // yellow → amber
  "#1d4ed8", // blue → deep blue
  "#16a34a", // green → emerald
  "#db2777", // pink → rose
  "#7c3aed", // purple → violet
  "#ea580c", // orange → burnt orange
  "#38bdf8", // dark slate → sky
  "#a78bfa", // dark purple → lavender
  "#4ade80", // dark green → lime
];

// ── Mini Calendar ─────────────────────────────────────────────────────────────
function MiniCalendar({ selected, onSelect, markedDates }: {
  selected: Date; onSelect: (d: Date) => void; markedDates: Set<string>;
}) {
  const theme = useSystemTheme();
  const [cursor, setCursor] = useState(() => { const d = new Date(selected); d.setDate(1); return d; });
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const monthName = cursor.toLocaleString("en-GB", { month: "long", year: "numeric" });
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const cells: (number|null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_,i) => i+1)];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number|null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i+7));
  return (
    <View style={{ backgroundColor: theme.panel, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: theme.border, marginBottom: 14, boxShadow: theme.shadow }}>
      <View style={{ flexDirection:"row", alignItems:"center", justifyContent:"space-between", marginBottom: 10 }}>
        <Pressable onPress={() => { const d = new Date(cursor); d.setMonth(d.getMonth()-1); setCursor(d); }} hitSlop={12} accessibilityRole="button" accessibilityLabel="Previous month"
          style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: theme.panelSoft, borderWidth: 1, borderColor: theme.borderSoft }}>
          <Ionicons name="chevron-back" size={17} color={theme.textSoft} />
        </Pressable>
        <Text style={{ color: theme.text, fontFamily: fonts.bold, fontSize: 16 }}>{monthName}</Text>
        <Pressable onPress={() => { const d = new Date(cursor); d.setMonth(d.getMonth()+1); setCursor(d); }} hitSlop={12} accessibilityRole="button" accessibilityLabel="Next month"
          style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: theme.panelSoft, borderWidth: 1, borderColor: theme.borderSoft }}>
          <Ionicons name="chevron-forward" size={17} color={theme.textSoft} />
        </Pressable>
      </View>
      <View style={{ flexDirection:"row", marginBottom: 4 }}>
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
          <Text key={d} style={{ flex:1, textAlign:"center", color: theme.textDim, fontSize: 11, fontFamily: fonts.semibold }}>{d}</Text>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} style={{ flexDirection:"row", marginBottom: 2 }}>
          {week.map((day, di) => {
            if (!day) return <View key={di} style={{ flex:1, height: 40 }}/>;
            const date = new Date(year, month, day);
            const isTdy = sameDay(date, today), isSel = sameDay(date, selected);
            const key = `${year}-${month}-${day}`;
            const hasDot = markedDates.has(key);
            return (
              <Pressable key={di} onPress={() => onSelect(date)} style={{ flex:1, alignItems:"center", justifyContent:"center", height: 40 }}>
                <View style={{ width:34, height:34, borderRadius:17, alignItems:"center", justifyContent:"center",
                  backgroundColor: isSel ? theme.blue : isTdy ? theme.chipBg : "transparent",
                  borderWidth: isTdy && !isSel ? 1.5 : 0, borderColor: theme.cyan }}>
                  <Text style={{ color: isSel ? "#fff" : isTdy ? theme.cyan : theme.text, fontSize: 14, fontWeight: isSel||isTdy ? "700" : "400" }}>{day}</Text>
                </View>
                {hasDot && !isSel && <View style={{ width:4, height:4, borderRadius:2, backgroundColor: theme.cyan, marginTop:1 }}/>}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// ── Draggable Task Row ────────────────────────────────────────────────────────
// ── Task Row — used with DraggableFlatList ────────────────────────────────────
function TaskRow({ mission, onToggle, onEdit, onSetDue, onDelete,
  selectMode, selected, onSelect, drag, isActive, onDragStart,
}: any) {
  const theme = useSystemTheme();
  const [editing, setEditing] = useState(false);
  const [text, setText]       = useState(mission.title);

  return (
    <View style={{
        marginBottom: 4,
        transform: [{ scale: isActive ? 1.03 : 1 }],
        shadowColor: "#000",
        shadowOpacity: isActive ? 0.35 : 0,
        shadowRadius: isActive ? 14 : 0,
        shadowOffset: { width: 0, height: isActive ? 8 : 0 },
        elevation: isActive ? 10 : 0,
      }}>
        <View style={{
          flexDirection:"row", alignItems:"center", gap: 10,
          paddingVertical: 9, paddingHorizontal: 12,
          backgroundColor: isActive ? theme.glowSoft : selected ? theme.chipBg : theme.panelStrong,
          borderRadius: 8, borderWidth: 1, borderLeftWidth: isActive ? 3 : 1,
          borderColor: isActive ? theme.glow : selected ? theme.chipBorder : theme.borderSoft,
          borderLeftColor: isActive || selected ? theme.glow : theme.borderSoft,
          opacity: mission.done && !selectMode ? 0.55 : 1,
        }}>
          {/* Drag handle — long press to drag */}
          <Pressable
            accessibilityLabel="Hold and drag to reorder"
            onLongPress={() => {
              onDragStart?.();
              drag?.();
            }}
            delayLongPress={160}
            hitSlop={8}
            style={{
              width: 28, height: 32, borderRadius: 9,
              alignItems: "center", justifyContent: "center",
              backgroundColor: isActive ? theme.glowSoft : theme.chipBg,
              borderWidth: 1,
              borderColor: isActive ? theme.glow : theme.chipBorder,
            }}>
            <Ionicons name="reorder-three-outline" size={19} color={isActive ? theme.glow : theme.textMuted} />
          </Pressable>

          {/* Checkbox / select */}
          {selectMode ? (
            <Pressable onPress={onSelect} style={{ width:20, height:20, borderRadius:10, borderWidth:2,
              borderColor: selected ? theme.blue : theme.borderStrong,
              backgroundColor: selected ? theme.blue : "transparent",
              alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              {selected && <Text style={{ color:"#fff", fontSize:11, fontWeight: "700" }}>✓</Text>}
            </Pressable>
          ) : (
            <Pressable onPress={onToggle} style={{ width:20, height:20, borderRadius:10,
              borderWidth:2, borderColor: mission.done ? theme.success : theme.blue,
              backgroundColor: mission.done ? theme.success : "transparent",
              alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              {mission.done && <Text style={{ color:"#fff", fontSize:11, fontWeight: "700" }}>✓</Text>}
            </Pressable>
          )}

          {/* Title */}
          <View style={{ flex:1 }}>
            {editing ? (
              <TextInput value={text} onChangeText={setText} autoFocus returnKeyType="done"
                style={{ color: theme.text, fontSize: 14, padding: 0 }}
                onBlur={() => { onEdit(text); setEditing(false); }}
                onSubmitEditing={() => { onEdit(text); setEditing(false); }}/>
            ) : (
              <Pressable onPress={() => selectMode ? onSelect() : null}
                onLongPress={() => {
                  if (!selectMode) setEditing(true);
                }} delayLongPress={500}>
                <Text style={{ color: theme.text, fontSize: 14, lineHeight: 19,
                  textDecorationLine: mission.done ? "line-through" : "none" }} numberOfLines={2}>
                  {mission.title}
                </Text>
                {mission.dueAt ? (
                  <Text style={{ color: mission.dueAt < Date.now() ? theme.danger : theme.cyan, fontSize: 11, marginTop: 1 }}>
                    Reminder {new Date(mission.dueAt).toLocaleDateString("en-GB",{month:"short",day:"numeric"})} {fmtShort(mission.dueAt)}
                  </Text>
                ) : null}
              </Pressable>
            )}
          </View>

          {/* Actions */}
          {!selectMode && (
            <View style={{ flexDirection:"row", alignItems: "center", gap:2 }}>
              <Pressable onPress={onSetDue} hitSlop={8} style={{ padding:4 }} accessibilityRole="button" accessibilityLabel="Set reminder">
                <Ionicons name={mission.dueAt ? "notifications" : "time-outline"} size={16} color={theme.textMuted}/>
              </Pressable>
              <Pressable onPress={onDelete} hitSlop={8} style={{ padding:4 }} accessibilityRole="button" accessibilityLabel="Delete task">
                <Ionicons name="trash-outline" size={16} color={theme.textMuted}/>
              </Pressable>
            </View>
          )}
        </View>
      </View>
  );
}


// ── Section Drop Zone ─────────────────────────────────────────────────────────


// ── Note card (preview) ───────────────────────────────────────────────────────
function NoteCard({ note, onPress }: any) {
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

// ── Photo types ───────────────────────────────────────────────────────────────
type ImgItem = { id: number; uri: string };

// ── Photo Viewer ──────────────────────────────────────────────────────────────
function PhotoViewer({ images, startIndex, onClose, onUpdateImage, onDeleteImage }: {
  images: string[];
  startIndex: number;
  onClose: () => void;
  onUpdateImage: (idx: number, newUri: string) => void;
  onDeleteImage: (idx: number) => void;
}) {
  const [currentIdx, setCurrentIdx] = useState(startIndex);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (images.length === 0) { onClose(); return; }
    if (currentIdx >= images.length) setCurrentIdx(images.length - 1);
  }, [currentIdx, images.length, onClose]);

  const uri = images[currentIdx] ?? images[0];

  async function rotate(deg: 90 | -90) {
    setBusy(true);
    try {
      const result = await ImageManipulator.manipulateAsync(
        uri, [{ rotate: deg }], { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );
      onUpdateImage(currentIdx, result.uri);
    } finally { setBusy(false); }
  }

  async function flip(type: "horizontal" | "vertical") {
    setBusy(true);
    try {
      const result = await ImageManipulator.manipulateAsync(
        uri,
        [{ flip: type === "horizontal" ? ImageManipulator.FlipType.Horizontal : ImageManipulator.FlipType.Vertical }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );
      onUpdateImage(currentIdx, result.uri);
    } finally { setBusy(false); }
  }

  async function download() {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Allow media library access to save photos.");
      return;
    }
    await MediaLibrary.saveToLibraryAsync(uri);
    Alert.alert("Saved", "Photo saved to your camera roll.");
  }

  function deletePhoto() {
    Alert.alert("Remove photo?", "", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => {
        const newLen = images.length - 1;
        onDeleteImage(currentIdx);
        if (newLen === 0) { onClose(); return; }
        setCurrentIdx(prev => Math.min(prev, newLen - 1));
      }},
    ]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <View style={{ flexDirection:"row", alignItems:"center", justifyContent:"space-between",
        paddingTop: 54, paddingHorizontal: 16, paddingBottom: 12 }}>
        <Pressable onPress={onClose} hitSlop={16} accessibilityRole="button" accessibilityLabel="Close">
          <Ionicons name="close" size={28} color="#fff" />
        </Pressable>
        {images.length > 1 && (
          <Text style={{ color:"#aaa", fontWeight:"700" }}>{currentIdx + 1} / {images.length}</Text>
        )}
        <Pressable onPress={deletePhoto} hitSlop={16} accessibilityRole="button" accessibilityLabel="Delete photo">
          <Ionicons name="trash-outline" size={24} color="#ef4444" />
        </Pressable>
      </View>

      <View style={{ flex: 1, alignItems:"center", justifyContent:"center" }}>
        <Image source={{ uri }} style={{ width:"100%", height:"100%" }} resizeMode="contain" />
      </View>

      {images.length > 1 && currentIdx > 0 && (
        <Pressable onPress={() => setCurrentIdx(i => i - 1)} accessibilityRole="button" accessibilityLabel="Previous photo"
          style={{ position:"absolute", left:12, top:"50%", backgroundColor:"rgba(0,0,0,0.55)", borderRadius:22, padding:8 }}>
          <Ionicons name="chevron-back" size={28} color="#fff" />
        </Pressable>
      )}
      {images.length > 1 && currentIdx < images.length - 1 && (
        <Pressable onPress={() => setCurrentIdx(i => i + 1)} accessibilityRole="button" accessibilityLabel="Next photo"
          style={{ position:"absolute", right:12, top:"50%", backgroundColor:"rgba(0,0,0,0.55)", borderRadius:22, padding:8 }}>
          <Ionicons name="chevron-forward" size={28} color="#fff" />
        </Pressable>
      )}

      <View style={{ flexDirection:"row", justifyContent:"space-around", alignItems:"center",
        backgroundColor:"rgba(0,0,0,0.75)", paddingVertical:16, paddingBottom:36 }}>
        {[
          { label:"Rotate L", icon:"refresh-outline" as const, flip: false, onPress: () => rotate(-90), flipX: true },
          { label:"Rotate R", icon:"refresh-outline" as const, flip: false, onPress: () => rotate(90), flipX: false },
          { label:"Flip H", icon:"swap-horizontal-outline" as const, flip: false, onPress: () => flip("horizontal"), flipX: false },
          { label:"Flip V", icon:"swap-vertical-outline" as const, flip: false, onPress: () => flip("vertical"), flipX: false },
          { label:"Save", icon:"download-outline" as const, flip: false, onPress: download, flipX: false },
        ].map(({ label, icon, onPress, flipX }) => (
          <Pressable key={label} onPress={onPress} disabled={busy && label !== "Save"}
            style={{ alignItems:"center", gap:5 }}>
            <Ionicons name={icon} size={26}
              color={busy && label !== "Save" ? "#444" : "#fff"}
              style={flipX ? { transform:[{ scaleX:-1 }] } : undefined} />
            <Text style={{ color: busy && label !== "Save" ? "#444" : "#888", fontSize:10 }}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// ── Note Editor ───────────────────────────────────────────────────────────────
type NoteLineKind = "text" | "bullet" | "check";
type NoteLine = { id: number; kind: NoteLineKind; text: string; done: boolean };
function MixedNoteEditor({ note, onSave, onDelete, onClose }: {
  note?: Note; onSave: (t: string, b: string, c: string, images: string[]) => void;
  onDelete?: () => void; onClose: () => void;
}) {
  const theme = useSystemTheme();
  const [title, setTitle] = useState(note?.title ?? "");
  const [color, setColor] = useState(note?.color ?? "#ffffff");
  const [images, setImages] = useState<ImgItem[]>(() =>
    (note?.images ?? []).map((uri, i) => ({ id: Date.now() + i, uri }))
  );
  const [viewingPhotoIdx, setViewingPhotoIdx] = useState<number | null>(null);
  const accent = NOTE_ACCENT[NOTE_COLORS.indexOf(color)] ?? "#2563eb";
  const adaptiveDefault = color === "#ffffff";
  const appIsLight = (theme.mode as string) === "light";
  const pageBg = adaptiveDefault ? (appIsLight ? "#ffffff" : theme.bg) : color;
  const toolbarBg = adaptiveDefault ? (appIsLight ? "#ffffff" : theme.panelStrong) : color;
  const lightSurface = adaptiveDefault ? appIsLight : color === "#ffffff";
  const pageText = lightSurface ? "#111827" : theme.text;
  const pageMuted = lightSurface ? "#9ca3af" : theme.textDim;
  const pageLine = lightSurface ? "#e5e7eb" : theme.borderSoft;
  const inputRefs = useRef<any[]>([]);
  const [activeLine, setActiveLine] = useState(0);

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Allow photo access to add images to notes.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsMultipleSelection: true,
    });
    if (!result.canceled) {
      setImages(prev => [...prev, ...result.assets.map((a, i) => ({ id: Date.now() + i + Math.random(), uri: a.uri }))]);
    }
  }

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Allow camera access to take photos for notes.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled) {
      setImages(prev => [...prev, { id: Date.now(), uri: result.assets[0].uri }]);
    }
  }

  function updateImage(idx: number, newUri: string) {
    setImages(prev => prev.map((img, i) => i === idx ? { ...img, uri: newUri } : img));
  }

  function deleteImageAtIdx(idx: number) {
    setImages(prev => prev.filter((_, i) => i !== idx));
  }

  function parseLines(body: string): NoteLine[] {
    const source = body ? body.split("\n") : [""];
    return source.map((raw, index) => {
      const done = raw.startsWith("[x] ");
      const check = done || raw.startsWith("[ ] ");
      const bullet = raw.startsWith("- ");
      return {
        id: Date.now() + index,
        kind: check ? "check" : bullet ? "bullet" : "text",
        done,
        text: raw.replace(/^\[[ x]\] |^- /, ""),
      };
    });
  }

  const [lines, setLines] = useState<NoteLine[]>(() => parseLines(note?.body ?? ""));

  function buildBody() {
    return lines
      .map((line) => {
        if (!line.text.trim()) return "";
        if (line.kind === "bullet") return `- ${line.text}`;
        if (line.kind === "check") return `${line.done ? "[x]" : "[ ]"} ${line.text}`;
        return line.text;
      })
      .filter(Boolean)
      .join("\n");
  }

  function updateLine(idx: number, text: string) {
    setLines(prev => prev.map((line, i) => i === idx ? { ...line, text } : line));
  }

  function handleLineTextChange(idx: number, value: string) {
    if (!value.includes("\n")) {
      updateLine(idx, value);
      return;
    }
    const parts = value.split(/\r?\n/);
    setLines(prev => {
      const current = prev[idx];
      const created = parts.slice(1).map((text, offset) => ({
        id: Date.now() + offset,
        kind: current?.kind ?? "text",
        done: false,
        text,
      }));
      const next = prev.map((line, i) => i === idx ? { ...line, text: parts[0] } : line);
      next.splice(idx + 1, 0, ...created);
      setTimeout(() => inputRefs.current[idx + 1]?.focus?.(), 40);
      setActiveLine(idx + 1);
      return next;
    });
  }

  function setLineKind(kind: NoteLineKind) {
    setLines(prev => prev.map((line, i) => {
      if (i !== activeLine) return line;
      const nextKind: NoteLineKind = line.kind === kind ? "text" : kind;
      return { ...line, kind: nextKind, done: nextKind === "check" ? line.done : false };
    }));
  }

  function removeLine(idx: number) {
    if (lines.length === 1) {
      setLines([{ id: Date.now(), kind: "text", text: "", done: false }]);
      return;
    }
    const focusIdx = Math.max(0, idx - 1);
    setLines(prev => prev.filter((_, i) => i !== idx));
    setActiveLine(focusIdx);
    setTimeout(() => inputRefs.current[focusIdx]?.focus?.(), 40);
  }

  function toggleDone(idx: number) {
    setLines(prev => prev.map((line, i) => i === idx ? { ...line, done: !line.done } : line));
  }

  function saveAndClose() {
    const body = buildBody();
    const uris = images.map(img => img.uri);
    if (title.trim() || body.trim() || uris.length > 0) onSave(title.trim(), body, color, uris);
    onClose();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex:1, backgroundColor: pageBg }}>
      <View style={{ flex:1, paddingTop: 52 }}>
        <View style={{ flexDirection:"row", alignItems:"center", paddingHorizontal: 16, marginBottom: 12 }}>
          <Pressable onPress={onClose} hitSlop={16} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="chevron-back" size={28} color={pageText}/>
          </Pressable>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Title"
            placeholderTextColor={pageMuted}
            style={{ color:pageText, fontSize:25, fontWeight: "700", flex:1, paddingHorizontal:10, paddingVertical:0 }}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            style={{ maxWidth: 140, marginRight: 8 }}
            contentContainerStyle={{ flexDirection:"row", alignItems:"center", gap:6 }}>
            {NOTE_COLORS.map((c) => {
              const isLight = ["#ffffff","#fef9c3","#dbeafe","#dcfce7","#fce7f3","#ede9fe","#ffedd5"].includes(c);
              const swatchBg = c === "#ffffff" && !appIsLight ? theme.panelStrong : c;
              const swatchBorder = color === c ? accent : isLight ? (appIsLight ? "#d1d5db" : theme.borderStrong) : "transparent";
              return (
                <Pressable key={c} onPress={() => setColor(c)}
                  style={{ width:22, height:22, borderRadius:11, backgroundColor:swatchBg,
                    borderWidth:color === c ? 2.5 : 1, borderColor:swatchBorder }}/>
              );
            })}
          </ScrollView>
          <Pressable onPress={saveAndClose} hitSlop={12}>
            <Text style={{ color: accent, fontSize: 16, fontWeight: "700" }}>Save</Text>
          </Pressable>
        </View>

        <View style={{ height:1, backgroundColor:pageLine, marginBottom:16 }}/>

        <ScrollView style={{ flex:1, paddingHorizontal:20 }} keyboardShouldPersistTaps="handled">
          {lines.map((line, idx) => (
            <View key={line.id} style={{ flexDirection:"row", alignItems:"flex-start", gap:10, marginBottom:10 }}>
              {line.kind === "check" && (
                <Pressable onPress={() => toggleDone(idx)} accessibilityRole="checkbox" accessibilityLabel="Done"
                  style={{ width:22, height:22, borderRadius:5, borderWidth:2, borderColor:line.done ? accent : pageMuted,
                    backgroundColor:line.done ? accent+"22" : "transparent", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  {line.done && <Ionicons name="checkmark" size={15} color={accent}/>}
                </Pressable>
              )}
              {line.kind === "bullet" && (
                <View style={{ width:7, height:7, borderRadius:3.5, backgroundColor:accent, flexShrink:0, marginTop:9 }}/>
              )}
              {line.kind === "text" && <View style={{ width:22 }}/>}

              <TextInput
                ref={r => { inputRefs.current[idx] = r; }}
                value={line.text}
                onFocus={() => setActiveLine(idx)}
                onChangeText={v => handleLineTextChange(idx, v)}
                placeholder={idx === 0 && lines.every(i => !i.text.trim()) ? "Start writing..." : ""}
                placeholderTextColor={pageMuted}
                multiline
                blurOnSubmit={false}
                onKeyPress={({ nativeEvent }) => {
                  if (nativeEvent.key === "Backspace" && !lines[idx]?.text && lines.length > 1) removeLine(idx);
                }}
                style={{ color:line.done ? pageMuted : pageText, fontSize:15, lineHeight:22, flex:1, padding:0,
                  textDecorationLine:line.done ? "line-through" : "none" }}
              />
            </View>
          ))}
          {images.length > 0 && (
            <View style={{ marginBottom: 16 }}>
              <DraggableFlatList
                horizontal
                data={images}
                keyExtractor={item => String(item.id)}
                onDragEnd={({ data }) => setImages(data)}
                showsHorizontalScrollIndicator={false}
                renderItem={({ item, drag, isActive, getIndex }) => (
                  <Pressable
                    onPress={() => setViewingPhotoIdx(getIndex() ?? 0)}
                    onLongPress={drag}
                    delayLongPress={180}
                    style={{ marginRight: 10,
                      transform:[{ scale: isActive ? 1.06 : 1 }], opacity: isActive ? 0.85 : 1 }}>
                    <Image source={{ uri: item.uri }}
                      style={{ width:90, height:90, borderRadius:10 }} resizeMode="cover" />
                  </Pressable>
                )}
              />
            </View>
          )}
          <View style={{ height:48 }}/>
        </ScrollView>

        <View style={{ borderTopWidth:1, borderTopColor:pageLine, backgroundColor:toolbarBg, paddingHorizontal:16, paddingVertical:10 }}>
          <View style={{ flexDirection:"row", alignItems:"center", justifyContent:"space-between" }}>
            <View style={{ flexDirection:"row", alignItems:"center", gap:12 }}>
              <Pressable onPress={() => setLineKind("check")} accessibilityRole="button" accessibilityLabel="Checkbox line" style={{ width:36, height:36, alignItems:"center", justifyContent:"center", borderRadius:18, backgroundColor:lines[activeLine]?.kind === "check" ? accent+"18" : "transparent" }}>
                <Ionicons name="checkbox-outline" size={24} color={lines[activeLine]?.kind === "check" ? accent : pageText}/>
              </Pressable>
              <Pressable onPress={() => setLineKind("bullet")} accessibilityRole="button" accessibilityLabel="Bullet line" style={{ width:36, height:36, alignItems:"center", justifyContent:"center", borderRadius:18, backgroundColor:lines[activeLine]?.kind === "bullet" ? accent+"18" : "transparent" }}>
                <Ionicons name="list-outline" size={25} color={lines[activeLine]?.kind === "bullet" ? accent : pageText}/>
              </Pressable>
              <Pressable onPress={takePhoto} accessibilityRole="button" accessibilityLabel="Take photo" style={{ width:36, height:36, alignItems:"center", justifyContent:"center", borderRadius:18 }}>
                <Ionicons name="camera-outline" size={24} color={pageText}/>
              </Pressable>
              <Pressable onPress={pickImage} accessibilityRole="button" accessibilityLabel="Add photo from gallery" style={{ width:36, height:36, alignItems:"center", justifyContent:"center", borderRadius:18 }}>
                <Ionicons name="image-outline" size={24} color={pageText}/>
              </Pressable>
            </View>
          </View>
        </View>

        {onDelete && (
          <Pressable onPress={() => Alert.alert("Delete note?","", [
            { text:"Cancel", style:"cancel" },
            { text:"Delete", style:"destructive", onPress: () => { onDelete(); onClose(); } },
          ])} style={{ paddingVertical:12, alignItems:"center" }}>
            <Text style={{ color:"#ef4444", fontWeight:"700" }}>Delete note</Text>
          </Pressable>
        )}
      </View>

      <Modal visible={viewingPhotoIdx !== null} animationType="fade" statusBarTranslucent onRequestClose={() => setViewingPhotoIdx(null)}>
        {viewingPhotoIdx !== null && (
          <PhotoViewer
            images={images.map(img => img.uri)}
            startIndex={viewingPhotoIdx}
            onClose={() => setViewingPhotoIdx(null)}
            onUpdateImage={updateImage}
            onDeleteImage={deleteImageAtIdx}
          />
        )}
      </Modal>
    </KeyboardAvoidingView>
  );
}

function DuePicker({ initial, onSave, onCancel }: {
  initial?: number | null; onSave: (ts: number|null) => void; onCancel: () => void;
}) {
  const theme = useSystemTheme();
  const init = initial ? new Date(initial) : new Date(Date.now() + 3600000);
  const [hour, setHour] = useState(init.getHours());
  const [min, setMin]   = useState(Math.round(init.getMinutes()/5)*5 % 60);
  const [off, setOff]   = useState(() => {
    if (!initial) return 0;
    const d = new Date(initial); d.setHours(0,0,0,0);
    const t = new Date(); t.setHours(0,0,0,0);
    return Math.round((d.getTime()-t.getTime())/86400000);
  });
  const DAYS = [["Today",0],["In 2 days",2],["In 3 days",3],["Next week",7]] as [string,number][];
  function buildTs() { const d = new Date(); d.setDate(d.getDate()+off); d.setHours(hour,min,0,0); return d.getTime(); }
  return (
    <View style={{ backgroundColor: theme.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 48, borderTopWidth: 1, borderColor: theme.borderStrong }}>
      <View style={{ width:40, height:4, borderRadius:2, backgroundColor: theme.borderStrong, alignSelf:"center", marginBottom:20 }}/>
      <Text style={{ color: theme.text, fontSize: 20, fontWeight: "700", marginBottom:16 }}>Set reminder</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom:16 }}>
        {DAYS.map(([label, d]) => (
          <Pressable key={d} onPress={() => setOff(d)} style={{ marginRight:8, paddingHorizontal:14, paddingVertical:9, borderRadius:999,
            backgroundColor: off===d ? theme.blue : theme.chipBg, borderWidth:1, borderColor: off===d ? theme.blue : theme.chipBorder }}>
            <Text style={{ color: off===d ? "#fff" : theme.text, fontWeight:"700" }}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection:"row", gap:12, marginBottom:20 }}>
        <ScrollView style={{ flex:1, height:120, backgroundColor: theme.panelStrong, borderRadius:12 }}>
          {Array.from({length:24},(_,h) => (
            <Pressable key={h} onPress={() => setHour(h)} style={{ paddingVertical:10, alignItems:"center", backgroundColor: hour===h ? theme.blue+"44" : "transparent" }}>
              <Text style={{ color: hour===h ? theme.cyan : theme.text, fontWeight: hour===h?"800":"400", fontSize:15 }}>{h.toString().padStart(2,"0")}:00</Text>
            </Pressable>
          ))}
        </ScrollView>
        <ScrollView style={{ flex:1, height:120, backgroundColor: theme.panelStrong, borderRadius:12 }}>
          {[0,5,10,15,20,25,30,35,40,45,50,55].map(m => (
            <Pressable key={m} onPress={() => setMin(m)} style={{ paddingVertical:10, alignItems:"center", backgroundColor: min===m ? theme.blue+"44" : "transparent" }}>
              <Text style={{ color: min===m ? theme.cyan : theme.text, fontWeight: min===m?"800":"400", fontSize:15 }}>:{m.toString().padStart(2,"0")}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View style={{ flexDirection:"row", gap:10 }}>
        {initial && <Pressable onPress={() => onSave(null)} style={{ flex:1, paddingVertical:13, borderRadius:14, alignItems:"center", backgroundColor: theme.danger+"22", borderWidth:1, borderColor: theme.danger }}>
          <Text style={{ color: theme.danger, fontWeight: "700" }}>Remove</Text>
        </Pressable>}
        <Pressable onPress={onCancel} style={{ flex:1, paddingVertical:13, borderRadius:14, alignItems:"center", backgroundColor: theme.chipBg }}>
          <Text style={{ color: theme.textMuted, fontWeight:"700" }}>Cancel</Text>
        </Pressable>
        <Pressable onPress={() => onSave(buildTs())} style={{ flex:2, paddingVertical:13, borderRadius:14, alignItems:"center", backgroundColor: theme.blue }}>
          <Text style={{ color:"#fff", fontWeight: "700" }}>Set reminder</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ── MAIN SCREEN ───────────────────────────────────────────────────────────────
export default function MissionsScreen() {
  const theme = useSystemTheme();
  const s = styles(theme);
  const store = useGameStore();
  const missions        = (store.missions ?? []) as Mission[];
  const notes           = (store.notes ?? []) as Note[];
  const auraLevel       = store.auraLevel ?? 0;
  const dailyChallenges = store.dailyChallenges ?? [];
  const goals           = store.goals ?? [];
  const addMission: (t:string,s?:MissionSection,c?:string,d?:number|null,n?:string)=>void = store.addMission;
  const updateMission: (id:number,t:string)=>void = store.updateMission;
  const deleteMission: (id:number)=>void = store.deleteMission;
  const toggleMission: (id:number)=>void = store.toggleMission;
  const rolloverMissionSections: ()=>void = store.rolloverMissionSections;
  const setMissionDue = store.setMissionDue ?? ((_id:number,_ts:number|null)=>{});
  const addNote       = store.addNote       ?? ((_t:string,_b:string,_c:string,_d?:string,_imgs?:string[])=>{});
  const updateNote    = store.updateNote    ?? ((_id:number,_t:string,_b:string,_c?:string,_d?:string,_imgs?:string[])=>{});
  const deleteNote    = store.deleteNote    ?? ((_id:number)=>{});

  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [showDuePicker, setShowDuePicker] = useState<number|null>(null);
  const [showNoteId, setShowNoteId]       = useState<number|"new"|null>(null);
  const [selectedIds, setSelectedIds]     = useState<Set<number>>(new Set());
  const [selectMode, setSelectMode]       = useState(false);
  const [draggingSection, setDraggingSection] = useState<MissionSection | null>(null);



  // Aura toast
  const prevAura = useRef(auraLevel);
  const toastSlide = useRef(new Animated.Value(-80)).current;
  const toastFade  = useRef(new Animated.Value(0)).current;
  const [showAuraToast, setShowAuraToast] = useState(false);
  const AURA_COLORS = ["#4a6080","#38bdf8","#4ade80","#facc15","#f97316","#a78bfa"];
  const AURA_NAMES  = ["Dormant","Awakened","Charged","Golden","Blazing","Transcendent"];

  useEffect(() => { rolloverMissionSections(); }, [rolloverMissionSections]);
  useEffect(() => {
    if (auraLevel > prevAura.current) {
      toastSlide.setValue(-80); toastFade.setValue(0); setShowAuraToast(true);
      Animated.sequence([
        Animated.parallel([
          Animated.spring(toastSlide, { toValue:0, useNativeDriver:true, damping:14, stiffness:200 }),
          Animated.timing(toastFade,  { toValue:1, duration:300, useNativeDriver:true }),
        ]),
        Animated.delay(2200),
        Animated.timing(toastFade, { toValue:0, duration:400, useNativeDriver:true }),
      ]).start(() => setShowAuraToast(false));
    }
    prevAura.current = auraLevel;
  }, [auraLevel, toastFade, toastSlide]);

  // Select helpers
  function toggleSelect(id:number) {
    setSelectedIds(prev => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
  }
  function exitSelect() { setSelectMode(false); setSelectedIds(new Set()); }
  function deleteSelected() {
    Alert.alert(`Delete ${selectedIds.size} task${selectedIds.size>1?"s":""}?`, "", [
      { text:"Cancel", style:"cancel" },
      { text:"Delete", style:"destructive", onPress: () => { selectedIds.forEach(id=>deleteMission(id)); exitSelect(); } },
    ]);
  }

  // Calendar markers
  const markedDates = new Set<string>();
  missions.forEach(m => {
    const mark = (d: Date) => markedDates.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
    if (m.dueAt) mark(new Date(m.dueAt));
    if (m.section === "today")    { mark(new Date()); }
  });
  notes.forEach((note) => {
    const sourceDate = note.dateKey ? new Date(`${note.dateKey}T00:00:00`) : new Date(note.createdAt);
    markedDates.add(`${sourceDate.getFullYear()}-${sourceDate.getMonth()}-${sourceDate.getDate()}`);
  });

  const today    = new Date(); today.setHours(0,0,0,0);
  const selNorm  = new Date(selectedDay); selNorm.setHours(0,0,0,0);
  const selectedDayKey = dayKey(selectedDay);
  const daySection: MissionSection|null =
    selNorm.getTime() === today.getTime() ? "today" : null;

  // Day panel missions
  const dayMissions = missions.filter(m => {
    if (m.dueAt && sameDay(new Date(m.dueAt), selectedDay)) return true;
    if (daySection === "today"    && m.section === "today"    && !m.dueAt) return true;
    return false;
  });

  const unscheduled  = missions.filter(m => (m.section==="planned" || m.section==="tomorrow") && !m.dueAt);

  async function handleSetDue(id:number, ts:number|null) {
    const m = missions.find(x=>x.id===id);
    if (m?.notificationId) await cancelMissionReminder(m.notificationId).catch(()=>{});
    let nid: string|null = null;
    if (ts) nid = await scheduleMissionReminder({ missionId:id, title: m?.title??"", dueAt:ts });
    setMissionDue(id, ts, nid);
    setShowDuePicker(null);
  }

  // Inline quick-add: just press Enter in any input
  const [dayDraft, setDayDraft]     = useState("");
  const [inboxDraft, setInboxDraft] = useState("");

  function addDay() {
    const text = dayDraft.trim(); if (!text) return;
    const sec: MissionSection = daySection ?? "planned";
    const dueAt = !daySection ? (() => { const d = new Date(selectedDay); d.setHours(9,0,0,0); return d.getTime(); })() : null;
    addMission(text, sec, "blue", dueAt);
    setDayDraft(""); Keyboard.dismiss();
  }
  function addInbox() {
    const text = inboxDraft.trim(); if (!text) return;
    addMission(text, "planned"); setInboxDraft(""); Keyboard.dismiss();
  }

  function shareProgress() {
    const t = missions.filter(m=>m.section==="today");
    Share.share({ message: [
      "Questwell — My Progress",
      "\nToday's Tasks:",
      t.map(m=>`${m.done?"✓":"○"} ${m.title}`).join("\n")||"None",
      "\nChallenges:",
      dailyChallenges.map(c=>`${c.done?"✓":"○"} ${c.title}`).join("\n")||"None",
      "\nLife Goals:",
      goals.filter(g=>!g.terminatedAt).map(g=>`• ${g.title}`).join("\n")||"None",
      "\nShared from Questwell",
    ].join("\n") });
  }

  const dayNotes = [...(notes ?? [])]
    .filter((note) => (note.dateKey ?? dayKey(new Date(note.createdAt))) === selectedDayKey)
    .sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0) || b.updatedAt - a.updatedAt);
  // Reset visible IDs each render — TaskRowProps will re-populate
  function taskProps(m: Mission) {
    return {
      mission: m,
      onToggle: () => toggleMission(m.id),
      onEdit:   (t: string) => updateMission(m.id, t),
      onSetDue: () => setShowDuePicker(m.id),
      onDelete: () => Alert.alert("Delete task?","", [
        {text:"Cancel",style:"cancel"},
        {text:"Delete",style:"destructive",onPress:()=>deleteMission(m.id)},
      ]),
      selectMode,
      selected: selectedIds.has(m.id),
      onSelect: () => { if (!selectMode) setSelectMode(true); toggleSelect(m.id); },
    };
  }

  type TaskBoardItem =
    | { kind: "section"; id: string; bucket: "day" | "planned" }
    | { kind: "input"; id: string; bucket: "day" | "planned" }
    | { kind: "empty"; id: string; bucket: "day" | "planned" }
    | { kind: "task"; id: string; bucket: "day" | "planned"; mission: Mission };

  const taskBoardData: TaskBoardItem[] = [
    { kind: "section", id: "day-section", bucket: "day" },
    { kind: "input", id: "day-input", bucket: "day" },
    ...dayMissions.map((mission) => ({ kind: "task" as const, id: `task-${mission.id}`, bucket: "day" as const, mission })),
    ...(dayMissions.length === 0 && !dayDraft ? [{ kind: "empty" as const, id: "day-empty", bucket: "day" as const }] : []),
    { kind: "section", id: "planned-section", bucket: "planned" },
    { kind: "input", id: "planned-input", bucket: "planned" },
    ...unscheduled.map((mission) => ({ kind: "task" as const, id: `task-${mission.id}`, bucket: "planned" as const, mission })),
  ];

  function dueForSelectedDay() {
    if (daySection) return null;
    const d = new Date(selectedDay);
    d.setHours(9,0,0,0);
    return d.getTime();
  }

  function handleTaskBoardDrop(data: TaskBoardItem[]) {
    const movedIds = new Set<number>();
    const ordered: Mission[] = [];
    let bucket: "day" | "planned" = "day";
    const selectedDueAt = dueForSelectedDay();

    data.forEach((item) => {
      if (item.kind === "section") {
        bucket = item.bucket;
        return;
      }
      if (item.kind !== "task") return;
      movedIds.add(item.mission.id);
      if (bucket === "planned") {
        ordered.push({ ...item.mission, section: "planned", dueAt: null, done: false, completedAt: null });
        return;
      }
      ordered.push({
        ...item.mission,
        section: daySection ?? "planned",
        dueAt: selectedDueAt,
      });
    });

    const others = missions.filter((mission) => !movedIds.has(mission.id));
    store.setMissionsOrder([...ordered, ...others]);
    setDraggingSection(null);
  }

  function renderTaskBoardItem({ item, drag, isActive }: any) {
    if (item.kind === "section") {
      const isDay = item.bucket === "day";
      const count = isDay ? dayMissions.length : unscheduled.length;
      return (
        <View style={[s.sectionHeaderRow, !isDay && s.boardDivider]}>
          <View>
            <Text style={isDay ? s.dayTitle : s.sectionLabel}>{isDay ? fmt(selectedDay) : "Unscheduled"}</Text>
            <Text style={s.sectionMeta}>{isDay ? `${count} task${count === 1 ? "" : "s"} for this day` : draggingSection ? "Drop below this line to unschedule" : "No date attached"}</Text>
          </View>
          <View style={[s.countBadge, isDay && daySection && s.todayBadge]}>
            <Text style={[s.countBadgeText, isDay && daySection && s.todayBadgeText]}>{isDay && daySection ? "Today" : count}</Text>
          </View>
        </View>
      );
    }

    if (item.kind === "input") {
      const isDay = item.bucket === "day";
      return (
        <TextInput
          value={isDay ? dayDraft : inboxDraft}
          onChangeText={isDay ? setDayDraft : setInboxDraft}
          placeholder={isDay ? "New task..." : "New unscheduled task..."}
          placeholderTextColor={theme.textDim}
          style={s.inlineInput}
          onSubmitEditing={isDay ? addDay : addInbox}
          returnKeyType="done"
          blurOnSubmit={false}
        />
      );
    }

    if (item.kind === "empty") {
      return (
        <Text style={{color:theme.textDim,fontSize:13,textAlign:"center",paddingVertical:6}}>
          No tasks for this day
        </Text>
      );
    }

    const listSection: MissionSection = item.bucket === "day" ? (daySection ?? "planned") : "planned";
    return (
      <TaskRow
        {...taskProps(item.mission)}
        drag={drag}
        isActive={isActive}
        onDragStart={() => setDraggingSection(listSection)}
      />
    );
  }


  return (
    <View style={s.screen}>


      {showAuraToast && (
        <Animated.View style={[s.auraToast, { opacity:toastFade, transform:[{translateY:toastSlide}],
          backgroundColor: AURA_COLORS[Math.min(auraLevel,5)]+"22", borderColor: AURA_COLORS[Math.min(auraLevel,5)] }]}>
          <Ionicons name="sparkles-outline" size={20} color={AURA_COLORS[Math.min(auraLevel,5)]}/>
          <View><Text style={{color:AURA_COLORS[Math.min(auraLevel,5)],fontWeight: "700",fontSize:14}}>AURA LEVEL {auraLevel}!</Text>
            <Text style={{color:"#fff",fontSize:12,opacity:0.8}}>{AURA_NAMES[Math.min(auraLevel,5)]} Unlocked</Text></View>
        </Animated.View>
      )}



      <ScrollView style={s.scroll} contentContainerStyle={s.container}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}
>

        {/* Select toolbar */}
        {selectMode && (
          <View style={{ flexDirection:"row", alignItems:"center", justifyContent:"space-between",
            backgroundColor: theme.panelStrong, borderRadius:14, padding:10, marginBottom:10, borderWidth:1, borderColor:theme.cyan }}>
            <Pressable onPress={exitSelect}><Text style={{color:theme.textMuted,fontWeight:"700"}}>✕ Cancel</Text></Pressable>
            <Text style={{color:theme.cyan,fontWeight: "700"}}>{selectedIds.size} selected</Text>
            <Pressable onPress={deleteSelected} style={{backgroundColor:theme.danger,borderRadius:10,paddingHorizontal:14,paddingVertical:7}}>
              <Text style={{color:"#fff",fontWeight: "700"}}>Delete</Text>
            </Pressable>
          </View>
        )}

        {draggingSection && (
          <View style={s.dragHint}>
            <Ionicons name="reorder-three-outline" size={17} color={theme.cyan}/>
            <Text style={s.dragHintText}>
              Drag a task above or below the Unscheduled divider to move it between sections.
            </Text>
          </View>
        )}

        <ScreenHeader subtitle="Tasks" caption="Plan your days, one list at a time" right={
          <Pressable onPress={shareProgress} style={s.shareBtn} accessibilityRole="button" accessibilityLabel="Share your progress">
            <Ionicons name="share-social-outline" size={18} color={theme.glow} />
            <Text style={s.shareText}>Share</Text>
          </Pressable>
        }/>

        <MiniCalendar selected={selectedDay} onSelect={setSelectedDay} markedDates={markedDates}/>

        <View style={s.dayPanel}>
          <DraggableFlatList
            data={taskBoardData}
            keyExtractor={item => item.id}
            onDragEnd={({ data }) => handleTaskBoardDrop(data as TaskBoardItem[])}
            renderItem={renderTaskBoardItem}
            scrollEnabled={false}
          />
        </View>

        <View style={s.sectionCard}>
          <View style={s.sectionHeaderRow}>
            <View>
              <Text style={s.sectionLabel}>Notes</Text>
              <Text style={s.sectionMeta}>{fmt(selectedDay)}</Text>
            </View>
            <Pressable onPress={()=>setShowNoteId("new")} style={s.noteAddBtn}>
              <Ionicons name="add" size={16} color="#fff"/>
              <Text style={s.noteAddText}>Note</Text>
            </Pressable>
          </View>
          {dayNotes.length === 0 ? (
            <Text style={s.emptyNoteText}>No note for this day yet.</Text>
          ) : dayNotes.map(n => <NoteCard key={n.id} note={n as Note} onPress={()=>setShowNoteId(n.id)}/>)}
        </View>



        <View style={{height:50}}/>
      </ScrollView>

      <Modal visible={showDuePicker!==null} transparent animationType="slide" onRequestClose={()=>setShowDuePicker(null)}>
        <Pressable style={{flex:1,backgroundColor:"rgba(0,0,0,0.5)"}} onPress={()=>setShowDuePicker(null)}/>
        {showDuePicker!==null && <DuePicker initial={missions.find(m=>m.id===showDuePicker)?.dueAt}
          onSave={ts=>handleSetDue(showDuePicker,ts)} onCancel={()=>setShowDuePicker(null)}/>}
      </Modal>

      <Modal visible={showNoteId!==null} animationType="slide" onRequestClose={()=>setShowNoteId(null)}>
        {showNoteId==="new"
          ? <MixedNoteEditor onSave={(t,b,c,imgs)=>addNote(t,b,c,selectedDayKey,imgs)} onClose={()=>setShowNoteId(null)}/>
          : (() => { const note = notes.find(n=>n.id===showNoteId);
              return note ? <MixedNoteEditor note={note} onSave={(t,b,c,imgs)=>updateNote(note.id,t,b,c,note.dateKey ?? selectedDayKey,imgs)}
                onDelete={()=>deleteNote(note.id)} onClose={()=>setShowNoteId(null)}/> : null; })()}
      </Modal>
    </View>
  );
}

const styles = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex:1, backgroundColor: theme.bg },
  scroll: { flex:1 },
  container: { padding:20, paddingBottom:100, width:"100%", maxWidth:640, alignSelf:"center" },
  shareBtn: { flexDirection:"row", alignItems:"center", gap:6, paddingHorizontal:14, paddingVertical:9, borderRadius:999, borderWidth:1, borderColor: theme.chipBorder, backgroundColor: theme.chipBg },
  shareText: { color: theme.glow, fontFamily: fonts.semibold, fontSize: 14 },
  auraToast: { position:"absolute", top:56, left:16, right:16, zIndex:999, borderRadius:8, borderWidth:1,
    paddingHorizontal:16, paddingVertical:10, flexDirection:"row", alignItems:"center", gap:10 },
  dragHint: { flexDirection:"row", alignItems:"center", gap:8, backgroundColor: theme.chipBg, borderRadius:12, paddingHorizontal:12, paddingVertical:10, marginBottom:10, borderWidth:1, borderColor: theme.chipBorder },
  dragHintText: { color: theme.textMuted, flex:1, fontSize:11, lineHeight:16, fontWeight:"700" },
  dayPanel: { borderRadius:24, padding:18, marginBottom:14, borderWidth:1,
    borderColor: theme.border, boxShadow: theme.shadow,
    backgroundColor: theme.panel },
  dayTitle: { fontSize:18, fontFamily: fonts.bold, letterSpacing:-0.2, color: theme.text },
  section: { marginBottom:12 },
  sectionCard: { borderRadius:24, padding:18, marginBottom:14, borderWidth:1, borderColor: theme.border, backgroundColor: theme.panel, boxShadow: theme.shadow },
  sectionHeaderRow: { flexDirection:"row", justifyContent:"space-between", alignItems:"center", marginBottom:10, gap:12 },
  boardDivider: { marginTop:14, paddingTop:14, borderTopWidth:1, borderTopColor:theme.borderSoft },
  sectionLabel: { fontSize:18, fontFamily: fonts.bold, letterSpacing:-0.2, color: theme.text },
  sectionMeta: { color: theme.textMuted, fontSize:13, marginTop:3 },
  countBadge: { minWidth:34, height:28, borderRadius:999, paddingHorizontal:10, alignItems:"center", justifyContent:"center", backgroundColor:theme.chipBg, borderWidth:1, borderColor:theme.chipBorder },
  countBadgeText: { color:theme.textMuted, fontWeight: "700", fontSize:11 },
  todayBadge: { backgroundColor: theme.blue, borderColor: theme.blue },
  todayBadgeText: { color:"#fff" },
  noteAddBtn: { flexDirection:"row", alignItems:"center", gap:4, backgroundColor:theme.blue, borderRadius:999, paddingHorizontal:12, paddingVertical:8 },
  noteAddText: { color:"#fff", fontFamily: fonts.bold, fontSize:13 },
  emptyNoteText: { color: theme.textDim, fontSize: 13, textAlign: "center", paddingVertical: 10 },
  inlineInput: {
    borderWidth: 1, borderColor: theme.border, borderRadius: 14,
    color: theme.text, fontSize: 15,
    paddingVertical: 12, paddingHorizontal: 14,
    marginBottom: 10,
    backgroundColor: theme.panelStrong,
  },
});
