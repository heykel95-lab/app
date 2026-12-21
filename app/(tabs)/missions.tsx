import React, { useEffect, useRef, useState } from "react";
import DraggableFlatList from "react-native-draggable-flatlist";
import { Alert, Animated, Keyboard, Modal, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { Mission, MissionSection, Note, useGameStore } from "../../stores/game-store";
import { scheduleMissionReminder, cancelMissionReminder } from "../../lib/notifications";
import ScreenHeader from "../../components/ScreenHeader";
import { fonts } from "../../constants/typography";
import { sameDay, fmt, dayKey } from "../../components/tasks/helpers";
import { MiniCalendar } from "../../components/tasks/MiniCalendar";
import { TaskRow } from "../../components/tasks/TaskRow";
import { NoteCard } from "../../components/tasks/NoteCard";
import { MixedNoteEditor } from "../../components/tasks/NoteEditor";
import { DuePicker } from "../../components/tasks/DuePicker";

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
