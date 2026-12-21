import React, { useRef, useState } from "react";
import DraggableFlatList from "react-native-draggable-flatlist";
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { Note } from "../../stores/game-store";
import { NOTE_COLORS, NOTE_ACCENT } from "./helpers";
import { PhotoViewer, type ImgItem } from "./PhotoViewer";

// ── Note Editor ───────────────────────────────────────────────────────────────
export type NoteLineKind = "text" | "bullet" | "check";
export type NoteLine = { id: number; kind: NoteLineKind; text: string; done: boolean };
export function MixedNoteEditor({ note, onSave, onDelete, onClose }: {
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
