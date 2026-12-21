import React, { useCallback, useEffect, useState } from "react";
import {
  Alert, KeyboardAvoidingView, Modal, Platform, Pressable,
  RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import ScreenHeader from "../../components/ScreenHeader";
import GradientHero from "../../components/GradientHero";
import { fonts } from "../../constants/typography";
import { useSystemTheme } from "../../hooks/use-system-theme";
import { useGameStore, getClassLabel } from "../../stores/game-store";
import { SocialAPI, Friendship, SharedItem, SocialUser } from "../../lib/social";

// ── Constants ─────────────────────────────────────────────────────────────────
const AURA_COLORS = ["#4a7090","#38bdf8","#4ade80","#facc15","#f97316","#a78bfa"];

type IconName = React.ComponentProps<typeof Ionicons>["name"];
const TYPE_META: Record<string, { label: string; icon: IconName }> = {
  task: { label: "Task", icon: "checkbox-outline" },
  note: { label: "Note", icon: "document-text-outline" },
  challenge: { label: "Challenge", icon: "flag-outline" },
  goal: { label: "Goal", icon: "navigate-outline" },
};

// ── Friend card ───────────────────────────────────────────────────────────────
function FriendCard({ user, action }: { user: any; action?: React.ReactNode }) {
  const theme = useSystemTheme();
  const col   = AURA_COLORS[Math.min(user.aura_level ?? 0, 5)];
  return (
    <View style={{
      flexDirection:"row", alignItems:"center", gap:12, padding:14,
      backgroundColor:theme.panel, borderRadius:16, borderWidth:1, borderColor:theme.borderSoft, marginBottom:8,
    }}>
      <View style={{ width:46, height:46, borderRadius:23, backgroundColor:col+"22",
        borderWidth:2, borderColor:col, alignItems:"center", justifyContent:"center" }}>
        <Text style={{fontSize:16, fontWeight: "700", color:col}}>{(user.display_name ?? "?").trim().slice(0, 1).toUpperCase()}</Text>
      </View>
      <View style={{flex:1}}>
        <Text style={{color:theme.text, fontWeight: "700", fontSize:14}}>{user.display_name}</Text>
        {user.xp !== undefined && (
          <Text style={{color:col, fontSize:11, fontWeight:"700", marginTop:2}}>
            {getClassLabel(user.player_class ?? "Unawakened")} · {user.xp ?? 0} XP
          </Text>
        )}
      </View>
      {action}
    </View>
  );
}

// ── Auth Screen ───────────────────────────────────────────────────────────────
type AuthView = "landing" | "login" | "register" | "forgot" | "forgot_sent";

// Account sheet: sign out, or delete the account and all its data (store requirement).
function AccountSheet({ visible, user, onClose, onSignedOut }: {
  visible: boolean; user: SocialUser | null; onClose: () => void; onSignedOut: () => void;
}) {
  const theme = useSystemTheme();
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function close() { setConfirming(false); setPassword(""); setError(""); onClose(); }

  async function signOut() { await SocialAPI.logout(); onSignedOut(); }

  async function deleteAccount() {
    setBusy(true); setError("");
    try {
      const res = await SocialAPI.deleteAccount(password);
      if (res.ok) { setConfirming(false); setPassword(""); onSignedOut(); }
      else setError(res.error ?? "Could not delete the account. Try again.");
    } catch {
      setError("No connection. Try again when you are online.");
    } finally { setBusy(false); }
  }

  const btn = { paddingVertical: 13, borderRadius: 12, alignItems: "center" as const, borderWidth: 1 };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={{ flex: 1, backgroundColor: "rgba(10,12,20,0.55)", justifyContent: "center", padding: 24 }} onPress={close}>
        <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: theme.panelStrong, borderRadius: 20, padding: 20, gap: 12, borderWidth: 1, borderColor: theme.border }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: "700" }}>Account</Text>
            <Pressable onPress={close} hitSlop={12} accessibilityLabel="Close"><Ionicons name="close" size={22} color={theme.textMuted} /></Pressable>
          </View>
          {user && <Text style={{ color: theme.textMuted, fontSize: 14 }}>{user.display_name} · {user.email}</Text>}
          {!confirming ? (
            <>
              <Pressable onPress={signOut} style={[btn, { borderColor: theme.border, backgroundColor: theme.panel }]}>
                <Text style={{ color: theme.text, fontWeight: "600", fontSize: 15 }}>Sign out</Text>
              </Pressable>
              <Pressable onPress={() => setConfirming(true)} style={[btn, { borderColor: theme.danger + "55" }]}>
                <Text style={{ color: theme.danger, fontWeight: "600", fontSize: 15 }}>Delete account</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={{ color: theme.textSoft, fontSize: 14, lineHeight: 20 }}>
                This permanently deletes your account, friends, shared items and account backup. Your progress on this phone stays. Enter your password to confirm.
              </Text>
              <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" placeholderTextColor={theme.textDim}
                style={{ backgroundColor: theme.panel, color: theme.text, borderRadius: 12, borderWidth: 1, borderColor: theme.borderStrong, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 }} />
              {!!error && <Text style={{ color: theme.danger, fontSize: 13 }}>{error}</Text>}
              <Pressable disabled={!password || busy} onPress={deleteAccount} style={[btn, { borderColor: theme.danger, backgroundColor: theme.danger, opacity: !password || busy ? 0.5 : 1 }]}>
                <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>{busy ? "Deleting…" : "Delete permanently"}</Text>
              </Pressable>
              <Pressable onPress={() => { setConfirming(false); setPassword(""); setError(""); }} style={{ alignItems: "center", padding: 6 }}>
                <Text style={{ color: theme.textMuted, fontSize: 14 }}>Cancel</Text>
              </Pressable>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function AuthScreen({ onSuccess }: { onSuccess: () => void }) {
  const theme = useSystemTheme();
  const [view, setView] = useState<AuthView>("landing");
  const [email, setEmail]         = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword]   = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [loading, setLoading]     = useState(false);

  const s = StyleSheet.create({
    screen:    { flex:1, backgroundColor:theme.bg, padding:24, justifyContent:"center" },
    title:     { color:theme.text, fontFamily: fonts.extrabold, fontSize:26, marginBottom:6, letterSpacing: -0.5 },
    subtitle:  { color:theme.textMuted, fontSize:13, lineHeight:20, marginBottom:28 },
    input:     { borderWidth:1, borderColor:theme.borderSoft, borderRadius:12, paddingHorizontal:14,
                 paddingVertical:13, color:theme.text, fontSize:14, marginBottom:12, backgroundColor:theme.panelStrong },
    btn:       { borderRadius:16, paddingVertical:16, alignItems:"center" as const, marginTop:4 },
    link:      { paddingVertical:10, alignItems:"center" as const },
  });

  async function doRegister() {
    if (!email.trim() || !displayName.trim() || !password) {
      Alert.alert("Missing fields", "Please fill in all fields."); return;
    }
    if (password.length < 8) {
      Alert.alert("Weak password", "Password must be at least 8 characters."); return;
    }
    if (password !== confirmPw) {
      Alert.alert("Passwords don't match", "Please check your confirmation password."); return;
    }
    setLoading(true);
    try {
      const res = await SocialAPI.register(email.trim(), displayName.trim(), password);
      if (res.error) Alert.alert("Registration failed", res.error);
      else onSuccess();
    } catch { Alert.alert("Network error", "Could not reach the server. Check your connection."); }
    setLoading(false);
  }

  async function doLogin() {
    if (!email.trim() || !password) { Alert.alert("Missing fields", "Enter your email and password."); return; }
    setLoading(true);
    try {
      const res = await SocialAPI.login(email.trim(), password);
      if (res.error) Alert.alert("Sign in failed", res.error);
      else onSuccess();
    } catch { Alert.alert("Network error", "Could not reach the server. Check your connection."); }
    setLoading(false);
  }

  async function doForgot() {
    if (!email.trim()) { Alert.alert("Enter your email", "We need your email to send a reset link."); return; }
    setLoading(true);
    try {
      await SocialAPI.forgotPassword(email.trim());
      setView("forgot_sent");
    } catch { Alert.alert("Network error", "Could not reach the server."); }
    setLoading(false);
  }

  // Landing
  if (view === "landing") return (
    <ScrollView style={{flex:1,backgroundColor:theme.bg}} contentContainerStyle={{padding:20,paddingBottom:40,width:"100%",maxWidth:560,alignSelf:"center"}}>
      <ScreenHeader subtitle="Friends" caption="Keep each other going"/>
      <GradientHero>
        <View style={{width:56,height:56,borderRadius:18,backgroundColor:"rgba(255,255,255,0.16)",alignItems:"center",justifyContent:"center",marginBottom:16}}>
          <Ionicons name="people" size={28} color="#fff"/>
        </View>
        <Text style={{color:"#fff",fontFamily:fonts.extrabold,fontSize:24,letterSpacing:-0.4,marginBottom:6}}>Progress is easier together</Text>
        <Text style={{color:"rgba(255,255,255,0.85)",fontSize:15,lineHeight:22}}>Invite friends, share challenges and cheer each other on.</Text>
      </GradientHero>
      <View style={{backgroundColor:theme.panel,borderRadius:24,borderWidth:1,borderColor:theme.border,boxShadow:theme.shadow,padding:20,marginTop:16,gap:16}}>
        {([
          ["trophy-outline","Share challenges","Send a challenge to a friend and see who finishes first."],
          ["stats-chart-outline","See each other's progress","Levels, streaks and XP side by side."],
          ["chatbubble-ellipses-outline","Leave notes","A short message when someone needs a push."],
        ] as const).map(([icon,title,body]) => (
          <View key={title} style={{flexDirection:"row",gap:14,alignItems:"flex-start"}}>
            <View style={{width:40,height:40,borderRadius:13,backgroundColor:theme.chipBg,alignItems:"center",justifyContent:"center"}}>
              <Ionicons name={icon} size={20} color={theme.glow}/>
            </View>
            <View style={{flex:1}}>
              <Text style={{color:theme.text,fontFamily:fonts.bold,fontSize:15}}>{title}</Text>
              <Text style={{color:theme.textMuted,fontSize:14,lineHeight:20,marginTop:2}}>{body}</Text>
            </View>
          </View>
        ))}
      </View>
      <Pressable onPress={() => setView("register")} style={[s.btn, {backgroundColor:theme.blue, width:"100%", marginTop:20, marginBottom:12, boxShadow:theme.shadowStrong}]}>
        <Text style={{color:"#fff", fontFamily:fonts.bold, fontSize:15}}>Create free account</Text>
      </Pressable>
      <Pressable onPress={() => setView("login")} style={[s.btn, {borderWidth:1, borderColor:theme.borderStrong, backgroundColor:theme.panel, width:"100%"}]}>
        <Text style={{color:theme.text, fontFamily:fonts.bold, fontSize:15}}>I already have an account</Text>
      </Pressable>
    </ScrollView>
  );

  // Register
  if (view === "register") return (
    <KeyboardAvoidingView style={{flex:1,backgroundColor:theme.bg}} behavior={Platform.OS==="ios"?"padding":undefined}>
      <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => setView("landing")} style={{marginBottom:20}}>
          <Text style={{color:theme.cyan, fontSize:15}}>← Back</Text>
        </Pressable>
        <Text style={s.title}>Create account</Text>
        <Text style={s.subtitle}>Connect with friends. Your tasks stay on this device unless you save an account backup in Profile settings.</Text>
        <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Display name (e.g. Heykel)"
          placeholderTextColor={theme.textDim} style={s.input}/>
        <TextInput value={email} onChangeText={setEmail} placeholder="Email address"
          placeholderTextColor={theme.textDim} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          style={s.input}/>
        <TextInput value={password} onChangeText={setPassword} placeholder="Password (min 8 characters)"
          placeholderTextColor={theme.textDim} secureTextEntry style={s.input}/>
        <TextInput value={confirmPw} onChangeText={setConfirmPw} placeholder="Confirm password"
          placeholderTextColor={theme.textDim} secureTextEntry style={s.input}/>
        <Pressable onPress={doRegister} disabled={loading}
          style={[s.btn, {backgroundColor:theme.blue, opacity:loading?0.6:1}]}>
          <Text style={{color:"#fff", fontWeight: "700", fontSize:15}}>{loading?"Creating…":"Create account"}</Text>
        </Pressable>
        <Text style={{color:theme.textMuted, fontSize:12, lineHeight:18, textAlign:"center", marginTop:4}}>
          By creating an account you agree to the{" "}
          <Text onPress={() => router.push("/legal?doc=terms")} style={{color:theme.glow, fontWeight:"600"}}>terms of use</Text>
          {" "}and the{" "}
          <Text onPress={() => router.push("/legal?doc=privacy")} style={{color:theme.glow, fontWeight:"600"}}>privacy policy</Text>.
        </Text>
        <Pressable onPress={() => setView("login")} style={s.link}>
          <Text style={{color:theme.cyan, fontSize:13}}>Already have an account? Sign in</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Login
  if (view === "login") return (
    <KeyboardAvoidingView style={{flex:1,backgroundColor:theme.bg}} behavior={Platform.OS==="ios"?"padding":undefined}>
      <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => setView("landing")} style={{marginBottom:20}}>
          <Text style={{color:theme.cyan, fontSize:15}}>← Back</Text>
        </Pressable>
        <Text style={s.title}>Sign in</Text>
        <Text style={s.subtitle}>Welcome back.</Text>
        <TextInput value={email} onChangeText={setEmail} placeholder="Email address"
          placeholderTextColor={theme.textDim} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          style={s.input}/>
        <TextInput value={password} onChangeText={setPassword} placeholder="Password"
          placeholderTextColor={theme.textDim} secureTextEntry style={s.input}/>
        <Pressable onPress={doLogin} disabled={loading}
          style={[s.btn, {backgroundColor:theme.blue, opacity:loading?0.6:1}]}>
          <Text style={{color:"#fff", fontWeight: "700", fontSize:15}}>{loading?"Signing in…":"Sign in"}</Text>
        </Pressable>
        <Pressable onPress={() => setView("forgot")} style={s.link}>
          <Text style={{color:theme.cyan, fontSize:13}}>Forgot password?</Text>
        </Pressable>
        <Pressable onPress={() => setView("register")} style={s.link}>
          <Text style={{color:theme.textDim, fontSize:13}}>No account? Create one</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Forgot password
  if (view === "forgot") return (
    <KeyboardAvoidingView style={{flex:1,backgroundColor:theme.bg}} behavior={Platform.OS==="ios"?"padding":undefined}>
      <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
        <Pressable onPress={() => setView("login")} style={{marginBottom:20}}>
          <Text style={{color:theme.cyan, fontSize:15}}>← Back</Text>
        </Pressable>
        <Text style={s.title}>Forgot Password?</Text>
        <Text style={s.subtitle}>Enter your email and we&apos;ll send you a link to reset your password.</Text>
        <TextInput value={email} onChangeText={setEmail} placeholder="Email address"
          placeholderTextColor={theme.textDim} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          style={s.input}/>
        <Pressable onPress={doForgot} disabled={loading}
          style={[s.btn, {backgroundColor:theme.blue, opacity:loading?0.6:1}]}>
          <Text style={{color:"#fff", fontWeight: "700", fontSize:15}}>{loading?"Sending…":"Send reset link"}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Forgot sent confirmation
  return (
    <View style={[s.screen, {alignItems:"center"}]}>
      <Ionicons name="mail-outline" size={48} color={theme.glow} style={{ marginBottom:16 }}/>
      <Text style={[s.title, {textAlign:"center"}]}>Check your email</Text>
      <Text style={[s.subtitle, {textAlign:"center"}]}>
        If an account exists for <Text style={{color:theme.cyan}}>{email}</Text>, a reset link has been sent.{"\n\n"}
        Check your inbox (and spam folder). The link expires in 1 hour.
      </Text>
      <Pressable onPress={() => setView("login")} style={[s.btn, {backgroundColor:theme.blue, width:"100%"}]}>
        <Text style={{color:"#fff", fontWeight: "700", fontSize:15}}>Back to Sign In</Text>
      </Pressable>
    </View>
  );
}

// ── Share modal ───────────────────────────────────────────────────────────────
function ShareModal({ friend, onClose }: { friend: Friendship; onClose: () => void }) {
  const theme  = useSystemTheme();
  const store  = useGameStore();
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent]       = useState<string[]>([]);

  const shareables = [
    ...(store.missions ?? []).filter(m => !m.done).map(m => ({
      type:"task" as const, title:m.title, id:String(m.id),
      badge: "Task",
    })),
    ...(store.notes ?? []).map(n => ({
      type:"note" as const, title:n.title||"Untitled", body:n.body, id:String(n.id), badge:"Note",
    })),
    ...(store.dailyChallenges ?? []).map(c => ({
      type:"challenge" as const, title:c.title, id:String(c.id), badge:"Challenge",
    })),
    ...(store.goals ?? []).filter(g => !g.terminatedAt).map(g => ({
      type:"goal" as const, title:g.title, id:String(g.id), badge:"Goal",
    })),
  ];

  async function doShare(item: typeof shareables[0]) {
    setSending(true);
    try {
      const res = await SocialAPI.shareItem(friend.user_id, item.type, item.title, (item as any).body, message.trim()||undefined);
      if (res.ok) setSent(p => [...p, item.id]);
      else Alert.alert("Error", res.error ?? "Could not share");
    } catch { Alert.alert("Error", "Network error"); }
    setSending(false);
  }

  const LABELS: Record<string,string> = { task:"Tasks", note:"Notes", challenge:"Challenges", goal:"Goals" };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={{flex:1, backgroundColor:"rgba(0,0,0,0.6)", justifyContent:"flex-end"}}>
        <View style={{backgroundColor:theme.bg, borderTopLeftRadius:28, borderTopRightRadius:28,
          padding:20, maxHeight:"85%", borderTopWidth:1, borderColor:theme.borderStrong}}>
          <View style={{flexDirection:"row", justifyContent:"space-between", alignItems:"center", marginBottom:14}}>
            <Text style={{color:theme.text, fontWeight: "700", fontSize:17}}>Share with {friend.display_name}</Text>
            <Pressable onPress={onClose} hitSlop={16} accessibilityRole="button" accessibilityLabel="Close"><Ionicons name="close" size={22} color={theme.textDim} /></Pressable>
          </View>
          <TextInput value={message} onChangeText={setMessage}
            placeholder="Add a message… (optional)" placeholderTextColor={theme.textDim}
            style={{borderWidth:1, borderColor:theme.borderSoft, borderRadius:12,
              paddingHorizontal:14, paddingVertical:10, color:theme.text, fontSize:14, marginBottom:14}}/>
          <ScrollView showsVerticalScrollIndicator={false}>
            {(["task","note","challenge","goal"] as const).map(sectionType => {
              const items = shareables.filter(s => s.type === sectionType);
              if (!items.length) return null;
              return (
                <View key={sectionType} style={{marginBottom:14}}>
                  <Text style={{color:theme.cyan, fontWeight: "700", fontSize:11, letterSpacing: 0.3, marginBottom:8}}>{LABELS[sectionType]}</Text>
                  {items.map(item => {
                    const wasSent = sent.includes(item.id);
                    return (
                      <Pressable key={item.id} onPress={() => !wasSent && doShare(item)} style={{
                        flexDirection:"row", alignItems:"center", gap:10, padding:12, borderRadius:12, marginBottom:5,
                        backgroundColor: wasSent ? theme.success+"22" : theme.panelStrong,
                        borderWidth:1, borderColor: wasSent ? theme.success : theme.borderSoft,
                        opacity: sending ? 0.6 : 1,
                      }}>
                        <View style={{width:30,height:30,borderRadius:15,alignItems:"center",justifyContent:"center",backgroundColor:theme.chipBg}}>
                          <Ionicons name={TYPE_META[item.type].icon} size={15} color={theme.textMuted}/>
                        </View>
                        <Text style={{color:theme.text, flex:1, fontSize:13}} numberOfLines={1}>{item.title}</Text>
                        <Text style={{color: wasSent ? theme.success : theme.cyan, fontWeight: "700"}}>{wasSent?"Sent":"Send →"}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              );
            })}
            <View style={{height:40}}/>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ── Inbox card ────────────────────────────────────────────────────────────────
function InboxCard({ item, onAccept, onSeen }: {
  item: SharedItem; onAccept:(item:SharedItem)=>void; onSeen:()=>void;
}) {
  const theme = useSystemTheme();
  const TYPE_LABEL: Record<string,string> = {task:"Task",note:"Note",challenge:"Challenge",goal:"Goal"};
  const ACTION: Record<string,string>     = {task:"Add to My Tasks",note:"Save note",challenge:"View challenge",goal:"Add goal"};

  useEffect(() => {
    if (item.seen) return;
    const timer = setTimeout(onSeen, 1500);
    return () => clearTimeout(timer);
  }, [item.seen, onSeen]);

  return (
    <View style={{
      padding:14, borderRadius:16, marginBottom:10,
      backgroundColor: item.seen ? theme.panel : theme.panelStrong,
      borderWidth: item.seen ? 1 : 1.5, borderColor: item.seen ? theme.borderSoft : theme.cyan,
    }}>
      <View style={{flexDirection:"row", alignItems:"center", gap:8, marginBottom:6}}>
        <Ionicons name={TYPE_META[item.type].icon} size={16} color={theme.cyan}/>
        <Text style={{color:theme.cyan, fontWeight: "700", fontSize:11, letterSpacing: 0.3, flex:1}}>
          {TYPE_LABEL[item.type]} from {item.from_display_name}
        </Text>
        {!item.seen && <View style={{width:8,height:8,borderRadius:4,backgroundColor:theme.cyan}}/>}
      </View>
      <Text style={{color:theme.text, fontWeight: "700", fontSize:15, marginBottom:4}}>{item.title}</Text>
      {item.message && (
        <Text style={{color:theme.textMuted, fontSize:12, fontStyle:"italic", marginBottom:8}}>&quot;{item.message}&quot;</Text>
      )}
      {item.body && item.type === "note" && (
        <Text style={{color:theme.textDim, fontSize:12, marginBottom:8}} numberOfLines={2}>{item.body}</Text>
      )}
      <Pressable onPress={() => onAccept(item)} style={{
        backgroundColor:theme.blue, borderRadius:10, paddingVertical:9, alignItems:"center",
      }}>
        <Text style={{color:"#fff", fontWeight: "700", fontSize:13}}>{ACTION[item.type]}</Text>
      </Pressable>
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
type Tab = "friends" | "inbox" | "search";

export default function SocialScreen() {
  const theme  = useSystemTheme();
  const store  = useGameStore();

  const [loggedIn, setLoggedIn]   = useState<boolean|null>(null);
  const [myUser, setMyUser]       = useState<SocialUser|null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const [tab, setTab]             = useState<Tab>("friends");
  const [friends, setFriends]     = useState<Friendship[]>([]);
  const [pendingIn, setPendingIn] = useState<Friendship[]>([]);
  const [pendingOut, setPendingOut] = useState<Friendship[]>([]);
  const [inbox, setInbox]         = useState<SharedItem[]>([]);
  const [searchQ, setSearchQ]     = useState("");
  const [searchResults, setSearchResults] = useState<SocialUser[]>([]);
  const [shareFriend, setShareFriend] = useState<Friendship|null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [f, i] = await Promise.all([SocialAPI.getFriends(), SocialAPI.getInbox()]);
      setFriends(f.friends); setPendingIn(f.pending_in); setPendingOut(f.pending_out);
      setInbox(i);
    } catch {}
  }, []);

  const checkAuth = useCallback(async () => {
    const ok = await SocialAPI.isLoggedIn();
    setLoggedIn(ok);
    if (ok) { const u = await SocialAPI.getCachedUser(); setMyUser(u); loadAll(); }
  }, [loadAll]);

  useEffect(() => { checkAuth(); }, [checkAuth]);

  useFocusEffect(useCallback(() => {
    if (loggedIn) {
      loadAll();
      SocialAPI.syncProfile(store.playerClass ?? "Unawakened", store.auraLevel ?? 0, store.xp ?? 0).catch(() => {});
    }
  }, [loggedIn, store.playerClass, store.auraLevel, store.xp, loadAll]));

  async function onRefresh() { setRefreshing(true); await loadAll(); setRefreshing(false); }

  async function doSearch(q: string) {
    setSearchQ(q);
    if (q.length < 2) { setSearchResults([]); return; }
    try { const r = await SocialAPI.searchUsers(q); setSearchResults(r); } catch {}
  }

  async function acceptRequest(f: Friendship) {
    const res = await SocialAPI.acceptRequest(f.friendship_id);
    if (res.ok) loadAll();
  }

  async function acceptInboxItem(item: SharedItem) {
    if (item.type === "task") {
      store.addMission(item.title, "planned");
      Alert.alert("Added to tasks", `"${item.title}" is in your unscheduled tasks.`);
    } else if (item.type === "goal") {
      store.addGoal(item.title, 21, "#38bdf8");
      Alert.alert("Goal added", `"${item.title}" is in your goals.`);
    } else if (item.type === "note") {
      store.addNote(item.title, item.body ?? "", "#1e293b");
      Alert.alert("Note saved", `"${item.title}" is in your notes.`);
    } else {
      Alert.alert("Challenge", `"${item.title}"\n\nAdd this challenge to your day!`);
    }
  }

  const unseenCount = inbox.filter(i => !i.seen).length;

  // Logged in styles (always computed — hooks must all run before any return)
  const s = styles(theme);

  // Loading
  if (loggedIn === null) {
    return (
      <View style={{flex:1, backgroundColor:theme.bg, alignItems:"center", justifyContent:"center"}}>
        <Text style={{color:theme.textDim}}>Loading…</Text>
      </View>
    );
  }

  // Not logged in
  if (!loggedIn) {
    return <AuthScreen onSuccess={() => { checkAuth(); }}/>;
  }
  return (
    <View style={s.screen}>
      {/* Header */}
      <View style={{paddingHorizontal:16,paddingTop:8}}>
        <ScreenHeader subtitle="Friends" caption="Keep each other going" right={
          <Pressable onPress={() => setShowAccount(true)} accessibilityLabel="Account"
            style={{width:40,height:40,borderRadius:20,alignItems:"center",justifyContent:"center",backgroundColor:theme.panel,borderWidth:1,borderColor:theme.border}}>
            <Ionicons name="person-circle-outline" size={22} color={theme.textSoft} />
          </Pressable>
        }/>
        <AccountSheet
          visible={showAccount}
          user={myUser}
          onClose={() => setShowAccount(false)}
          onSignedOut={() => { setShowAccount(false); setLoggedIn(false); setMyUser(null); }}
        />
      </View>

      {/* Tabs */}
      <View style={{flexDirection:"row",gap:8,paddingHorizontal:16,marginBottom:10}}>
        {([["friends","Friends"],["inbox","Inbox"],["search","Find"]] as [Tab,string][]).map(([t,label])=>(
          <Pressable key={t} onPress={()=>setTab(t)} style={{
            flex:1, paddingVertical:9, borderRadius:12, alignItems:"center",
            backgroundColor: tab===t ? theme.blue : theme.panelStrong,
            borderWidth:1, borderColor: tab===t ? theme.blue : theme.borderSoft,
          }}>
            <Text style={{color:tab===t?"#fff":theme.textDim,fontWeight: "700",fontSize:11}}>
              {label}{t==="inbox"&&unseenCount>0?` (${unseenCount})`:""}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView style={{flex:1}} contentContainerStyle={{padding:16,paddingTop:4}}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#67e8f9"/>}>

        {/* ── FRIENDS ── */}
        {tab==="friends" && (
          <View>
            {pendingIn.length > 0 && (
              <View style={{marginBottom:16}}>
                <Text style={s.secLabel}>Requests received</Text>
                {pendingIn.map(f=>(
                  <FriendCard key={f.friendship_id} user={f} action={
                    <View style={{gap:6}}>
                      <Pressable onPress={()=>acceptRequest(f)}
                        style={{backgroundColor:theme.success,borderRadius:8,paddingHorizontal:12,paddingVertical:7}}>
                        <Text style={{color:"#fff",fontWeight: "700",fontSize:12}}>Accept</Text>
                      </Pressable>
                      <Pressable onPress={()=>SocialAPI.removeRequest(f.friendship_id).then(loadAll)}
                        style={{borderWidth:1,borderColor:theme.borderSoft,borderRadius:8,paddingHorizontal:12,paddingVertical:7}}>
                        <Text style={{color:theme.textDim,fontSize:12}}>Decline</Text>
                      </Pressable>
                    </View>
                  }/>
                ))}
              </View>
            )}
            {pendingOut.length > 0 && (
              <View style={{marginBottom:16}}>
                <Text style={s.secLabel}>⏳ Sent Requests</Text>
                {pendingOut.map(f=>(
                  <FriendCard key={f.friendship_id} user={f} action={
                    <Text style={{color:theme.textDim,fontSize:11}}>Pending…</Text>}/>
                ))}
              </View>
            )}
            <Text style={s.secLabel}>Friends ({friends.length})</Text>
            {friends.length===0 && (
              <Text style={{color:theme.textDim,fontSize:13,textAlign:"center",paddingVertical:20}}>
                No friends yet.{"\n"}Search for people in the Find tab!
              </Text>
            )}
            {friends.map(f=>(
              <FriendCard key={f.friendship_id} user={f} action={
                <View style={{gap:6}}>
                  <Pressable onPress={()=>setShareFriend(f)}
                    style={{backgroundColor:theme.blue,borderRadius:8,paddingHorizontal:12,paddingVertical:7}}>
                    <Text style={{color:"#fff",fontWeight: "700",fontSize:12}}>Share</Text>
                  </Pressable>
                  <Pressable onPress={()=>Alert.alert("Remove friend?","",[
                    {text:"Cancel",style:"cancel"},
                    {text:"Remove",style:"destructive",onPress:()=>SocialAPI.removeRequest(f.friendship_id).then(loadAll)},
                  ])} style={{borderWidth:1,borderColor:theme.borderSoft,borderRadius:8,paddingHorizontal:12,paddingVertical:7}}>
                    <Text style={{color:theme.textDim,fontSize:11}}>Remove</Text>
                  </Pressable>
                </View>
              }/>
            ))}
          </View>
        )}

        {/* ── INBOX ── */}
        {tab==="inbox" && (
          <View>
            <Text style={s.secLabel}>Shared with you</Text>
            {inbox.length===0 && (
              <Text style={{color:theme.textDim,fontSize:13,textAlign:"center",paddingVertical:20}}>
                Nothing here yet.{"\n"}Ask a friend to share something!
              </Text>
            )}
            {inbox.map(item=>(
              <InboxCard key={item.id} item={item}
                onAccept={acceptInboxItem}
                onSeen={()=>SocialAPI.markSeen(item.id).then(loadAll)}/>
            ))}
          </View>
        )}

        {/* ── SEARCH / FIND ── */}
        {tab==="search" && (
          <View>
            <TextInput value={searchQ} onChangeText={doSearch}
              placeholder="Search by name or email…" placeholderTextColor={theme.textDim}
              autoCapitalize="none" autoCorrect={false}
              style={{borderWidth:1,borderColor:theme.borderSoft,borderRadius:12,paddingHorizontal:14,
                paddingVertical:11,color:theme.text,fontSize:14,marginBottom:14,backgroundColor:theme.panelStrong}}/>
            {searchResults.map(u=>{
              const isFriend    = friends.some(f=>f.user_id===u.id);
              const isPendOut   = pendingOut.some(f=>f.user_id===u.id);
              return (
                <FriendCard key={u.id} user={u} action={
                  isFriend ? (
                    <Text style={{color:theme.success,fontWeight:"700",fontSize:11}}>Friends</Text>
                  ) : isPendOut ? (
                    <Text style={{color:theme.textDim,fontSize:11}}>Pending…</Text>
                  ) : (
                    <Pressable onPress={()=>SocialAPI.sendRequest(u.id).then(r=>{
                      if(r.ok){Alert.alert("Request sent!",`Friend request sent to ${u.display_name}`);loadAll();}
                      else Alert.alert("Error",r.error??"Could not send");
                    })} style={{backgroundColor:theme.blue,borderRadius:8,paddingHorizontal:12,paddingVertical:7}}>
                      <Text style={{color:"#fff",fontWeight: "700",fontSize:12}}>+ Add</Text>
                    </Pressable>
                  )
                }/>
              );
            })}
            {searchQ.length>=2 && searchResults.length===0 && (
              <Text style={{color:theme.textDim,textAlign:"center",paddingVertical:16}}>No users found for &quot;{searchQ}&quot;</Text>
            )}
          </View>
        )}
        <View style={{height:32}}/>
      </ScrollView>

      {shareFriend && <ShareModal friend={shareFriend} onClose={()=>setShareFriend(null)}/>}
    </View>
  );
}

const styles = (theme: ReturnType<typeof useSystemTheme>) => StyleSheet.create({
  screen:   { flex:1, backgroundColor:theme.bg },
  secLabel: { fontSize:11, fontWeight: "700", letterSpacing: 0.3, color:theme.cyan, marginBottom:10, marginTop:4 },
});
