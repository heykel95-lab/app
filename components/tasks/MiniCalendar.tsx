import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { fonts } from "../../constants/typography";
import { sameDay } from "./helpers";

type Props = { selected: Date; onSelect: (d: Date) => void; markedDates: Set<string> };

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function startOfWeek(d: Date) {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  s.setDate(s.getDate() - s.getDay());
  return s;
}

/**
 * Calendar for the Tasks screen. It starts as one week so the day's tasks stay in
 * view; "Month" opens the full month.
 */
export function MiniCalendar({ selected, onSelect, markedDates }: Props) {
  const theme = useSystemTheme();
  const [expanded, setExpanded] = useState(false);
  const [cursor, setCursor] = useState(() => { const d = new Date(selected); d.setDate(1); return d; });
  const [weekCursor, setWeekCursor] = useState(() => startOfWeek(selected));
  const today = new Date();

  let rows: (Date | null)[][];
  let heading: string;
  if (expanded) {
    const year = cursor.getFullYear(), month = cursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1))];
    while (cells.length % 7 !== 0) cells.push(null);
    rows = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    heading = cursor.toLocaleString("en-GB", { month: "long", year: "numeric" });
  } else {
    rows = [Array.from({ length: 7 }, (_, i) => { const d = new Date(weekCursor); d.setDate(d.getDate() + i); return d; })];
    heading = weekCursor.toLocaleString("en-GB", { month: "long", year: "numeric" });
  }

  function move(step: number) {
    if (expanded) { const d = new Date(cursor); d.setMonth(d.getMonth() + step); setCursor(d); }
    else { const d = new Date(weekCursor); d.setDate(d.getDate() + step * 7); setWeekCursor(d); }
  }

  function toggle() {
    if (expanded) setWeekCursor(startOfWeek(selected));
    else { const d = new Date(selected); d.setDate(1); setCursor(d); }
    setExpanded(e => !e);
  }

  function pick(date: Date) {
    onSelect(date);
    if (expanded) setWeekCursor(startOfWeek(date));
  }

  const arrow = (dir: -1 | 1) => (
    <Pressable onPress={() => move(dir)} hitSlop={12} accessibilityRole="button" accessibilityLabel={dir < 0 ? (expanded ? "Previous month" : "Previous week") : (expanded ? "Next month" : "Next week")}
      style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: theme.panelSoft, borderWidth: 1, borderColor: theme.borderSoft }}>
      <Ionicons name={dir < 0 ? "chevron-back" : "chevron-forward"} size={17} color={theme.textSoft} />
    </Pressable>
  );

  return (
    <View style={{ backgroundColor: theme.panel, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: theme.border, marginBottom: 14, boxShadow: theme.shadow }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
        {arrow(-1)}
        <Text style={{ flex: 1, textAlign: "center", color: theme.text, fontFamily: fonts.bold, fontSize: 16 }}>{heading}</Text>
        {arrow(1)}
      </View>
      <View style={{ flexDirection: "row", marginBottom: 4 }}>
        {WEEKDAYS.map(d => (
          <Text key={d} style={{ flex: 1, textAlign: "center", color: theme.textDim, fontSize: 11, fontFamily: fonts.semibold }}>{d}</Text>
        ))}
      </View>
      {rows.map((row, ri) => (
        <View key={ri} style={{ flexDirection: "row", marginBottom: 2 }}>
          {row.map((date, di) => {
            if (!date) return <View key={di} style={{ flex: 1, height: 44 }} />;
            const isTdy = sameDay(date, today), isSel = sameDay(date, selected);
            const hasDot = markedDates.has(`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`);
            return (
              <Pressable key={di} onPress={() => pick(date)} accessibilityRole="button" accessibilityState={{ selected: isSel }}
                accessibilityLabel={date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
                style={{ flex: 1, alignItems: "center", justifyContent: "center", height: 44 }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center",
                  backgroundColor: isSel ? theme.blue : isTdy ? theme.chipBg : "transparent",
                  borderWidth: isTdy && !isSel ? 1.5 : 0, borderColor: theme.cyan }}>
                  <Text style={{ color: isSel ? "#fff" : isTdy ? theme.cyan : theme.text, fontSize: 14, fontWeight: isSel || isTdy ? "700" : "400" }}>{date.getDate()}</Text>
                </View>
                <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 2, backgroundColor: hasDot && !isSel ? theme.glow : "transparent" }} />
              </Pressable>
            );
          })}
        </View>
      ))}
      <Pressable onPress={toggle} accessibilityRole="button" hitSlop={6}
        style={{ alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: theme.panelSoft }}>
        <Text style={{ color: theme.textMuted, fontSize: 13, fontFamily: fonts.semibold }}>{expanded ? "Show one week" : "Show month"}</Text>
        <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={14} color={theme.textMuted} />
      </Pressable>
    </View>
  );
}
