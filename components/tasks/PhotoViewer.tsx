import React, { useEffect, useState } from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImageManipulator from "expo-image-manipulator";
import * as MediaLibrary from "expo-media-library/legacy";

// ── Photo types ───────────────────────────────────────────────────────────────
export type ImgItem = { id: number; uri: string };

// ── Photo Viewer ──────────────────────────────────────────────────────────────
export function PhotoViewer({ images, startIndex, onClose, onUpdateImage, onDeleteImage }: {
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
