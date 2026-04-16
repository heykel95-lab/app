import React, { useEffect, useMemo, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import PackAvatar from "../../components/PackAvatar";
import {
  skinToneLabels, hairColorLabels, hairStyleLabels,
  beardStyleLabels, faceTypeLabels, outfitStyleLabels, eyeColorLabels, genderLabels,
} from "../../constants/avatar-pack";
import SystemPanel from "../../components/SystemPanel";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { useTutorial } from "../../components/TutorialOverlay";
import { useGameStore, getLevel, getLevelTitle } from "../../stores/game-store";
import { registerSettingsOpener } from "./_layout";

const CLASS_OPTIONS: { name: string; stat: string; icon: string; desc: string; color: string; requires?: number }[] = [
  { name: "Warrior", stat: "strength", icon: "⚔️", desc: "Physical powerhouse. Thrives on fitness and outdoor challenges.", color: "#f87171" },
  { name: "Sage", stat: "intelligence", icon: "📚", desc: "Scholar archetype. Mastery through knowledge and study.", color: "#60a5fa" },
  { name: "Ranger", stat: "focus", icon: "🏹", desc: "Precision and discipline. Excels at sustained concentrated effort.", color: "#67e8f9" },
  { name: "Guardian", stat: "happiness", icon: "🛡️", desc: "Balanced protector. Built on recovery, wellbeing, and consistency.", color: "#4ade80" },
  { name: "Shadow", stat: "focus", icon: "🌑", desc: "Elite silent hunter. Unlocked only by the most disciplined.", color: "#a78bfa", requires: 500 },
];

const skinOptions = ["light", "tan", "brown", "dark"] as const;
const hairColorOptions = ["black", "brown", "blonde", "silver"] as const;
const faceTypeOptions = ["round_1", "sharp_1", "soft_1"] as const;
const maleHairStyleOptions = ["short_1", "short_2", "spiky_1"] as const;
const femaleHairStyleOptions = ["long_waves", "ponytail", "bob", "short_1"] as const;
const beardStyleOptions = ["none", "short_1", "full_1"] as const;
const maleOutfitOptions   = ["starter", "hunter", "shadow"] as const;
const femaleOutfitOptions = ["elegant", "sporty",  "mystic" ] as const;
const eyeColorOptions = ["brown", "blue", "green", "gray", "hazel", "amber"] as const;
const genderOptions = ["male", "female"] as const;
const outfitLabels = { starter: "Starter", hunter: "Hunter", shadow: "Shadow", elegant: "Elegant", sporty: "Sporty", mystic: "Mystic" }; // kept for reference

export default function ProfileScreen() {
  const theme = useSystemTheme();
  const { startTutorial } = useTutorial();
  const { profile, avatar, playerClass, stats, xp, updateProfile, updateAvatar, appTheme, setAppTheme, streak, questHistory, setPlayerClass } = useGameStore();
  const classQuestUnlocked = xp >= 120;
  const level = getLevel(xp);
  const levelTitle = getLevelTitle(level);
  const styles = createStyles(theme);
  const [editSection, setEditSection] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Register gear button opener so _layout can call it
  useEffect(() => {
    registerSettingsOpener(() => setShowSettings(true));
  }, []);

  const topCandidates = useMemo(() => {
    const entries = [
      { name: "Warrior", value: stats.strength },
      { name: "Sage", value: stats.intelligence },
      { name: "Ranger", value: stats.focus },
      { name: "Guardian", value: stats.happiness },
    ];
    return entries.sort((a, b) => b.value - a.value).slice(0, 2);
  }, [stats]);

  function handleClassPick(cls: string) {
    if (!classQuestUnlocked) return;
    Alert.alert(
      `Choose ${cls}?`,
      `Your class will be set to "${cls}". This shapes your Hunter identity going forward.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Confirm", style: "default", onPress: () => setPlayerClass(cls) },
      ]
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.bgGlow1} />
        <View style={styles.bgGlow2} />

        <View style={styles.header}>
          <Text style={styles.logo}>ARISE</Text>
          <Text style={styles.logoSub}>Hunter Profile</Text>
        </View>

        {/* Settings Modal */}
        <Modal visible={showSettings} transparent animationType="slide" onRequestClose={() => setShowSettings(false)}>
          <Pressable style={styles.modalOverlay} onPress={() => setShowSettings(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Settings</Text>
              <Pressable onPress={() => setShowSettings(false)} style={styles.modalClose}>
                <Text style={styles.modalCloseText}>✕</Text>
              </Pressable>
            </View>

            <Text style={styles.settingsLabel}>DISPLAY MODE</Text>
            <View style={styles.themeRow}>
              {(["dark", "light"] as const).map((t) => (
                <Pressable key={t} onPress={() => setAppTheme(t)} style={[styles.themeButton, appTheme === t && styles.themeButtonActive]}>
                  <Text style={styles.themeButtonIcon}>{t === "dark" ? "🌑" : "☀️"}</Text>
                  <Text style={[styles.themeButtonText, appTheme === t && styles.themeButtonTextActive]}>{t === "dark" ? "Dark" : "Light"}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.settingsDivider} />

            <Text style={styles.settingsLabel}>PROFILE DATA</Text>
            {(["name", "height", "weight", "age"] as const).map((field) => (
              <View key={field} style={styles.fieldRow}>
                <Text style={styles.label}>{field.toUpperCase()}</Text>
                <TextInput
                  value={profile[field]}
                  onChangeText={(text) => updateProfile(field, text)}
                  placeholder={field === "name" ? "Your name" : field === "height" ? "cm" : field === "weight" ? "kg" : "years"}
                  placeholderTextColor={theme.textDim}
                  style={styles.input}
                  keyboardType={field === "name" ? "default" : "numeric"}
                />
              </View>
            ))}

          <View style={styles.settingsDivider} />
          <Text style={styles.settingsLabel}>TUTORIAL</Text>
          <Pressable onPress={() => { setShowSettings(false); setTimeout(startTutorial, 300); }} style={styles.tutorialBtn}>
            <Text style={styles.tutorialBtnText}>↺ Restart Tutorial</Text>
          </Pressable>
          </View>
        </Modal>

        {/* Profile Overview */}
        <SystemPanel title="HUNTER CARD">
          <View style={styles.avatarWrap}>
            <PackAvatar avatar={avatar} size={180} showAura={true} />
            <View style={styles.levelBadge}><Text style={styles.levelBadgeText}>LV {level}</Text></View>
          </View>
          <Text style={styles.avatarName}>{profile.name || "Unnamed Hero"}</Text>
          <Text style={styles.avatarClass}>{playerClass}</Text>
          <View style={styles.streakRow}>
            <View style={styles.streakItem}>
              <Text style={styles.streakVal}>{streak.currentStreak}</Text>
              <Text style={styles.streakLbl}>Current Streak</Text>
            </View>
            <View style={styles.streakDivider} />
            <View style={styles.streakItem}>
              <Text style={styles.streakVal}>{streak.longestStreak}</Text>
              <Text style={styles.streakLbl}>Best Streak</Text>
            </View>
            <View style={styles.streakDivider} />
            <View style={styles.streakItem}>
              <Text style={styles.streakVal}>{questHistory.filter((h) => h.completed).length}</Text>
              <Text style={styles.streakLbl}>Days Won</Text>
            </View>
          </View>
        </SystemPanel>

        <View style={styles.spacer} />

        {/* Avatar Customization */}
        <SystemPanel title="AVATAR STYLE">
          {/* Live preview — updates instantly as you change options */}
          <View style={styles.avatarPreviewWrap}>
            <PackAvatar avatar={avatar} size={150} showAura={true} />
            <View style={styles.avatarPreviewInfo}>
              <Text style={styles.avatarPreviewName}>{profile.name || "Hunter"}</Text>
              <Text style={styles.avatarPreviewClass}>{playerClass}</Text>
              <Text style={styles.avatarPreviewHint}>Live preview</Text>
            </View>
          </View>

          <Text style={styles.label}>Avatar Type</Text>
          <View style={styles.optionRow}>
            {genderOptions.map((g) => (
              <Pressable key={g} onPress={() => {
                updateAvatar("gender", g);
                if (g === "female" && !["long_waves","ponytail","bob"].includes(avatar.hairStyle)) {
                  updateAvatar("hairStyle", "long_waves");
                }
                if (g === "female" && !["elegant","sporty","mystic"].includes(avatar.outfitStyle)) {
                  updateAvatar("outfitStyle", "elegant");
                }
                if (g === "male" && ["long_waves","ponytail","bob"].includes(avatar.hairStyle)) {
                  updateAvatar("hairStyle", "short_1");
                }
                if (g === "male" && ["elegant","sporty","mystic"].includes(avatar.outfitStyle)) {
                  updateAvatar("outfitStyle", "starter");
                }
              }} style={[styles.choiceButton, (avatar as any).gender === g && styles.choiceButtonActive]}>
                <Text style={[styles.choiceText, (avatar as any).gender === g && styles.choiceTextActive]}>{genderLabels[g]}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Skin Tone</Text>
          <View style={styles.optionRow}>
            {skinOptions.map((tone) => (
              <Pressable key={tone} onPress={() => updateAvatar("skinTone", tone)} style={[styles.choiceButton, avatar.skinTone === tone && styles.choiceButtonActive]}>
                <Text style={[styles.choiceText, avatar.skinTone === tone && styles.choiceTextActive]}>{skinToneLabels[tone]}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Hair Color</Text>
          <View style={styles.optionRow}>
            {hairColorOptions.map((color) => (
              <Pressable key={color} onPress={() => updateAvatar("hairColor", color)} style={[styles.choiceButton, avatar.hairColor === color && styles.choiceButtonActive]}>
                <Text style={[styles.choiceText, avatar.hairColor === color && styles.choiceTextActive]}>{hairColorLabels[color]}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Face Shape</Text>
          <View style={styles.optionRow}>
            {faceTypeOptions.map((f) => (
              <Pressable key={f} onPress={() => updateAvatar("faceType", f)} style={[styles.choiceButton, avatar.faceType === f && styles.choiceButtonActive]}>
                <Text style={[styles.choiceText, avatar.faceType === f && styles.choiceTextActive]}>{faceTypeLabels[f]}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Hair Style</Text>
          <View style={styles.optionRow}>
            {((avatar as any).gender === "female" ? femaleHairStyleOptions : maleHairStyleOptions).map((h) => (
              <Pressable key={h} onPress={() => updateAvatar("hairStyle", h)} style={[styles.choiceButton, avatar.hairStyle === h && styles.choiceButtonActive]}>
                <Text style={[styles.choiceText, avatar.hairStyle === h && styles.choiceTextActive]}>{hairStyleLabels[h]}</Text>
              </Pressable>
            ))}
          </View>

          {(avatar as any).gender !== "female" && (
            <>
              <Text style={styles.label}>Beard</Text>
              <View style={styles.optionRow}>
                {beardStyleOptions.map((b) => (
                  <Pressable key={b} onPress={() => updateAvatar("beardStyle", b)} style={[styles.choiceButton, avatar.beardStyle === b && styles.choiceButtonActive]}>
                    <Text style={[styles.choiceText, avatar.beardStyle === b && styles.choiceTextActive]}>{beardStyleLabels[b]}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}

          <Text style={styles.label}>Eye Color</Text>
          <View style={styles.optionRow}>
            {eyeColorOptions.map((ec) => (
              <Pressable key={ec} onPress={() => updateAvatar("eyeColor", ec)} style={[styles.choiceButton, (avatar as any).eyeColor === ec && styles.choiceButtonActive]}>
                <Text style={[styles.choiceText, (avatar as any).eyeColor === ec && styles.choiceTextActive]}>{eyeColorLabels[ec]}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Outfit</Text>
          <View style={styles.optionRow}>
            {((avatar as any).gender === "female" ? femaleOutfitOptions : maleOutfitOptions).map((o) => {
              const isMale = (avatar as any).gender !== "female";
              const locked = isMale ? (o === "hunter" ? xp < 200 : o === "shadow" ? xp < 500 : false) : false;
              return (
                <Pressable key={o} onPress={() => !locked && updateAvatar("outfitStyle", o)} style={[styles.choiceButton, avatar.outfitStyle === o && styles.choiceButtonActive, locked && styles.choiceButtonLocked]}>
                  <Text style={[styles.choiceText, avatar.outfitStyle === o && styles.choiceTextActive, locked && styles.choiceTextLocked]}>
                    {outfitStyleLabels[o]}{locked ? " 🔒" : ""}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SystemPanel>

        <View style={styles.spacer} />

        {/* Class Paths */}
        <SystemPanel title="CLASS PATHS">
          {!classQuestUnlocked ? (
            <View style={styles.lockedBox}>
              <Text style={styles.lockedIcon}>🔒</Text>
              <Text style={styles.lockedTitle}>Class Path Locked</Text>
              <Text style={styles.lockedDesc}>Reach 120 XP to unlock your class evolution.</Text>
              <View style={styles.lockedProgress}>
                <View style={[styles.lockedFill, { width: `${Math.min(100, (xp / 120) * 100)}%` }]} />
              </View>
              <Text style={styles.lockedXp}>{xp} / 120 XP</Text>
            </View>
          ) : (
            <>
              <Text style={styles.classInfo}>
                Your top stats: <Text style={styles.hl}>{topCandidates.map((c) => c.name).join(" & ")}</Text>. Choose your path.
              </Text>
              <View style={styles.classGrid}>
                {CLASS_OPTIONS.filter((c) => !c.requires || xp >= c.requires).map((cls) => {
                  const isActive = playerClass === cls.name;
                  return (
                    <Pressable key={cls.name} onPress={() => handleClassPick(cls.name)} style={[styles.classCard, isActive && { borderColor: cls.color, backgroundColor: `${cls.color}15` }]}>
                      <Text style={styles.classIcon}>{cls.icon}</Text>
                      <Text style={[styles.className, { color: isActive ? cls.color : theme.text }]}>{cls.name}</Text>
                      <Text style={styles.classDesc}>{cls.desc}</Text>
                      {isActive && <Text style={[styles.classActive, { color: cls.color }]}>ACTIVE CLASS</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}
        </SystemPanel>

        <View style={styles.spacer} />
      </ScrollView>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { flex: 1 },
  container: { padding: 20, paddingBottom: 140 },
  bgGlow1: { position: "absolute", top: 0, left: -60, width: 300, height: 300, borderRadius: 150, backgroundColor: theme.glowSoft },
  bgGlow2: { position: "absolute", bottom: 200, right: -60, width: 240, height: 240, borderRadius: 120, backgroundColor: theme.purpleGlow },
  header: { marginBottom: 16 },
  logo: { color: theme.text, fontSize: 36, fontWeight: "900", letterSpacing: 1 },
  logoSub: { color: theme.textMuted, marginTop: 4, fontSize: 13 },
  spacer: { height: 16 },
  avatarWrap: { alignItems: "center", marginBottom: 12, position: "relative" },
  avatarPreviewWrap: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 20, backgroundColor: theme.panelStrong, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: theme.borderStrong },
  avatarPreviewInfo: { flex: 1 },
  avatarPreviewName: { color: theme.text, fontWeight: "900", fontSize: 18, marginBottom: 4 },
  avatarPreviewClass: { color: theme.cyan, fontWeight: "700", fontSize: 13, letterSpacing: 1, marginBottom: 8 },
  avatarPreviewHint: { color: theme.textDim, fontSize: 11, fontStyle: "italic" },
  levelBadge: { position: "absolute", bottom: -4, right: "32%", backgroundColor: theme.blue, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  levelBadgeText: { color: "#fff", fontSize: 11, fontWeight: "900", letterSpacing: 0.5 },
  avatarName: { textAlign: "center", color: theme.text, fontSize: 22, fontWeight: "900", marginBottom: 4 },
  avatarClass: { textAlign: "center", color: theme.cyan, fontSize: 14, fontWeight: "700", letterSpacing: 1, marginBottom: 16 },
  streakRow: { flexDirection: "row", justifyContent: "space-around", alignItems: "center" },
  streakItem: { alignItems: "center", flex: 1 },
  streakDivider: { width: 1, height: 32, backgroundColor: theme.border },
  streakVal: { color: theme.text, fontSize: 22, fontWeight: "900" },
  streakLbl: { color: theme.textDim, fontSize: 11, marginTop: 3 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)" },
  modalSheet: { backgroundColor: theme.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 48, borderTopWidth: 1, borderColor: theme.borderStrong },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.borderStrong, alignSelf: "center", marginBottom: 20 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { color: theme.text, fontSize: 20, fontWeight: "900" },
  modalClose: { width: 32, height: 32, borderRadius: 16, backgroundColor: theme.chipBg, borderWidth: 1, borderColor: theme.chipBorder, alignItems: "center", justifyContent: "center" },
  modalCloseText: { color: theme.textMuted, fontSize: 16, fontWeight: "900" },
  settingsLabel: { color: theme.cyan, fontWeight: "800", fontSize: 11, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 12 },
  settingsDivider: { height: 1, backgroundColor: theme.borderSoft, marginVertical: 20 },
  helper: { color: theme.textMuted, fontSize: 14, marginBottom: 14, lineHeight: 20 },
  themeRow: { flexDirection: "row", gap: 10 },
  themeButton: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: theme.border, borderRadius: 12, paddingVertical: 12 },
  themeButtonActive: { backgroundColor: theme.chipBg, borderColor: theme.cyan },
  themeButtonIcon: { fontSize: 18 },
  themeButtonText: { color: theme.textMuted, fontWeight: "700" },
  themeButtonTextActive: { color: theme.cyan },
  fieldRow: { marginBottom: 12 },
  label: { color: theme.cyan, fontWeight: "800", fontSize: 11, letterSpacing: 1.5, marginBottom: 6, textTransform: "uppercase" },
  input: { backgroundColor: theme.panelStrong, color: theme.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: theme.borderStrong, fontSize: 15 },
  optionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  choiceButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.panelStrong },
  choiceButtonActive: { backgroundColor: theme.chipBg, borderColor: theme.cyan },
  choiceButtonLocked: { opacity: 0.4 },
  choiceText: { color: theme.textMuted, fontWeight: "700", fontSize: 12 },
  choiceTextActive: { color: theme.cyan },
  choiceTextLocked: { color: theme.textDim },
  lockedBox: { alignItems: "center", paddingVertical: 20 },
  lockedIcon: { fontSize: 32, marginBottom: 10 },
  lockedTitle: { color: theme.text, fontSize: 18, fontWeight: "800", marginBottom: 6 },
  lockedDesc: { color: theme.textMuted, fontSize: 14, textAlign: "center", lineHeight: 20, marginBottom: 16 },
  lockedProgress: { width: "100%", height: 8, backgroundColor: theme.border, borderRadius: 999, overflow: "hidden", marginBottom: 8 },
  lockedFill: { height: "100%", backgroundColor: theme.cyan, borderRadius: 999 },
  lockedXp: { color: theme.textMuted, fontSize: 13 },
  classInfo: { color: theme.textMuted, fontSize: 14, lineHeight: 20, marginBottom: 16 },
  hl: { color: theme.cyan, fontWeight: "700" },
  classGrid: { gap: 10 },
  classCard: { backgroundColor: theme.panelStrong, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: theme.border },
  classIcon: { fontSize: 26, marginBottom: 6 },
  className: { fontSize: 18, fontWeight: "800", marginBottom: 4 },
  classDesc: { color: theme.textMuted, fontSize: 13, lineHeight: 18, marginBottom: 6 },
  classActive: { fontSize: 11, fontWeight: "800", letterSpacing: 1.5 },
  tutorialBtn: { backgroundColor: "rgba(103,232,249,0.08)", borderWidth: 1, borderColor: "rgba(103,232,249,0.3)", borderRadius: 12, paddingVertical: 12, alignItems: "center" as const, justifyContent: "center" as const },
  tutorialBtnText: { color: "#67e8f9", fontWeight: "800" as const, fontSize: 14 },
});
