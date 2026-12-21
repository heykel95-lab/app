import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSystemTheme } from "../../hooks/use-system-theme";

export function DuePicker({ initial, onSave, onCancel }: {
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
