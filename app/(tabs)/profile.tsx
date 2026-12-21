import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Animated, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { afterInteractions } from "../../lib/after-interactions";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import PackAvatar from "../../components/PackAvatar";
import {
  beardStyleLabels,
  eyeColorLabels,
  eyeColorValues,
  faceTypeLabels,
  genderLabels,
  hairColorLabels,
  hairColorValues,
  hairStyleLabels,
  outfitColors,
  outfitStyleLabels,
  skinToneColors,
  skinToneLabels,
} from "../../constants/avatar-pack";
import SystemPanel from "../../components/SystemPanel";
import ScreenHeader from "../../components/ScreenHeader";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { useTutorial } from "../../components/TutorialOverlay";
import { useGameStore, getLevel, getLevelTitle, getClassLabel } from "../../stores/game-store";

const CLASS_OPTIONS: { name: string; stat: string; icon: string; desc: string; color: string; requires?: number }[] = [
  { name: "Warrior", stat: "strength", icon: "W", desc: "Physical powerhouse. Built through training, strain, and recovery.", color: "#ef4444" },
  { name: "Sage", stat: "intelligence", icon: "S", desc: "Knowledge path. Rewards study, reflection, and deliberate practice.", color: "#3b82f6" },
  { name: "Ranger", stat: "focus", icon: "R", desc: "Precision path. Designed for deep work and sustained attention.", color: "#06b6d4" },
  { name: "Guardian", stat: "happiness", icon: "G", desc: "Balance path. Protects energy, wellbeing, and consistency.", color: "#22c55e" },
  { name: "Shadow", stat: "focus", icon: "S", desc: "Quiet discipline path. Unlocked through stronger progression.", color: "#8b5cf6", requires: 500 },
];

const skinOptions = ["light", "tan", "brown", "dark"] as const;
const hairColorOptions = ["black", "brown", "blonde", "silver"] as const;
const faceTypeOptions = ["round_1", "sharp_1", "soft_1"] as const;
const maleHairStyleOptions = ["short_1", "short_2", "spiky_1"] as const;
const femaleHairStyleOptions = ["long_waves", "ponytail", "bob", "short_1"] as const;
const beardStyleOptions = ["none", "short_1", "full_1"] as const;
const maleOutfitOptions = ["starter", "hunter", "shadow"] as const;
const femaleOutfitOptions = ["elegant", "sporty", "mystic"] as const;
const eyeColorOptions = ["brown", "blue", "green", "gray", "hazel", "amber"] as const;
const genderOptions = ["male", "female"] as const;
type AvatarTab = "identity" | "look" | "path";
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export default function ProfileScreen() {
  const theme = useSystemTheme();
  const { startTutorial } = useTutorial();
  const { profile, avatar, playerClass, stats, xp, updateProfile, updateAvatar, appTheme, setAppTheme, streak, questHistory, setPlayerClass } = useGameStore();
  const classQuestUnlocked = xp >= 120;
  const level = getLevel(xp);
  const levelTitle = getLevelTitle(level);
  const styles = createStyles(theme);
  const [showSettings, setShowSettings] = useState(false);
  const [avatarTab, setAvatarTab] = useState<AvatarTab>("identity");
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const [avatarStudioY, setAvatarStudioY] = useState(0);
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const avatarRotation = useRef(new Animated.Value(0)).current;
  const avatarRotationValue = useRef(0);
  const avatarRotationStart = useRef(0);

  useEffect(() => {
    const listener = avatarRotation.addListener(({ value }) => {
      avatarRotationValue.current = value;
    });
    return () => avatarRotation.removeListener(listener);
  }, [avatarRotation]);

  const topCandidates = useMemo(() => {
    const entries = [
      { name: "Warrior", value: stats.strength },
      { name: "Sage", value: stats.intelligence },
      { name: "Ranger", value: stats.focus },
      { name: "Guardian", value: stats.happiness },
    ];
    return entries.sort((a, b) => b.value - a.value).slice(0, 2);
  }, [stats]);

  function setGender(gender: "male" | "female") {
    updateAvatar("gender", gender);
    if (gender === "female" && !["long_waves", "ponytail", "bob"].includes(avatar.hairStyle)) updateAvatar("hairStyle", "long_waves");
    if (gender === "female" && !["elegant", "sporty", "mystic"].includes(avatar.outfitStyle)) updateAvatar("outfitStyle", "elegant");
    if (gender === "male" && ["long_waves", "ponytail", "bob"].includes(avatar.hairStyle)) updateAvatar("hairStyle", "short_1");
    if (gender === "male" && ["elegant", "sporty", "mystic"].includes(avatar.outfitStyle)) updateAvatar("outfitStyle", "starter");
  }

  function handleClassPick(cls: string) {
    if (!classQuestUnlocked) return;
    Alert.alert(`Choose ${cls}?`, `Your class will be set to "${cls}".`, [
      { text: "Cancel", style: "cancel" },
      { text: "Confirm", style: "default", onPress: () => setPlayerClass(cls) },
    ]);
  }

  const pill = (label: string, active: boolean, onPress: () => void, locked = false) => (
    <Pressable key={label} onPress={() => !locked && onPress()} style={[styles.choiceButton, active && styles.choiceButtonActive, locked && styles.choiceButtonLocked]}>
      <Text style={[styles.choiceText, active && styles.choiceTextActive, locked && styles.choiceTextLocked]}>{label}</Text>
    </Pressable>
  );

  const swatch = (label: string, swatchColor: string, active: boolean, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} style={[styles.swatchButton, active && styles.swatchButtonActive]}>
      <View style={[styles.swatchDot, { backgroundColor: swatchColor }]} />
      <Text style={[styles.swatchText, active && styles.choiceTextActive]}>{label}</Text>
    </Pressable>
  );

  function openAvatarStudio(tab: AvatarTab = "identity") {
    setShowAvatarPreview(false);
    setAvatarTab(tab);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, avatarStudioY - 18), animated: true });
    });
  }

  function resetAvatarRotation() {
    avatarRotationStart.current = 0;
    Animated.spring(avatarRotation, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 180 }).start();
  }

  const avatarPanResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_evt, gesture) => Math.abs(gesture.dx) > 4,
    onPanResponderGrant: () => {
      avatarRotationStart.current = avatarRotationValue.current;
    },
    onPanResponderMove: (_evt, gesture) => {
      avatarRotation.setValue(clamp(avatarRotationStart.current + gesture.dx * 0.45, -58, 58));
    },
    onPanResponderRelease: () => {
      avatarRotationStart.current = avatarRotationValue.current;
    },
  }), [avatarRotation]);

  const avatarRotateY = avatarRotation.interpolate({
    inputRange: [-60, 60],
    outputRange: ["-34deg", "34deg"],
    extrapolate: "clamp",
  });
  const avatarTiltX = avatarRotation.interpolate({
    inputRange: [-60, 0, 60],
    outputRange: ["3deg", "0deg", "3deg"],
    extrapolate: "clamp",
  });

  return (
    <View style={styles.screen}>
      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <ScreenHeader subtitle="Profile" right={
            <Pressable onPress={() => setShowSettings(true)} hitSlop={10} accessibilityLabel="Settings"
              style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: theme.panel, borderWidth: 1, borderColor: theme.border }}>
              <Ionicons name="settings-outline" size={20} color={theme.textSoft} />
            </Pressable>
          } />
        </View>

        <Modal visible={showSettings} transparent animationType="slide" onRequestClose={() => setShowSettings(false)}>
          <Pressable style={styles.modalOverlay} onPress={() => setShowSettings(false)} />
          <View style={styles.modalSheet}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, paddingBottom: 48 }}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Settings</Text>
              <Pressable onPress={() => setShowSettings(false)} style={styles.modalClose}>
                <Ionicons name="close" size={18} color={theme.textMuted} />
              </Pressable>
            </View>

            <Text style={styles.settingsLabel}>Appearance</Text>
            <View style={styles.themeRow}>
              {(["dark", "light"] as const).map((mode) => (
                <Pressable key={mode} onPress={() => setAppTheme(mode)} style={[styles.themeButton, appTheme === mode && styles.themeButtonActive]}>
                  <Ionicons name={mode === "dark" ? "moon-outline" : "sunny-outline"} size={17} color={appTheme === mode ? theme.cyan : theme.textMuted} />
                  <Text style={[styles.themeButtonText, appTheme === mode && styles.themeButtonTextActive]}>{mode === "dark" ? "Dark" : "Light"}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.settingsDivider} />
            <Text style={styles.settingsLabel}>Profile</Text>
            {(["name", "height", "weight", "age"] as const).map((field) => (
              <View key={field} style={styles.fieldRow}>
                <Text style={styles.label}>{field}</Text>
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
            <Text style={styles.settingsLabel}>Your progress</Text>
            <Pressable accessibilityRole="button" onPress={() => { setShowSettings(false); router.push("/backups"); }} style={styles.tutorialBtn}>
              <Ionicons name="cloud-upload-outline" size={16} color={theme.cyan} />
              <Text style={styles.tutorialBtnText}>Back up or restore progress</Text>
            </Pressable>
            <View style={styles.settingsDivider} />
            <Text style={styles.settingsLabel}>Optional tour</Text>
            <Pressable onPress={() => {
              setShowSettings(false);
              setTimeout(() => afterInteractions(startTutorial), 450);
            }} style={styles.tutorialBtn}>
              <Ionicons name="refresh" size={16} color={theme.cyan} />
              <Text style={styles.tutorialBtnText}>Replay the tour</Text>
            </Pressable>

            <View style={styles.settingsDivider} />
            <Text style={styles.settingsLabel}>About</Text>
            <Pressable onPress={() => { setShowSettings(false); router.push("/legal?doc=privacy"); }} style={styles.tutorialBtn}>
              <Ionicons name="shield-checkmark-outline" size={16} color={theme.cyan} />
              <Text style={styles.tutorialBtnText}>Privacy policy</Text>
            </Pressable>
            <Pressable onPress={() => { setShowSettings(false); router.push("/legal?doc=terms"); }} style={[styles.tutorialBtn, { marginTop: 8 }]}>
              <Ionicons name="document-text-outline" size={16} color={theme.cyan} />
              <Text style={styles.tutorialBtnText}>Terms of use</Text>
            </Pressable>
            </ScrollView>
          </View>
        </Modal>

        <Modal visible={showAvatarPreview} transparent animationType="fade" onRequestClose={() => setShowAvatarPreview(false)}>
          <View style={styles.avatarPreviewOverlay}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAvatarPreview(false)} />
            <View style={styles.avatarPreviewSheet}>
              <View style={styles.avatarPreviewTop}>
                <View>
                  <Text style={styles.avatarPreviewTitle}>{profile.name || "You"}</Text>
                  <Text style={styles.avatarPreviewMeta}>Level {level} · {getClassLabel(playerClass)}</Text>
                </View>
                <Pressable onPress={() => setShowAvatarPreview(false)} style={styles.modalClose}>
                  <Ionicons name="close" size={18} color={theme.textMuted} />
                </Pressable>
              </View>

              <View style={styles.avatarRotateStage}>
                <Animated.View
                  {...avatarPanResponder.panHandlers}
                  style={[
                    styles.avatarRotateObject,
                    { transform: [{ perspective: 900 }, { rotateY: avatarRotateY }, { rotateX: avatarTiltX }] },
                  ]}
                >
                  <PackAvatar avatar={avatar} size={260} showAura cheer />
                </Animated.View>
              </View>

              <Text style={styles.avatarRotateHint}>Drag left or right to rotate</Text>
              <View style={styles.avatarPreviewActions}>
                <Pressable onPress={resetAvatarRotation} style={styles.avatarGhostButton}>
                  <Ionicons name="refresh-outline" size={16} color={theme.textMuted} />
                  <Text style={styles.avatarGhostText}>Reset</Text>
                </Pressable>
                <Pressable onPress={() => openAvatarStudio("look")} style={styles.avatarPrimaryButton}>
                  <Ionicons name="color-palette-outline" size={16} color="#fff" />
                  <Text style={styles.avatarPrimaryText}>Modify</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        <SystemPanel title="Your card">
          <View style={styles.hero}>
            <Pressable onPress={() => setShowAvatarPreview(true)} style={({ pressed }) => [styles.avatarStage, pressed && styles.avatarStagePressed]}>
              <PackAvatar avatar={avatar} size={176} showAura />
              <View style={styles.levelBadge}><Text style={styles.levelBadgeText}>Level {level}</Text></View>
              <View style={styles.editAvatarBadge}>
                <Ionicons name="cube-outline" size={14} color={theme.cyan} />
                <Text style={styles.editAvatarText}>View</Text>
              </View>
            </Pressable>
            <View style={styles.heroText}>
              <Text style={styles.avatarName}>{profile.name || "You"}</Text>
              <Text style={styles.avatarClass}>{getClassLabel(playerClass)}</Text>
              <Text style={styles.levelTitle}>{levelTitle}</Text>
            </View>
          </View>
          <View style={styles.streakRow}>
            <View style={styles.streakItem}>
              <Text style={styles.streakVal}>{streak.currentStreak}</Text>
              <Text style={styles.streakLbl}>Current</Text>
            </View>
            <View style={styles.streakDivider} />
            <View style={styles.streakItem}>
              <Text style={styles.streakVal}>{streak.longestStreak}</Text>
              <Text style={styles.streakLbl}>Best</Text>
            </View>
            <View style={styles.streakDivider} />
            <View style={styles.streakItem}>
              <Text style={styles.streakVal}>{questHistory.filter((h) => h.completed).length}</Text>
              <Text style={styles.streakLbl}>Days Won</Text>
            </View>
          </View>
        </SystemPanel>

        <View style={styles.spacer} />

        <View onLayout={(event) => setAvatarStudioY(event.nativeEvent.layout.y)}>
        <SystemPanel title="Avatar">
          <View style={styles.previewWrap}>
            <Pressable onPress={() => setShowAvatarPreview(true)} style={({ pressed }) => pressed && styles.previewAvatarPressed}>
              <PackAvatar avatar={avatar} size={132} showAura />
            </Pressable>
            <View style={styles.previewInfo}>
              <Text style={styles.previewName}>{profile.name || "You"}</Text>
              <Text style={styles.previewMeta}>{getClassLabel(playerClass)}</Text>
              <Text style={styles.previewHint}>Changes update live</Text>
            </View>
          </View>

          <View style={styles.tabRow}>
            {([
              ["identity", "Identity", "person-outline"],
              ["look", "Style", "color-palette-outline"],
              ["path", "Path", "trail-sign-outline"],
            ] as const).map(([key, label, icon]) => (
              <Pressable key={key} onPress={() => setAvatarTab(key)} style={[styles.tabButton, avatarTab === key && styles.tabButtonActive]}>
                <Ionicons name={icon} size={15} color={avatarTab === key ? theme.cyan : theme.textMuted} />
                <Text style={[styles.tabText, avatarTab === key && styles.tabTextActive]}>{label}</Text>
              </Pressable>
            ))}
          </View>

          {avatarTab === "identity" && (
            <>
              <Text style={styles.label}>Avatar Type</Text>
              <View style={styles.optionRow}>
                {genderOptions.map((gender) => pill(genderLabels[gender], avatar.gender === gender, () => setGender(gender)))}
              </View>

              <Text style={styles.label}>Skin Tone</Text>
              <View style={styles.gridRow}>
                {skinOptions.map((tone) => swatch(skinToneLabels[tone], skinToneColors[tone], avatar.skinTone === tone, () => updateAvatar("skinTone", tone)))}
              </View>

              <Text style={styles.label}>Face Shape</Text>
              <View style={styles.optionRow}>
                {faceTypeOptions.map((face) => pill(faceTypeLabels[face], avatar.faceType === face, () => updateAvatar("faceType", face)))}
              </View>

              <Text style={styles.label}>Eye Color</Text>
              <View style={styles.gridRow}>
                {eyeColorOptions.map((eye) => swatch(eyeColorLabels[eye], eyeColorValues[eye], avatar.eyeColor === eye, () => updateAvatar("eyeColor", eye)))}
              </View>
            </>
          )}

          {avatarTab === "look" && (
            <>
              <Text style={styles.label}>Hair Color</Text>
              <View style={styles.gridRow}>
                {hairColorOptions.map((hair) => swatch(hairColorLabels[hair], hairColorValues[hair], avatar.hairColor === hair, () => updateAvatar("hairColor", hair)))}
              </View>

              <Text style={styles.label}>Hair Style</Text>
              <View style={styles.optionRow}>
                {(avatar.gender === "female" ? femaleHairStyleOptions : maleHairStyleOptions).map((hair) => pill(hairStyleLabels[hair], avatar.hairStyle === hair, () => updateAvatar("hairStyle", hair)))}
              </View>

              {avatar.gender !== "female" && (
                <>
                  <Text style={styles.label}>Facial Hair</Text>
                  <View style={styles.optionRow}>
                    {beardStyleOptions.map((beard) => pill(beardStyleLabels[beard], avatar.beardStyle === beard, () => updateAvatar("beardStyle", beard)))}
                  </View>
                </>
              )}

              <Text style={styles.label}>Outfit</Text>
              <View style={styles.gridRow}>
                {(avatar.gender === "female" ? femaleOutfitOptions : maleOutfitOptions).map((outfit) => {
                  const needsXp = avatar.gender !== "female" ? (outfit === "hunter" ? 200 : outfit === "shadow" ? 500 : 0) : 0;
                  const locked = xp < needsXp;
                  return (
                    <Pressable
                      key={outfit}
                      onPress={() => !locked && updateAvatar("outfitStyle", outfit)}
                      style={[styles.outfitButton, avatar.outfitStyle === outfit && styles.swatchButtonActive, locked && styles.choiceButtonLocked]}
                    >
                      <View style={[styles.outfitStripe, { backgroundColor: outfitColors[outfit] }]} />
                      <Text style={[styles.swatchText, avatar.outfitStyle === outfit && styles.choiceTextActive, locked && styles.choiceTextLocked]}>{outfitStyleLabels[outfit]}</Text>
                      {locked && <Text style={styles.outfitNeeds}>{needsXp} XP</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}

          {avatarTab === "path" && (
            !classQuestUnlocked ? (
              <View style={styles.lockedBox}>
                <Text style={styles.lockedTitle}>Classes open at 120 XP</Text>
                <Text style={styles.lockedDesc}>Keep finishing challenges. Your class will match what you train most.</Text>
                <View style={styles.lockedProgress}>
                  <View style={[styles.lockedFill, { width: `${Math.min(100, (xp / 120) * 100)}%` }]} />
                </View>
                <Text style={styles.lockedXp}>{xp} / 120 XP</Text>
              </View>
            ) : (
              <>
                <Text style={styles.classInfo}>Top pull: <Text style={styles.hl}>{topCandidates.map((c) => c.name).join(" and ")}</Text></Text>
                <View style={styles.classGrid}>
                  {CLASS_OPTIONS.filter((cls) => !cls.requires || xp >= cls.requires).map((cls) => {
                    const active = playerClass === cls.name;
                    return (
                      <Pressable key={cls.name} onPress={() => handleClassPick(cls.name)} style={[styles.classCard, active && { borderColor: cls.color, backgroundColor: `${cls.color}12` }]}>
                        <View style={[styles.classMark, { backgroundColor: `${cls.color}18`, borderColor: cls.color }]}>
                          <Text style={[styles.classIcon, { color: cls.color }]}>{cls.icon}</Text>
                        </View>
                        <View style={styles.classBody}>
                          <Text style={[styles.className, { color: active ? cls.color : theme.text }]}>{cls.name}</Text>
                          <Text style={styles.classDesc}>{cls.desc}</Text>
                          {active && <Text style={[styles.classActive, { color: cls.color }]}>Active class</Text>}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )
          )}
        </SystemPanel>
        </View>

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
  spacer: { height: 16 },
  hero: { alignItems: "center", gap: 8 },
  avatarStage: { alignItems: "center", justifyContent: "center", position: "relative", minHeight: 184 },
  avatarStagePressed: { opacity: 0.86, transform: [{ scale: 0.98 }] },
  heroText: { alignItems: "center", marginTop: -6 },
  levelBadge: { position: "absolute", bottom: 10, right: 18, backgroundColor: theme.blue, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, borderWidth: 2, borderColor: theme.panel },
  levelBadgeText: { color: "#fff", fontSize: 11, fontWeight: "700", letterSpacing: 0.5 },
  editAvatarBadge: { position: "absolute", bottom: 10, left: 18, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: theme.panelStrong, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: theme.chipBorder },
  editAvatarText: { color: theme.cyan, fontSize: 11, fontWeight: "700" },
  avatarName: { textAlign: "center", color: theme.text, fontSize: 22, fontWeight: "700", marginBottom: 3 },
  avatarClass: { textAlign: "center", color: theme.cyan, fontSize: 13, fontWeight: "700", letterSpacing: 0.3, },
  levelTitle: { color: theme.textDim, fontSize: 12, marginTop: 4 },
  streakRow: { flexDirection: "row", justifyContent: "space-around", alignItems: "center", marginTop: 18, backgroundColor: theme.panelSoft, borderRadius: 14, borderWidth: 1, borderColor: theme.borderSoft, paddingVertical: 14 },
  streakItem: { alignItems: "center", flex: 1 },
  streakDivider: { width: 1, height: 32, backgroundColor: theme.border },
  streakVal: { color: theme.text, fontSize: 21, fontWeight: "700" },
  streakLbl: { color: theme.textDim, fontSize: 10, fontWeight: "700", letterSpacing: 0.3, marginTop: 3 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)" },
  modalSheet: { maxHeight: "90%", backgroundColor: theme.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, borderColor: theme.borderStrong },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.borderStrong, alignSelf: "center", marginBottom: 20 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { color: theme.text, fontSize: 20, fontWeight: "700" },
  modalClose: { width: 32, height: 32, borderRadius: 16, backgroundColor: theme.chipBg, borderWidth: 1, borderColor: theme.chipBorder, alignItems: "center", justifyContent: "center" },
  avatarPreviewOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.72)", justifyContent: "center", padding: 18 },
  avatarPreviewSheet: { borderRadius: 24, borderWidth: 1, borderColor: theme.borderStrong, backgroundColor: theme.bg, padding: 18, overflow: "hidden" },
  avatarPreviewTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  avatarPreviewTitle: { color: theme.text, fontSize: 22, fontWeight: "700" },
  avatarPreviewMeta: { color: theme.cyan, fontSize: 12, fontWeight: "700", letterSpacing: 0.3, marginTop: 3 },
  avatarRotateStage: { height: 360, alignItems: "center", justifyContent: "center", borderRadius: 20, backgroundColor: theme.panelSoft, borderWidth: 1, borderColor: theme.borderSoft, marginBottom: 12 },
  avatarRotateObject: { alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 18 }, elevation: 14 },
  avatarRotateHint: { color: theme.textDim, fontSize: 12, textAlign: "center", marginBottom: 14 },
  avatarPreviewActions: { flexDirection: "row", gap: 10 },
  avatarGhostButton: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: 13, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.panelStrong, paddingVertical: 12 },
  avatarGhostText: { color: theme.textMuted, fontWeight: "700", fontSize: 13 },
  avatarPrimaryButton: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: 13, backgroundColor: theme.blue, paddingVertical: 12 },
  avatarPrimaryText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  settingsLabel: { color: theme.cyan, fontWeight: "700", fontSize: 11, letterSpacing: 0.3, marginBottom: 12 },
  settingsDivider: { height: 1, backgroundColor: theme.borderSoft, marginVertical: 20 },
  themeRow: { flexDirection: "row", gap: 10 },
  themeButton: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: theme.border, borderRadius: 12, paddingVertical: 12 },
  themeButtonActive: { backgroundColor: theme.chipBg, borderColor: theme.cyan },
  themeButtonText: { color: theme.textMuted, fontWeight: "700" },
  themeButtonTextActive: { color: theme.cyan },
  fieldRow: { marginBottom: 12 },
  label: { color: theme.cyan, fontWeight: "700", fontSize: 11, letterSpacing: 0.3, marginBottom: 8, },
  input: { backgroundColor: theme.panelStrong, color: theme.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: theme.borderStrong, fontSize: 15 },
  previewWrap: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 16, backgroundColor: theme.panelSoft, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: theme.borderSoft },
  previewAvatarPressed: { opacity: 0.86, transform: [{ scale: 0.98 }] },
  previewInfo: { flex: 1 },
  previewName: { color: theme.text, fontWeight: "700", fontSize: 18, marginBottom: 4 },
  previewMeta: { color: theme.cyan, fontWeight: "700", fontSize: 12, letterSpacing: 0.3, marginBottom: 6 },
  previewHint: { color: theme.textDim, fontSize: 11 },
  tabRow: { flexDirection: "row", gap: 8, marginBottom: 18 },
  tabButton: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderColor: theme.border, borderRadius: 12, paddingVertical: 10, backgroundColor: theme.panelStrong },
  tabButtonActive: { borderColor: theme.cyan, backgroundColor: theme.chipBg },
  tabText: { color: theme.textMuted, fontSize: 12, fontWeight: "700" },
  tabTextActive: { color: theme.cyan },
  optionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  gridRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  choiceButton: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.panelStrong },
  choiceButtonActive: { backgroundColor: theme.chipBg, borderColor: theme.cyan },
  choiceButtonLocked: { opacity: 0.45 },
  choiceText: { color: theme.textMuted, fontWeight: "700", fontSize: 12 },
  choiceTextActive: { color: theme.cyan },
  choiceTextLocked: { color: theme.textDim },
  swatchButton: { width: "48%", minHeight: 46, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.panelStrong },
  swatchButtonActive: { borderColor: theme.cyan, backgroundColor: theme.chipBg },
  swatchDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,255,255,0.22)" },
  swatchText: { color: theme.textMuted, fontWeight: "700", fontSize: 12, flexShrink: 1 },
  outfitButton: { width: "48%", minHeight: 50, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.panelStrong },
  outfitStripe: { width: 7, height: 28, borderRadius: 999 },
  lockedBox: { alignItems: "center", paddingVertical: 14 },
  lockedTitle: { color: theme.text, fontSize: 18, fontWeight: "700", marginTop: 8, marginBottom: 6 },
  lockedDesc: { color: theme.textMuted, fontSize: 14, textAlign: "center", lineHeight: 20, marginBottom: 16 },
  lockedProgress: { width: "100%", height: 8, backgroundColor: theme.border, borderRadius: 999, overflow: "hidden", marginBottom: 8 },
  lockedFill: { height: "100%", backgroundColor: theme.cyan, borderRadius: 999 },
  lockedXp: { color: theme.textMuted, fontSize: 13 },
  outfitNeeds: { color: theme.textMuted, fontSize: 11, marginLeft: "auto" },
  classInfo: { color: theme.textMuted, fontSize: 14, lineHeight: 20, marginBottom: 14 },
  hl: { color: theme.cyan, fontWeight: "700" },
  classGrid: { gap: 10 },
  classCard: { flexDirection: "row", gap: 12, backgroundColor: theme.panelStrong, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: theme.border },
  classMark: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  classIcon: { fontSize: 15, fontWeight: "700" },
  classBody: { flex: 1 },
  className: { fontSize: 16, fontWeight: "700", marginBottom: 4 },
  classDesc: { color: theme.textMuted, fontSize: 12, lineHeight: 17, marginBottom: 6 },
  classActive: { fontSize: 10, fontWeight: "700", letterSpacing: 0.3, },
  tutorialBtn: { flexDirection: "row", gap: 8, backgroundColor: "rgba(103,232,249,0.08)", borderWidth: 1, borderColor: "rgba(103,232,249,0.3)", borderRadius: 12, paddingVertical: 12, alignItems: "center", justifyContent: "center" },
  tutorialBtnText: { color: theme.cyan, fontWeight: "700", fontSize: 14 },
});
