import React, { useEffect, useRef, useState } from "react";
import DraggableFlatList, { ScaleDecorator, RenderItemParams } from "react-native-draggable-flatlist";
import {
  Alert, Animated, Dimensions, Keyboard, Modal,
  Pressable, ScrollView, Share, StyleSheet,
  Text, TextInput, Vibration, View,
} from "react-native";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { Mission, MissionSection, Note, useGameStore } from "../../stores/game-store";
import { scheduleMissionReminder, cancelMissionReminder } from "../../lib/notifications";

// ── helpers ───────────────────────────────────────────────────────────────────
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function fmt(d: Date) {
  return d.toLocaleDateString("default", { weekday: "long", day: "numeric", month: "long" });
}
function fmtShort(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const NOTE_COLORS = ["#1e293b","#14291a","#1e1029","#1a1a0e","#1a0e0e","#0e1a1a"];
const NOTE_ACCENT = ["#38bdf8","#4ade80","#a78bfa","#facc15","#f87171","#67e8f9"];

// ── Mini Calendar ─────────────────────────────────────────────────────────────
function MiniCalendar({ selected, onSelect, markedDates }: {
  selected: Date; onSelect: (d: Date) => void; markedDates: Set<string>;
}) {
  const theme = useSystemTheme();
  const [cursor, setCursor] = useState(() => { const d = new Date(selected); d.setDate(1); return d; });
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const monthName = cursor.toLocaleString("default", { month: "long", year: "numeric" });
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const cells: (number|null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_,i) => i+1)];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number|null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i+7));
  return (
    <View style={{ backgroundColor: theme.panel, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: theme.borderStrong, marginBottom: 10 }}>
      <View style={{ flexDirection:"row", alignItems:"center", justifyContent:"space-between", marginBottom: 10 }}>
        <Pressable onPress={() => { const d = new Date(cursor); d.setMonth(d.getMonth()-1); setCursor(d); }} hitSlop={16}>
          <Text style={{ color: theme.cyan, fontSize: 22, fontWeight: "700" }}>‹</Text>
        </Pressable>
        <Text style={{ color: theme.text, fontWeight: "900", fontSize: 14 }}>{monthName}</Text>
        <Pressable onPress={() => { const d = new Date(cursor); d.setMonth(d.getMonth()+1); setCursor(d); }} hitSlop={16}>
          <Text style={{ color: theme.cyan, fontSize: 22, fontWeight: "700" }}>›</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection:"row", marginBottom: 4 }}>
        {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => (
          <Text key={d} style={{ flex:1, textAlign:"center", color: theme.textDim, fontSize: 10, fontWeight: "800" }}>{d}</Text>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} style={{ flexDirection:"row", marginBottom: 2 }}>
          {week.map((day, di) => {
            if (!day) return <View key={di} style={{ flex:1, height: 32 }}/>;
            const date = new Date(year, month, day);
            const isTdy = sameDay(date, today), isSel = sameDay(date, selected);
            const key = `${year}-${month}-${day}`;
            const hasDot = markedDates.has(key);
            return (
              <Pressable key={di} onPress={() => onSelect(date)} style={{ flex:1, alignItems:"center", justifyContent:"center", height: 32 }}>
                <View style={{ width:28, height:28, borderRadius:14, alignItems:"center", justifyContent:"center",
                  backgroundColor: isSel ? theme.blue : isTdy ? theme.chipBg : "transparent",
                  borderWidth: isTdy && !isSel ? 1.5 : 0, borderColor: theme.cyan }}>
                  <Text style={{ color: isSel ? "#fff" : isTdy ? theme.cyan : theme.text, fontSize: 12, fontWeight: isSel||isTdy ? "800" : "400" }}>{day}</Text>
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
const SECTION_LABELS: Record<MissionSection, string> = { today: "⚡ Today", tomorrow: "🌅 Tomorrow", planned: "📥 Unscheduled" };



// ── Task Row — used with DraggableFlatList ────────────────────────────────────
function TaskRow({ mission, onToggle, onEdit, onSetDue, onDelete,
  selectMode, selected, onSelect, showDate, onMove, drag, isActive,
}: any) {
  const theme = useSystemTheme();
  const [editing, setEditing] = useState(false);
  const [text, setText]       = useState(mission.title);

  return (
    <ScaleDecorator activeScale={1.03}>
      <View style={{
        marginBottom: 4,
        shadowColor: isActive ? "#000" : "transparent",
        shadowOpacity: isActive ? 0.3 : 0,
        shadowRadius: isActive ? 12 : 0,
        shadowOffset: { width: 0, height: isActive ? 6 : 0 },
        elevation: isActive ? 8 : 0,
      }}>
        <View style={{
          flexDirection:"row", alignItems:"center", gap: 10,
          paddingVertical: 9, paddingHorizontal: 12,
          backgroundColor: isActive ? theme.blue+"33" : selected ? theme.blue+"22" : theme.panelStrong,
          borderRadius: 12, borderWidth: 1.5,
          borderColor: isActive ? theme.cyan : selected ? theme.blue : theme.borderSoft,
          opacity: mission.done && !selectMode ? 0.55 : 1,
        }}>
          {/* Drag handle — long press to drag */}
          <Pressable
            onLongPress={drag}
            delayLongPress={200}
            hitSlop={8}
            style={{ paddingHorizontal: 4, paddingVertical: 6 }}>
            <Text style={{ color: isActive ? theme.cyan : theme.textDim, fontSize: 16 }}>⠿</Text>
          </Pressable>

          {/* Checkbox / select */}
          {selectMode ? (
            <Pressable onPress={onSelect} style={{ width:20, height:20, borderRadius:10, borderWidth:2,
              borderColor: selected ? theme.blue : theme.borderStrong,
              backgroundColor: selected ? theme.blue : "transparent",
              alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              {selected && <Text style={{ color:"#fff", fontSize:11, fontWeight:"900" }}>✓</Text>}
            </Pressable>
          ) : (
            <Pressable onPress={onToggle} style={{ width:20, height:20, borderRadius:10,
              borderWidth:2, borderColor: mission.done ? theme.success : theme.blue,
              backgroundColor: mission.done ? theme.success : "transparent",
              alignItems:"center", justifyContent:"center", flexShrink:0 }}>
              {mission.done && <Text style={{ color:"#fff", fontSize:11, fontWeight:"900" }}>✓</Text>}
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
                onLongPress={() => !selectMode && setEditing(true)} delayLongPress={600}>
                <Text style={{ color: theme.text, fontSize: 14, lineHeight: 19,
                  textDecorationLine: mission.done ? "line-through" : "none" }} numberOfLines={2}>
                  {mission.title}
                </Text>
                {mission.dueAt ? (
                  <Text style={{ color: mission.dueAt < Date.now() ? theme.danger : theme.cyan, fontSize: 11, marginTop: 1 }}>
                    🔔 {new Date(mission.dueAt).toLocaleDateString([],{month:"short",day:"numeric"})} {fmtShort(mission.dueAt)}
                  </Text>
                ) : null}
              </Pressable>
            )}
          </View>

          {/* Actions */}
          {!selectMode && (
            <View style={{ flexDirection:"row", gap:2 }}>
              <Pressable onPress={onSetDue} hitSlop={8} style={{ padding:4 }}>
                <Text style={{ fontSize:13 }}>{mission.dueAt ? "🔔" : "⏰"}</Text>
              </Pressable>
              <Pressable onPress={onDelete} hitSlop={8} style={{ padding:4 }}>
                <Text style={{ fontSize:13 }}>🗑</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </ScaleDecorator>
  );
}


// ── Section Drop Zone ─────────────────────────────────────────────────────────


// ── Note card (preview) ───────────────────────────────────────────────────────
function NoteCard({ note, onPress }: any) {
  const accent = NOTE_ACCENT[NOTE_COLORS.indexOf(note.color)] ?? "#38bdf8";
  // Parse body for display
  const lines = (note.body ?? "").split("\n").filter((l: string) => l.trim());
  return (
    <Pressable onPress={onPress} style={{
      backgroundColor: note.color, borderRadius: 14, padding: 12, marginBottom: 8,
      borderWidth: note.pinned ? 2 : 0, borderColor: accent,
    }}>
      {note.pinned && <Text style={{ color: accent, fontSize: 10, marginBottom: 3 }}>📌 Pinned</Text>}
      <Text style={{ color:"#fff", fontWeight:"800", fontSize: 13, marginBottom: 4 }} numberOfLines={1}>
        {note.title || "Untitled"}
      </Text>
      {lines.slice(0, 4).map((l: string, i: number) => {
        const isCheck = l.startsWith("[ ] ") || l.startsWith("[x] ");
        const isDone  = l.startsWith("[x] ");
        const isBullet = l.startsWith("- ");
        const text = l.replace(/^\[[ x]\] |^- /, "");
        return (
          <View key={i} style={{ flexDirection:"row", alignItems:"center", gap: 6, marginBottom: 2 }}>
            {isCheck && <Text style={{ color: isDone ? accent : "rgba(255,255,255,0.4)", fontSize: 11 }}>{isDone ? "☑" : "☐"}</Text>}
            {isBullet && <Text style={{ color: accent, fontSize: 11 }}>•</Text>}
            <Text style={{ color: isDone ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.8)",
              fontSize: 11, lineHeight: 16, flex:1,
              textDecorationLine: isDone ? "line-through" : "none" }} numberOfLines={1}>{text}</Text>
          </View>
        );
      })}
    </Pressable>
  );
}

// ── Note Editor ───────────────────────────────────────────────────────────────
type NoteMode = "text" | "bullets" | "checklist";

function NoteEditor({ note, onSave, onDelete, onClose }: {
  note?: Note; onSave: (t: string, b: string, c: string) => void;
  onDelete?: () => void; onClose: () => void;
}) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [color, setColor] = useState(note?.color ?? NOTE_COLORS[0]);
  const accent = NOTE_ACCENT[NOTE_COLORS.indexOf(color)] ?? "#38bdf8";

  // Detect initial mode from body
  const parseInitialMode = (b: string): NoteMode => {
    if (!b) return "text";
    const lines = b.split("\n");
    const firstNonEmpty = lines.find(l => l.trim());
    if (!firstNonEmpty) return "text";
    if (firstNonEmpty.startsWith("[ ] ") || firstNonEmpty.startsWith("[x] ")) return "checklist";
    if (firstNonEmpty.startsWith("- ")) return "bullets";
    return "text";
  };

  // Store items as clean text array + mode — NO raw markdown in state
  const parseBody = (b: string, mode: NoteMode): string[] => {
    if (!b) return [""];
    return b.split("\n").map(l => {
      if (mode === "bullets") return l.startsWith("- ") ? l.slice(2) : l;
      if (mode === "checklist") return l.replace(/^\[[ x]\] /, "");
      return l;
    });
  };

  const initialMode = parseInitialMode(note?.body ?? "");
  const [mode, setMode] = useState<NoteMode>(initialMode);
  const [items, setItems] = useState<string[]>(() => parseBody(note?.body ?? "", initialMode));
  const [checkDone, setCheckDone] = useState<boolean[]>(() => {
    if (!note?.body) return [false];
    return note.body.split("\n").map(l => l.startsWith("[x] "));
  });

  function switchMode(m: NoteMode) {
    setMode(m);
    // Adjust checkDone length to match items
    setCheckDone(prev => {
      const arr = [...prev];
      while (arr.length < items.length) arr.push(false);
      return arr.slice(0, items.length);
    });
  }

  function buildBody(): string {
    if (mode === "bullets") return items.map(t => t.trim() ? `- ${t}` : "").filter(Boolean).join("\n");
    if (mode === "checklist") return items.map((t, i) => t.trim() ? `${checkDone[i] ? "[x]" : "[ ]"} ${t}` : "").filter(Boolean).join("\n");
    return items.join("\n");
  }

  function updateItem(idx: number, val: string) {
    setItems(prev => { const a = [...prev]; a[idx] = val; return a; });
  }
  function addItem() {
    setItems(prev => [...prev, ""]);
    setCheckDone(prev => [...prev, false]);
  }
  function removeItem(idx: number) {
    if (items.length === 1) { setItems([""]); setCheckDone([false]); return; }
    setItems(prev => prev.filter((_,i) => i !== idx));
    setCheckDone(prev => prev.filter((_,i) => i !== idx));
  }
  function toggleDone(idx: number) {
    setCheckDone(prev => { const a = [...prev]; a[idx] = !a[idx]; return a; });
  }

  return (
    <View style={{ flex:1, backgroundColor: color, paddingTop: 52 }}>
      {/* Header */}
      <View style={{ flexDirection:"row", justifyContent:"space-between", alignItems:"center", paddingHorizontal: 20, marginBottom: 14 }}>
        <Pressable onPress={onClose} hitSlop={16}>
          <Text style={{ color: accent, fontSize: 16, fontWeight: "700" }}>← Back</Text>
        </Pressable>
        <View style={{ flexDirection:"row", gap: 9 }}>
          {NOTE_COLORS.map((c, i) => (
            <Pressable key={c} onPress={() => setColor(c)}
              style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: NOTE_ACCENT[i],
                borderWidth: color === c ? 3 : 0, borderColor: "#fff" }}/>
          ))}
        </View>
        <Pressable onPress={() => { const b = buildBody(); if (title.trim() || b.trim()) onSave(title.trim(), b, color); onClose(); }}>
          <Text style={{ color: accent, fontSize: 16, fontWeight: "900" }}>Save</Text>
        </Pressable>
      </View>

      {/* Mode switcher */}
      <View style={{ flexDirection:"row", gap: 8, paddingHorizontal: 20, marginBottom: 14 }}>
        {([ ["text","¶ Text"], ["bullets","• Bullets"], ["checklist","☑ Checklist"] ] as [NoteMode,string][]).map(([m, label]) => (
          <Pressable key={m} onPress={() => switchMode(m)} style={{
            paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
            backgroundColor: mode === m ? accent+"55" : "rgba(255,255,255,0.08)",
            borderWidth: 1.5, borderColor: mode === m ? accent : "rgba(255,255,255,0.15)",
          }}>
            <Text style={{ color: mode === m ? "#fff" : "rgba(255,255,255,0.6)", fontSize: 12, fontWeight: "800" }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Title */}
      <TextInput value={title} onChangeText={setTitle} placeholder="Title..."
        placeholderTextColor="rgba(255,255,255,0.3)"
        style={{ color:"#fff", fontSize: 22, fontWeight: "800", paddingHorizontal: 20, marginBottom: 8, padding: 0 }}/>
      <View style={{ height: 1, backgroundColor:"rgba(255,255,255,0.12)", marginHorizontal: 20, marginBottom: 14 }}/>

      {/* Content */}
      <ScrollView style={{ flex:1, paddingHorizontal: 20 }} keyboardShouldPersistTaps="handled">
        {items.map((item, idx) => (
          <View key={idx} style={{ flexDirection:"row", alignItems:"center", gap: 10, marginBottom: 10 }}>
            {/* Left indicator */}
            {mode === "checklist" && (
              <Pressable onPress={() => toggleDone(idx)}
                style={{ width: 22, height: 22, borderRadius: 5, borderWidth: 2,
                  borderColor: checkDone[idx] ? accent : "rgba(255,255,255,0.4)",
                  backgroundColor: checkDone[idx] ? accent+"44" : "transparent",
                  alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                {checkDone[idx] && <Text style={{ color: accent, fontSize: 13, fontWeight: "900" }}>✓</Text>}
              </Pressable>
            )}
            {mode === "bullets" && (
              <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: accent, flexShrink:0, marginTop:2 }}/>
            )}

            {/* Text input */}
            <TextInput
              value={item}
              onChangeText={v => updateItem(idx, v)}
              placeholder={idx === 0 && items.every(i => !i.trim()) ? (mode === "checklist" ? "Add your first item…" : mode === "bullets" ? "First item…" : "Start writing…") : ""}
              placeholderTextColor="rgba(255,255,255,0.2)"
              multiline={mode === "text"}
              returnKeyType={mode === "text" ? "default" : "next"}
              onSubmitEditing={mode !== "text" ? () => { addItem(); } : undefined}
              blurOnSubmit={false}
              onKeyPress={({ nativeEvent }) => {
                if (nativeEvent.key === "Backspace" && !items[idx] && items.length > 1) {
                  removeItem(Math.max(0, idx - 1));
                }
              }}
              style={{
                color: checkDone[idx] ? "rgba(255,255,255,0.38)" : "rgba(255,255,255,0.92)",
                fontSize: 15, lineHeight: 22, flex:1, padding: 0,
                textDecorationLine: checkDone[idx] ? "line-through" : "none",
              }}/>

          </View>
        ))}


        <View style={{ height: 40 }}/>
      </ScrollView>

      {/* Delete */}
      {onDelete && (
        <Pressable onPress={() => Alert.alert("Delete note?","", [
          { text:"Cancel", style:"cancel" },
          { text:"Delete", style:"destructive", onPress: () => { onDelete(); onClose(); } },
        ])} style={{ paddingVertical: 14, alignItems:"center" }}>
          <Text style={{ color:"rgba(255,80,80,0.85)", fontWeight:"700" }}>🗑 Delete note</Text>
        </Pressable>
      )}
    </View>
  );
}

// ── Due Picker ────────────────────────────────────────────────────────────────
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
  const DAYS = [["Today",0],["Tomorrow",1],["In 2 days",2],["In 3 days",3],["Next week",7]] as [string,number][];
  function buildTs() { const d = new Date(); d.setDate(d.getDate()+off); d.setHours(hour,min,0,0); return d.getTime(); }
  return (
    <View style={{ backgroundColor: theme.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 48, borderTopWidth: 1, borderColor: theme.borderStrong }}>
      <View style={{ width:40, height:4, borderRadius:2, backgroundColor: theme.borderStrong, alignSelf:"center", marginBottom:20 }}/>
      <Text style={{ color: theme.text, fontSize: 20, fontWeight:"900", marginBottom:16 }}>Set Reminder</Text>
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
          <Text style={{ color: theme.danger, fontWeight:"800" }}>Remove</Text>
        </Pressable>}
        <Pressable onPress={onCancel} style={{ flex:1, paddingVertical:13, borderRadius:14, alignItems:"center", backgroundColor: theme.chipBg }}>
          <Text style={{ color: theme.textMuted, fontWeight:"700" }}>Cancel</Text>
        </Pressable>
        <Pressable onPress={() => onSave(buildTs())} style={{ flex:2, paddingVertical:13, borderRadius:14, alignItems:"center", backgroundColor: theme.blue }}>
          <Text style={{ color:"#fff", fontWeight:"900" }}>Set Reminder</Text>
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
  const moveMission: (id:number,s:MissionSection)=>void = store.moveMission;
  const rolloverMissionSections: ()=>void = store.rolloverMissionSections;
  const setMissionsOrder = store.setMissionsOrder ?? ((_m: any[]) => {});
  const setMissionDue = store.setMissionDue ?? ((_id:number,_ts:number|null)=>{});
  const addNote       = store.addNote       ?? ((_t:string,_b:string,_c:string)=>{});
  const updateNote    = store.updateNote    ?? ((_id:number,_t:string,_b:string)=>{});
  const deleteNote    = store.deleteNote    ?? ((_id:number)=>{});

  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [showDuePicker, setShowDuePicker] = useState<number|null>(null);
  const [showNoteId, setShowNoteId]       = useState<number|"new"|null>(null);
  const [showNotes, setShowNotes]         = useState(false);
  const [selectedIds, setSelectedIds]     = useState<Set<number>>(new Set());
  const [selectMode, setSelectMode]       = useState(false);
  const [tmrwDraft, setTmrwDraft]         = useState("");

  // Drag handled by DraggableFlatList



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
  }, [auraLevel]);

  // Select helpers
  function toggleSelect(id:number) {
    setSelectedIds(prev => { const s = new Set(prev); s.has(id)?s.delete(id):s.add(id); return s; });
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
    if (m.section === "tomorrow") { const t = new Date(); t.setDate(t.getDate()+1); mark(t); }
  });

  const today    = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate()+1);
  const selNorm  = new Date(selectedDay); selNorm.setHours(0,0,0,0);
  const daySection: MissionSection|null =
    selNorm.getTime() === today.getTime() ? "today" :
    selNorm.getTime() === tomorrow.getTime() ? "tomorrow" : null;

  // Day panel missions
  const dayMissions = missions.filter(m => {
    if (m.dueAt && sameDay(new Date(m.dueAt), selectedDay)) return true;
    if (daySection === "today"    && m.section === "today"    && !m.dueAt) return true;
    if (daySection === "tomorrow" && m.section === "tomorrow" && !m.dueAt) return true;
    return false;
  });

  const todayExtra   = missions.filter(m => m.section==="today"    && !m.dueAt && !sameDay(selectedDay, new Date()));
  const tmrwMissions = missions.filter(m => m.section==="tomorrow" && !m.dueAt);
  const upcoming     = missions.filter(m => m.dueAt && !sameDay(new Date(m.dueAt), selectedDay)).sort((a,b)=>(a.dueAt??0)-(b.dueAt??0));
  const unscheduled  = missions.filter(m => m.section==="planned" && !m.dueAt);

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
      "📋 ARISE — My Progress",
      "\nToday's Tasks:",
      t.map(m=>`${m.done?"✓":"○"} ${m.title}`).join("\n")||"None",
      "\n⚡ Challenges:",
      dailyChallenges.map(c=>`${c.done?"✓":"○"} ${c.title}`).join("\n")||"None",
      "\n🎯 Life Goals:",
      goals.filter(g=>!g.terminatedAt).map(g=>`• ${g.title}`).join("\n")||"None",
      "\nShared from ARISE",
    ].join("\n") });
  }

  const sortedNotes = [...(notes??[])].sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0));
  // Reset visible IDs each render — TaskRowProps will re-populate
  function taskProps(m: Mission) {
    return {
      mission: m,
      onToggle: () => toggleMission(m.id),
      onEdit:   (t: string) => updateMission(m.id, t),
      onSetDue: () => setShowDuePicker(m.id),
      onMove:   (sec: MissionSection) => moveMission(m.id, sec),
      onDelete: () => Alert.alert("Delete task?","", [
        {text:"Cancel",style:"cancel"},
        {text:"Delete",style:"destructive",onPress:()=>deleteMission(m.id)},
      ]),
      selectMode,
      selected: selectedIds.has(m.id),
      onSelect: () => { if (!selectMode) setSelectMode(true); toggleSelect(m.id); },
    };
  }

  // Reorder handler for DraggableFlatList
  function handleReorder(section: MissionSection, data: Mission[]) {
    const others = missions.filter(m => m.section !== section || m.dueAt);
    if (store.setMissionsOrder) store.setMissionsOrder([...data, ...others]);
  }


  return (
    <View style={s.screen}>


      {showAuraToast && (
        <Animated.View style={[s.auraToast, { opacity:toastFade, transform:[{translateY:toastSlide}],
          backgroundColor: AURA_COLORS[Math.min(auraLevel,5)]+"22", borderColor: AURA_COLORS[Math.min(auraLevel,5)] }]}>
          <Text style={{fontSize:20}}>✨</Text>
          <View><Text style={{color:AURA_COLORS[Math.min(auraLevel,5)],fontWeight:"900",fontSize:14}}>AURA LEVEL {auraLevel}!</Text>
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
            <Text style={{color:theme.cyan,fontWeight:"800"}}>{selectedIds.size} selected</Text>
            <Pressable onPress={deleteSelected} style={{backgroundColor:theme.danger,borderRadius:10,paddingHorizontal:14,paddingVertical:7}}>
              <Text style={{color:"#fff",fontWeight:"900"}}>🗑 Delete</Text>
            </Pressable>
          </View>
        )}

        {/* Header */}
        <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <Text style={s.logo}>Tasks</Text>
          <Pressable onPress={shareProgress} style={s.shareBtn}>
            <Text style={{color:theme.cyan,fontWeight:"800",fontSize:13}}>↑ Share</Text>
          </Pressable>
        </View>

        <MiniCalendar selected={selectedDay} onSelect={setSelectedDay} markedDates={markedDates}/>

        {/* ── SELECTED DAY PANEL ── */}
        <View style={s.dayPanel}>
          <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <Text style={s.dayTitle}>{fmt(selectedDay).toUpperCase()}</Text>
            {daySection && <Text style={{color:theme.cyan,fontSize:11,fontWeight:"700"}}>{daySection==="today"?"TODAY":"TOMORROW"}</Text>}
          </View>

          {/* Add input at TOP */}
          <TextInput value={dayDraft} onChangeText={setDayDraft}
            placeholder="New task…" placeholderTextColor={theme.textDim}
            style={s.inlineInput} onSubmitEditing={addDay} returnKeyType="done" blurOnSubmit={false}/>
          <DraggableFlatList
            data={dayMissions}
            keyExtractor={m => String(m.id)}
            onDragEnd={({ data }) => handleReorder(daySection ?? "today", data)}
            renderItem={({ item: m, drag, isActive }) => (
              <TaskRow {...taskProps(m)} showDate drag={drag} isActive={isActive}/>
            )}
            scrollEnabled={false}
          />
          {dayMissions.length === 0 && !dayDraft && (
            <Text style={{color:theme.textDim,fontSize:13,textAlign:"center",paddingVertical:6}}>
              No tasks for this day
            </Text>
          )}
        </View>

        {/* ── TOMORROW (always visible) ── */}
        <View style={s.section}>
          <Text style={s.sectionLabel}>🌅 Tomorrow</Text>

          <TextInput value={tmrwDraft} onChangeText={setTmrwDraft}
            placeholder="New tomorrow task…" placeholderTextColor={theme.textDim}
            style={s.inlineInput}
            onSubmitEditing={() => {
              const text = tmrwDraft.trim();
              if (!text) return;
              addMission(text, "tomorrow");
              setTmrwDraft(""); Keyboard.dismiss();
            }} returnKeyType="done" blurOnSubmit={false}/>
          <DraggableFlatList
            data={tmrwMissions}
            keyExtractor={m => String(m.id)}
            onDragEnd={({ data }) => handleReorder("tomorrow", data)}
            renderItem={({ item: m, drag, isActive }) => (
              <TaskRow {...taskProps(m)} drag={drag} isActive={isActive}/>
            )}
            scrollEnabled={false}
          />
        </View>

        {/* ── UPCOMING SCHEDULED ── */}
        {upcoming.length > 0 && (
          <View style={s.section}>
            <Text style={s.sectionLabel}>📅 Upcoming</Text>
            {upcoming.slice(0,6).map(m => <TaskRow key={m.id} {...taskProps(m)} showDate drag={()=>{}} isActive={false}/>)}
          </View>
        )}

        {/* ── UNSCHEDULED INBOX ── */}
        <View style={s.section}
          >
          <Text style={s.sectionLabel}>📥 Unscheduled</Text>

          <TextInput value={inboxDraft} onChangeText={setInboxDraft}
            placeholder="New unscheduled task…" placeholderTextColor={theme.textDim}
            style={s.inlineInput} onSubmitEditing={addInbox} returnKeyType="done" blurOnSubmit={false}/>
          <DraggableFlatList
            data={unscheduled}
            keyExtractor={m => String(m.id)}
            onDragEnd={({ data }) => handleReorder("planned", data)}
            renderItem={({ item: m, drag, isActive }) => (
              <TaskRow {...taskProps(m)} drag={drag} isActive={isActive}/>
            )}
            scrollEnabled={false}
          />
        </View>

        {/* ── NOTES ── */}
        <Pressable onPress={()=>setShowNotes(p=>!p)} style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingVertical:10,marginBottom:4}}>
          <Text style={s.sectionLabel}>📝 Notes {sortedNotes.length>0?`(${sortedNotes.length})`:""}</Text>
          <Text style={{color:theme.cyan,fontSize:14}}>{showNotes?"▲":"▼"}</Text>
        </Pressable>
        {showNotes && (
          <View>
            <Pressable onPress={()=>setShowNoteId("new")} style={{backgroundColor:theme.blue,borderRadius:12,paddingVertical:11,alignItems:"center",marginBottom:10}}>
              <Text style={{color:"#fff",fontWeight:"900",fontSize:14}}>+ New Note</Text>
            </Pressable>
            {sortedNotes.map(n => <NoteCard key={n.id} note={n as Note} onPress={()=>setShowNoteId(n.id)}/>)}
          </View>
        )}



        <View style={{height:50}}/>
      </ScrollView>

      <Modal visible={showDuePicker!==null} transparent animationType="slide" onRequestClose={()=>setShowDuePicker(null)}>
        <Pressable style={{flex:1,backgroundColor:"rgba(0,0,0,0.5)"}} onPress={()=>setShowDuePicker(null)}/>
        {showDuePicker!==null && <DuePicker initial={missions.find(m=>m.id===showDuePicker)?.dueAt}
          onSave={ts=>handleSetDue(showDuePicker,ts)} onCancel={()=>setShowDuePicker(null)}/>}
      </Modal>

      <Modal visible={showNoteId!==null} animationType="slide" onRequestClose={()=>setShowNoteId(null)}>
        {showNoteId==="new"
          ? <NoteEditor onSave={(t,b,c)=>addNote(t,b,c)} onClose={()=>setShowNoteId(null)}/>
          : (() => { const note = notes.find(n=>n.id===showNoteId);
              return note ? <NoteEditor note={note} onSave={(_t,b,_c)=>updateNote(note.id,note.title,b)}
                onDelete={()=>deleteNote(note.id)} onClose={()=>setShowNoteId(null)}/> : null; })()}
      </Modal>
    </View>
  );
}

const styles = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex:1, backgroundColor: theme.bg },
  scroll: { flex:1 },
  container: { padding:16, paddingBottom:80 },
  logo: { fontSize:26, fontWeight:"900", color: theme.text },
  shareBtn: { paddingHorizontal:12, paddingVertical:7, borderRadius:999, borderWidth:1, borderColor: theme.borderStrong },
  auraToast: { position:"absolute", top:56, left:16, right:16, zIndex:999, borderRadius:12, borderWidth:1.5,
    paddingHorizontal:16, paddingVertical:10, flexDirection:"row", alignItems:"center", gap:10 },
  dayPanel: { borderRadius:18, padding:14, marginBottom:10, borderWidth:1.5, borderColor: theme.borderStrong, backgroundColor: theme.panel },
  dayTitle: { fontSize:12, fontWeight:"900", letterSpacing:1.2, color: theme.cyan },
  section: { marginBottom:10 },
  sectionLabel: { fontSize:11, fontWeight:"900", letterSpacing:1.2, textTransform:"uppercase", marginBottom:6, color: theme.cyan },
  inlineInput: {
    borderWidth: 1.5, borderColor: theme.borderSoft, borderRadius: 10,
    color: theme.text, fontSize: 14,
    paddingVertical: 10, paddingHorizontal: 14,
    marginBottom: 8,
    backgroundColor: theme.panelStrong,
  },
});
