import React, { useState } from "react";
import DraggableFlatList from "react-native-draggable-flatlist";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { fmtShort } from "./helpers";

// ── Draggable Task Row ────────────────────────────────────────────────────────
// ── Task Row — used with DraggableFlatList ────────────────────────────────────
export function TaskRow({ mission, onToggle, onEdit, onSetDue, onDelete,
  selectMode, selected, onSelect, drag, isActive, onDragStart,
}: any) {
  const theme = useSystemTheme();
  const [editing, setEditing] = useState(false);
  const [text, setText]       = useState(mission.title);

  return (
    <View style={{
        marginBottom: 8,
        transform: [{ scale: isActive ? 1.03 : 1 }],
        shadowColor: "#000",
        shadowOpacity: isActive ? 0.35 : 0,
        shadowRadius: isActive ? 14 : 0,
        shadowOffset: { width: 0, height: isActive ? 8 : 0 },
        elevation: isActive ? 10 : 0,
      }}>
        <View style={{
          flexDirection:"row", alignItems:"center", gap: 10,
          paddingVertical: 12, paddingLeft: 6, paddingRight: 10,
          backgroundColor: isActive ? theme.glowSoft : selected ? theme.chipBg : theme.panelSoft,
          borderRadius: 16, borderWidth: 1,
          borderColor: isActive ? theme.glow : selected ? theme.chipBorder : theme.borderSoft,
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
              width: 24, height: 36,
              alignItems: "center", justifyContent: "center",
            }}>
            <Ionicons name="reorder-two" size={18} color={isActive ? theme.glow : theme.textDim} />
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
            <Pressable onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked: mission.done }} accessibilityLabel={mission.title} hitSlop={6} style={{ width:24, height:24, borderRadius:8,
              borderWidth:2, borderColor: mission.done ? theme.success : theme.borderStrong,
              backgroundColor: mission.done ? theme.success : "transparent",
              alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              {mission.done && <Ionicons name="checkmark" size={15} color="#fff" />}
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
                <Text style={{ color: theme.text, fontSize: 15, lineHeight: 21,
                  textDecorationLine: mission.done ? "line-through" : "none" }} numberOfLines={2}>
                  {mission.title}
                </Text>
                {mission.dueAt ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                    <Ionicons name="time-outline" size={12} color={mission.dueAt < Date.now() && !mission.done ? theme.danger : theme.textMuted} />
                    <Text style={{ color: mission.dueAt < Date.now() && !mission.done ? theme.danger : theme.textMuted, fontSize: 12 }}>
                      {fmtShort(mission.dueAt)}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            )}
          </View>

          {/* Actions */}
          {!selectMode && (
            <View style={{ flexDirection:"row", alignItems: "center", gap:2 }}>
              <Pressable onPress={onSetDue} hitSlop={8} style={{ padding:4 }} accessibilityRole="button" accessibilityLabel="Set reminder">
                <Ionicons name={mission.dueAt ? "notifications" : "notifications-outline"} size={17} color={mission.dueAt ? theme.glow : theme.textDim}/>
              </Pressable>
              <Pressable onPress={onDelete} hitSlop={8} style={{ padding:4 }} accessibilityRole="button" accessibilityLabel="Delete task">
                <Ionicons name="trash-outline" size={17} color={theme.textDim}/>
              </Pressable>
            </View>
          )}
        </View>
      </View>
  );
}
