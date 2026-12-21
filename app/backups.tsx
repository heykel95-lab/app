import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SocialAPI, type SocialUser } from "../lib/social";
import { captureProgress, getRecoveryPoint, restoreProgress } from "../lib/progress-recovery";
import { type ProgressBackup } from "../backend/src/progress-backup";
import { useSystemTheme } from "../hooks/use-system-theme";
import { useStoreReady } from "../hooks/use-store-ready";

function describe(backup: ProgressBackup) {
  const d = backup.data;
  return `${d.missions.length} tasks · ${d.goals.length} goals · ${d.notes.length} notes · ${d.xp} XP`;
}

export default function BackupsScreen() {
  const theme = useSystemTheme();
  const ready = useStoreReady();
  const insets = useSafeAreaInsets();
  const s = styles(theme);
  const scroll = useRef<ScrollViewInstance>(null);
  const [user, setUser] = useState<SocialUser | null>(null);
  const [backup, setBackup] = useState<ProgressBackup | null>(null);
  const [recovery, setRecovery] = useState<ProgressBackup | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState<"save" | "restore" | "undo" | null>(null);

  async function load(account: SocialUser) {
    setLoaded(false);
    setRecovery(await getRecoveryPoint(account.id));
    setBackup(await SocialAPI.getBackup());
    setLoaded(true);
  }
  async function run(action: () => Promise<void>) {
    setBusy(true); setError(""); setMessage("");
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : "Could not complete this action. Please try again."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    if (!ready) return;
    let active = true;
    setBusy(true);
    (async () => {
      const account = await SocialAPI.getCachedUser();
      if (!active) return;
      setUser(account);
      if (account) await load(account);
    })().catch(e => { if (active) setError(e instanceof Error ? e.message : "Could not load your backup."); }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [ready]);

  async function perform() {
    if (!user || !confirm) return;
    const action = confirm;
    setConfirm(null);
    await run(async () => {
      const current = await SocialAPI.getCachedUser();
      if (current?.id !== user.id) throw new Error("Your account changed. Reopen Backups before continuing.");
      if (action === "save") {
        const saved = await SocialAPI.saveBackup(captureProgress(), backup?.savedAt ?? null);
        if (!saved) throw new Error("The server did not confirm your backup. Please refresh and check.");
        setBackup(saved);
        setMessage("Backup saved to your account. You can restore it on another device.");
      } else {
        const source = action === "undo" ? recovery : backup;
        if (!source) throw new Error("There is no backup to restore.");
        await restoreProgress(source, user.id, action === "undo");
        setRecovery(await getRecoveryPoint(user.id));
        setMessage(action === "undo" ? "Your previous device progress is restored." : "Progress restored. Photos are not included. Set up task reminders again on this device.");
      }
    });
  }
  const button = (label: string, onPress: () => void, disabled = false, secondary = false) => <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || busy }} disabled={disabled || busy} onPress={onPress} style={[secondary ? s.secondary : s.button, (disabled || busy) && s.disabled]}><Text style={secondary ? s.link : s.buttonText}>{label}</Text></Pressable>;

  return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView ref={scroll} onContentSizeChange={() => { if (confirm) scroll.current?.scrollToEnd({ animated: true }); }} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" disabled={busy} onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)")} style={s.back}><Ionicons name="arrow-back" size={22} color={theme.text} /><Text style={s.body}>Back</Text></Pressable>
      <Text accessibilityRole="header" style={s.title}>Backups</Text>
      <Text style={s.body}>Your day-to-day progress stays on this device. Save a backup to your account when you want a copy you can restore elsewhere.</Text>
      <View style={s.card}>
        <Text style={s.heading}>You choose what gets saved</Text>
        <Text style={s.body}>A backup includes your tasks, note text, goals, challenges, profile, avatar and progress. Attached photos and device reminders are not included.</Text>
        <Text style={s.body}>Backups are manual. Saving replaces your account’s previous backup; it does not merge changes from other devices.</Text>
      </View>
      {!ready || busy ? <ActivityIndicator color={theme.glow} accessibilityLabel="Working on your backup" /> : null}
      {!!error && <View accessibilityRole="alert" style={s.card}><Text style={s.error}>{error}</Text>{user && button("Refresh backup", () => run(() => load(user)), false, true)}</View>}
      {!!message && <Text accessibilityLiveRegion="polite" style={s.message}>{message}</Text>}
      {ready && !user ? <View style={s.card}>
        <Text style={s.heading}>Sign in to your account</Text>
        <Text style={s.body}>Use the same account as Friends. You can create one in the Friends tab after setting up your first challenge.</Text>
        <TextInput accessibilityLabel="Email address" placeholder="Email address" placeholderTextColor={theme.textMuted} keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail} style={s.input} editable={!busy} />
        <TextInput accessibilityLabel="Password" placeholder="Password" placeholderTextColor={theme.textMuted} secureTextEntry autoComplete="current-password" value={password} onChangeText={setPassword} style={s.input} editable={!busy} />
        {button("Sign in", () => run(async () => {
          const result = await SocialAPI.login(email.trim(), password);
          if (!result.token || !result.user) throw new Error(result.error || "Could not sign in.");
          setPassword(""); setUser(result.user); await load(result.user);
        }), !email.trim() || !password)}
      </View> : user ? <>
        <View style={s.card}>
          <Text style={s.heading}>Account backup</Text><Text style={s.body}>{user.email}</Text>
          {loaded ? backup ? <><Text style={s.body}>Saved {new Date(backup.savedAt).toLocaleString("en-GB")}</Text><Text style={s.body}>{describe(backup)}</Text></> : <Text style={s.body}>No backup saved yet.</Text> : <Text style={s.body}>Your account backup has not been loaded.</Text>}
          {button(backup ? "Replace account backup" : "Save a backup", () => setConfirm("save"), !loaded)}
          {button("Restore this backup", () => setConfirm("restore"), !loaded || !backup, true)}
        </View>
        {recovery && <View style={s.card}><Text style={s.heading}>Before your last restore</Text><Text style={s.body}>A safety copy of your previous progress is kept on this device.</Text><Text style={s.body}>{describe(recovery)}</Text>{button("Undo last restore", () => setConfirm("undo"), false, true)}</View>}
        {button("Use a different account", () => run(async () => { await SocialAPI.logout(); setUser(null); setLoaded(false); setBackup(null); setRecovery(null); setConfirm(null); }), false, true)}
      </> : null}
      {confirm && <View accessibilityRole="alert" style={[s.card, s.confirm]}>
        <Text style={s.heading}>{confirm === "save" ? "Save this device’s progress?" : confirm === "restore" ? "Replace this device’s progress?" : "Return to your previous progress?"}</Text>
        <Text style={s.body}>{confirm === "save" ? "This sends the data listed above to your account and replaces any previous account backup." : "Tasks, notes, goals and progress will be replaced. Scheduled reminders will be cleared. This does not change your account backup."}</Text>
        {button(confirm === "save" ? "Confirm save" : "Confirm restore", perform)}
        {button("Cancel", () => setConfirm(null), false, true)}
      </View>}
      <Pressable accessibilityRole="link" onPress={() => router.push("/legal?doc=privacy")} style={s.secondary}><Text style={s.link}>Privacy policy</Text></Pressable>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const styles = (t: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.bg }, content: { paddingHorizontal: 22, gap: 18, width: "100%", maxWidth: 600, alignSelf: "center" },
  back: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 }, title: { color: t.text, fontSize: 30, fontWeight: "700" },
  heading: { color: t.text, fontSize: 18, fontWeight: "600" }, body: { color: t.textMuted, fontSize: 15, lineHeight: 23 },
  card: { backgroundColor: t.panel, padding: 18, borderRadius: 18, borderWidth: 1, borderColor: t.border, gap: 12 },
  input: { backgroundColor: t.bg, color: t.text, padding: 14, fontSize: 16, borderRadius: 12, borderWidth: 1, borderColor: t.borderStrong },
  button: { backgroundColor: t.action, minHeight: 50, padding: 15, borderRadius: 12, alignItems: "center", justifyContent: "center" }, buttonText: { color: "#fff", fontSize: 16, fontWeight: "600", textAlign: "center" },
  secondary: { minHeight: 48, padding: 12, alignItems: "center", justifyContent: "center" }, link: { color: t.glow, fontSize: 15, textAlign: "center" },
  error: { color: t.danger, fontSize: 15, lineHeight: 23 }, message: { color: t.text, fontSize: 15, lineHeight: 23 }, disabled: { opacity: 0.45 }, confirm: { borderColor: t.glow },
});
