"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslations } from "next-intl";
import { signIn, useSession } from "next-auth/react";

// ── Types ──────────────────────────────────────────────────────
interface Message {
  id: string;
  fromName: string; fromOrcid: string; fromEmail: string; fromType: string;
  toOrcid: string; toName: string; text: string;
  fileUrl: string; fileName: string; fileSize: number;
  createdAt: string; read: boolean;
}
interface Conversation {
  partner: string; partnerName: string; partnerOrcid: string;
  last: Message; unread: number;
}

// ── Helpers ────────────────────────────────────────────────────
function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 86400000) return d.toLocaleTimeString("az-AZ", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("az-AZ", { day: "2-digit", month: "short" });
}

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1048576).toFixed(1) + " MB";
}

function fileIcon(name: string) {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  const colors: Record<string, string> = { pdf: "#EF4444", doc: "#4F7FFF", docx: "#4F7FFF", xls: "#10B981", xlsx: "#10B981", ppt: "#F97316", pptx: "#F97316", zip: "#F59E0B" };
  const color = colors[ext] || "#6C47FF";
  return { color, ext: ext.toUpperCase() };
}

// ── File bubble ────────────────────────────────────────────────
function FileBubble({ url, name, size, isMe }: { url: string; name: string; size: number; isMe: boolean }) {
  const { color, ext } = fileIcon(name);
  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(name);
  if (isImage) return (
    <a href={url} target="_blank" rel="noreferrer" className="block mt-2 rounded-xl overflow-hidden" style={{ maxWidth: 220 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={name} className="w-full object-cover" style={{ maxHeight: 160 }} />
    </a>
  );
  return (
    <a href={url} target="_blank" rel="noreferrer"
      className="flex items-center gap-3 mt-2 px-4 py-3 rounded-xl transition-opacity hover:opacity-80"
      style={{ background: isMe ? "rgba(255,255,255,0.12)" : "var(--icon-box-bg)", border: "1px solid rgba(255,255,255,0.08)", maxWidth: 260, textDecoration: "none" }}>
      <div className="w-9 h-9 rounded-lg flex items-center justify-center text-[10px] font-bold flex-none"
        style={{ background: `${color}20`, color }}>
        {ext}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold truncate" style={{ color: isMe ? "white" : "var(--fg)" }}>{name}</p>
        <p className="text-[10px] mt-0.5" style={{ color: isMe ? "rgba(255,255,255,0.6)" : "var(--fg-dim)" }}>{formatSize(size)}</p>
      </div>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isMe ? "rgba(255,255,255,0.7)" : "var(--fg-muted)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
    </a>
  );
}

// ── Main component ─────────────────────────────────────────────
export default function MessagesPage() {
  const t = useTranslations("messages");
  const { data: session } = useSession();

  // Identity
  const [myOrcid, setMyOrcid] = useState<string | null>(null);
  const [myName, setMyName] = useState("");
  const [myGoogle, setMyGoogle] = useState<{ email: string; name: string } | null>(null);

  // Conversations
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [convMessages, setConvMessages] = useState<Message[]>([]);
  const [loadingConv, setLoadingConv] = useState(false);

  // Compose
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  // File upload
  const [pendingFile, setPendingFile] = useState<{ url: string; name: string; size: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const msgsContainerRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Registration list (for new conversation)
  const [researchers, setResearchers] = useState<{ name: string; orcid: string; area: string }[]>([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchUser, setSearchUser] = useState("");

  // ── Identity init ──────────────────────────────────────────
  useEffect(() => {
    const orcid = localStorage.getItem("userOrcid");
    const googleEmail = localStorage.getItem("userGoogle");
    const googleName = localStorage.getItem("userName") || "";
    if (orcid) { setMyOrcid(orcid); setMyName(googleName || ""); }
    if (googleEmail) setMyGoogle({ email: googleEmail, name: googleName });

    const handler = () => {
      const o = localStorage.getItem("userOrcid");
      const ge = localStorage.getItem("userGoogle");
      const gn = localStorage.getItem("userName") || "";
      setMyOrcid(o); setMyName(gn);
      setMyGoogle(ge ? { email: ge, name: gn } : null);
    };
    window.addEventListener("ihrg-identity-change", handler);
    return () => window.removeEventListener("ihrg-identity-change", handler);
  }, []);

  // ── Google session → save identity ────────────────────────
  useEffect(() => {
    if (session?.user?.email) {
      const name = session.user.name || "";
      const email = session.user.email;
      if (!localStorage.getItem("userGoogle")) {
        localStorage.setItem("userGoogle", email);
        localStorage.setItem("userName", name);
        window.dispatchEvent(new Event("ihrg-identity-change"));
      }
    }
  }, [session]);

  // ── Load name for ORCID user from stats ───────────────────
  useEffect(() => {
    if (!myOrcid || myName) return;
    fetch("/api/stats").then(r => r.json()).then(d => {
      const all = (d.groups || []).flatMap((g: { members: { orcid: string; name: string }[] }) => g.members);
      const me = all.find((m: { orcid: string }) => m.orcid === myOrcid);
      if (me) setMyName(me.name);
    });
  }, [myOrcid, myName]);

  // ── Fetch researchers for new chat ────────────────────────
  useEffect(() => {
    fetch("/api/stats").then(r => r.json()).then(d => {
      const all = (d.groups || []).flatMap((g: { area: string; members: { orcid: string; name: string }[] }) =>
        g.members.map((m: { orcid: string; name: string }) => ({ ...m, area: g.area }))
      );
      setResearchers(all.filter((m: { orcid: string }) => m.orcid !== myOrcid));
    });
  }, [myOrcid]);

  // ── Load conversations ─────────────────────────────────────
  const loadConversations = useCallback(async () => {
    if (!myOrcid && !myGoogle) return;
    const url = myOrcid
      ? `/api/messages?orcid=${encodeURIComponent(myOrcid)}`
      : `/api/messages?email=${encodeURIComponent(myGoogle!.email)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      setConversations(data.conversations || []);
    }
  }, [myOrcid, myGoogle]);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  // ── Load active conversation messages ─────────────────────
  const loadConvMessages = useCallback(async (conv: Conversation) => {
    if (!myOrcid) return;
    setLoadingConv(true);
    const res = await fetch(`/api/messages?orcid=${myOrcid}&with=${conv.partnerOrcid}&mode=conversation`);
    if (res.ok) {
      const data = await res.json();
      setConvMessages(data.messages || []);
    }
    setLoadingConv(false);
  }, [myOrcid]);

  useEffect(() => {
    if (activeConv) {
      loadConvMessages(activeConv);
      pollRef.current = setInterval(() => loadConvMessages(activeConv), 8000);
    } else {
      setConvMessages([]);
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [activeConv, loadConvMessages]);

  // ── Scroll to bottom on new messages ──────────────────────
  useEffect(() => {
    const el = msgsContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [convMessages]);

  // ── File upload ────────────────────────────────────────────
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) setPendingFile({ url: data.url, name: data.name, size: data.size });
    else setSendError(data.error || "Yükləmə xətası");
    setUploading(false);
    e.target.value = "";
  }

  // ── Send message ───────────────────────────────────────────
  async function sendMessage() {
    if (!activeConv || (!text.trim() && !pendingFile)) return;
    if (!myOrcid && !myGoogle) return;

    // Require Google auth for file sending if not ORCID user
    if (pendingFile && !myOrcid && !myGoogle) {
      sessionStorage.setItem("googleIntent", "signin");
      signIn("google", { callbackUrl: window.location.href });
      return;
    }

    setSending(true); setSendError("");
    try {
      const body = {
        fromName: myName || myGoogle?.name || "İsimsiz",
        fromOrcid: myOrcid || "",
        fromEmail: myGoogle?.email || "",
        fromType: myOrcid ? "orcid" : "google",
        toOrcid: activeConv.partnerOrcid,
        text: text.trim(),
        fileUrl: pendingFile?.url || "",
        fileName: pendingFile?.name || "",
        fileSize: pendingFile?.size || 0,
      };
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setText(""); setPendingFile(null);
        loadConvMessages(activeConv);
        loadConversations();
      } else {
        const d = await res.json();
        setSendError(d.error);
      }
    } finally { setSending(false); }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }

  function startNewChat(researcher: { name: string; orcid: string; area: string }) {
    const conv: Conversation = {
      partner: researcher.orcid,
      partnerName: researcher.name,
      partnerOrcid: researcher.orcid,
      last: { id: "", fromName: "", fromOrcid: "", fromEmail: "", fromType: "", toOrcid: researcher.orcid, toName: researcher.name, text: "", fileUrl: "", fileName: "", fileSize: 0, createdAt: new Date().toISOString(), read: true },
      unread: 0,
    };
    setActiveConv(conv);
    setShowNewChat(false);
    setSearchUser("");
  }

  const isLoggedIn = !!(myOrcid || myGoogle);
  const canSend = isLoggedIn && activeConv && (text.trim() || pendingFile);

  const filteredResearchers = researchers.filter(r =>
    !searchUser || r.name.toLowerCase().includes(searchUser.toLowerCase()) || r.orcid.includes(searchUser)
  );

  // ── Not logged in ──────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen pt-28 pb-24 flex items-center">
        <div className="max-w-md mx-auto px-6 w-full text-center">
          <div className="reveal card-dark rounded-2xl p-12 flex flex-col items-center gap-6">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(108,71,255,0.12)", border: "1px solid rgba(108,71,255,0.25)" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#8B6FFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
                {t("title")}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                Mesajlaşmaq üçün ORCID və ya Google ilə daxil olun
              </p>
            </div>
            <div className="flex flex-col gap-3 w-full">
              <a href="/az/contact"
                className="w-full py-3 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2"
                style={{ background: "#6C47FF" }}>
                ORCID ilə Daxil Ol
              </a>
              <button
                onClick={() => { sessionStorage.setItem("googleIntent", "signin"); signIn("google", { callbackUrl: window.location.href }); }}
                className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                style={{ background: "white", color: "#3c4043", boxShadow: "0 2px 8px rgba(0,0,0,0.2)" }}>
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Google ilə Daxil Ol
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Chat layout ────────────────────────────────────────────
  return (
    <div className="h-screen pt-16 flex flex-col" style={{ maxHeight: "100dvh" }}>
      <div className="flex flex-1 min-h-0">

        {/* ── Left: Conversations ── */}
        <aside className="w-72 flex-none flex flex-col border-r" style={{ borderColor: "var(--divider)", background: "var(--bg-2)" }}>
          {/* Header */}
          <div className="px-4 py-4 flex items-center gap-3 border-b" style={{ borderColor: "var(--divider)" }}>
            <div>
              <p className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>Mesajlar</p>
              <p className="text-xs font-mono truncate" style={{ color: "var(--fg-dim)" }}>
                {myOrcid || myGoogle?.email}
              </p>
            </div>
            <button onClick={() => setShowNewChat(v => !v)}
              className="ml-auto w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer flex-none"
              style={{ background: "rgba(108,71,255,0.15)", color: "#8B6FFF" }}
              title="Yeni söhbət">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
          </div>

          {/* New chat search */}
          {showNewChat && (
            <div className="px-3 pt-3 pb-2 border-b" style={{ borderColor: "var(--divider)" }}>
              <p className="text-xs font-semibold mb-2 px-1" style={{ color: "var(--fg-muted)" }}>Tədqiqatçı seç</p>
              <input
                value={searchUser} onChange={e => setSearchUser(e.target.value)}
                placeholder="Ad və ya ORCID axtar…"
                autoFocus
                className="w-full rounded-xl px-3 py-2 text-xs focus:outline-none"
                style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              />
              <div className="mt-2 flex flex-col gap-1 max-h-48 overflow-y-auto">
                {filteredResearchers.slice(0, 10).map(r => (
                  <button key={r.orcid} onClick={() => startNewChat(r)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer text-left w-full"
                    style={{ background: "transparent" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "var(--icon-box-bg)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                    <div className="w-7 h-7 rounded-full flex-none flex items-center justify-center text-xs font-bold"
                      style={{ background: "rgba(108,71,255,0.15)", color: "#8B6FFF" }}>
                      {r.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: "var(--fg)" }}>{r.name}</p>
                      <p className="text-[10px] truncate" style={{ color: "var(--fg-dim)" }}>{r.area}</p>
                    </div>
                  </button>
                ))}
                {filteredResearchers.length === 0 && (
                  <p className="text-xs text-center py-3" style={{ color: "var(--fg-dim)" }}>Tapılmadı</p>
                )}
              </div>
            </div>
          )}

          {/* Conversation list */}
          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 px-6 text-center">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--fg-dim)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                <p className="text-xs" style={{ color: "var(--fg-dim)" }}>Mesaj yoxdur. + ilə başlayın</p>
              </div>
            ) : conversations.map(conv => {
              const isActive = activeConv?.partnerOrcid === conv.partnerOrcid;
              return (
                <button key={conv.partnerOrcid}
                  onClick={() => setActiveConv(conv)}
                  className="w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer border-b"
                  style={{
                    background: isActive ? "rgba(108,71,255,0.1)" : "transparent",
                    borderColor: "var(--divider)",
                    borderLeft: isActive ? "3px solid #6C47FF" : "3px solid transparent",
                  }}>
                  <div className="w-9 h-9 rounded-full flex-none flex items-center justify-center font-bold text-sm relative"
                    style={{ background: "rgba(108,71,255,0.15)", color: "#8B6FFF" }}>
                    {conv.partnerName.charAt(0).toUpperCase()}
                    {conv.unread > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center text-white"
                        style={{ background: "#6C47FF" }}>
                        {conv.unread}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold truncate" style={{ color: "var(--fg)" }}>{conv.partnerName}</p>
                      <p className="text-[10px] flex-none ml-2" style={{ color: "var(--fg-dim)" }}>
                        {conv.last.createdAt ? formatTime(conv.last.createdAt) : ""}
                      </p>
                    </div>
                    <p className="text-[11px] truncate mt-0.5" style={{ color: "var(--fg-muted)" }}>
                      {conv.last.fileUrl && !conv.last.text ? `📎 ${conv.last.fileName}` : conv.last.text || ""}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ── Right: Chat ── */}
        <div className="flex-1 flex flex-col min-w-0">
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4" style={{ color: "var(--fg-dim)" }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              <p className="text-sm">Söhbət seçin və ya yeni söhbət başladın</p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 px-5 py-3.5 border-b flex-none"
                style={{ borderColor: "var(--divider)", background: "var(--bg-2)" }}>
                <div className="w-9 h-9 rounded-full flex-none flex items-center justify-center font-bold text-sm"
                  style={{ background: "rgba(108,71,255,0.15)", color: "#8B6FFF" }}>
                  {activeConv.partnerName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold" style={{ color: "var(--fg)" }}>{activeConv.partnerName}</p>
                  <p className="text-[10px] font-mono" style={{ color: "var(--fg-dim)" }}>{activeConv.partnerOrcid}</p>
                </div>
                <button onClick={() => loadConvMessages(activeConv)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                  style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                  </svg>
                </button>
              </div>

              {/* Messages area */}
              <div ref={msgsContainerRef} className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3"
                style={{ background: "var(--bg)" }}>
                {loadingConv ? (
                  <div className="flex justify-center py-10">
                    <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2">
                      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                    </svg>
                  </div>
                ) : convMessages.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center">
                    <p className="text-sm" style={{ color: "var(--fg-dim)" }}>
                      {activeConv.partnerName} ilə söhbət başladın
                    </p>
                  </div>
                ) : (
                  convMessages.map((m, i) => {
                    const isMe = myOrcid ? m.fromOrcid === myOrcid : m.fromEmail === myGoogle?.email;
                    const showDate = i === 0 || new Date(m.createdAt).toDateString() !== new Date(convMessages[i-1].createdAt).toDateString();
                    return (
                      <div key={m.id}>
                        {showDate && (
                          <div className="flex items-center gap-3 my-2">
                            <div className="flex-1 h-px" style={{ background: "var(--divider)" }} />
                            <span className="text-[10px]" style={{ color: "var(--fg-dim)" }}>
                              {new Date(m.createdAt).toLocaleDateString("az-AZ", { day: "2-digit", month: "long", year: "numeric" })}
                            </span>
                            <div className="flex-1 h-px" style={{ background: "var(--divider)" }} />
                          </div>
                        )}
                        <div className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                          {!isMe && (
                            <p className="text-[10px] mb-1 ml-1" style={{ color: "var(--fg-dim)" }}>{m.fromName}</p>
                          )}
                          <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${isMe ? "rounded-br-md" : "rounded-bl-md"}`}
                            style={{
                              background: isMe ? "#6C47FF" : "var(--bg-2)",
                              border: isMe ? "none" : "1px solid var(--divider)",
                            }}>
                            {m.text && (
                              <p className="text-sm leading-relaxed whitespace-pre-wrap"
                                style={{ color: isMe ? "white" : "var(--fg)" }}>
                                {m.text}
                              </p>
                            )}
                            {m.fileUrl && (
                              <FileBubble url={m.fileUrl} name={m.fileName} size={m.fileSize} isMe={isMe} />
                            )}
                          </div>
                          <p className="text-[10px] mt-1 mx-1" style={{ color: "var(--fg-dim)" }}>
                            {formatTime(m.createdAt)}
                            {isMe && m.read && <span className="ml-1" style={{ color: "#6C47FF" }}>✓✓</span>}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input area */}
              <div className="flex-none px-4 py-3 border-t" style={{ borderColor: "var(--divider)", background: "var(--bg-2)" }}>
                {/* Pending file preview */}
                {pendingFile && (
                  <div className="flex items-center gap-3 mb-3 px-4 py-2.5 rounded-xl"
                    style={{ background: "rgba(108,71,255,0.08)", border: "1px solid rgba(108,71,255,0.25)" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8B6FFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
                    </svg>
                    <p className="text-xs flex-1 truncate" style={{ color: "var(--fg-muted)" }}>
                      {pendingFile.name} <span style={{ color: "var(--fg-dim)" }}>({formatSize(pendingFile.size)})</span>
                    </p>
                    <button onClick={() => setPendingFile(null)} className="cursor-pointer" style={{ color: "var(--fg-dim)" }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  </div>
                )}

                {sendError && (
                  <p className="text-xs mb-2 px-3 py-2 rounded-lg"
                    style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", color: "#f87171" }}>
                    {sendError}
                  </p>
                )}

                {/* Google auth required for file if not logged in properly */}
                {!myOrcid && !myGoogle && (
                  <button onClick={() => { sessionStorage.setItem("googleIntent", "signin"); signIn("google", { callbackUrl: window.location.href }); }}
                    className="w-full mb-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    style={{ background: "white", color: "#3c4043" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    Göndərmək üçün Google ilə daxil olun
                  </button>
                )}

                <div className="flex items-end gap-2">
                  {/* File button */}
                  <button onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="w-9 h-9 rounded-xl flex-none flex items-center justify-center cursor-pointer disabled:opacity-40"
                    style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}
                    title="Sənəd əlavə et">
                    {uploading ? (
                      <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
                      </svg>
                    )}
                  </button>
                  <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif,.webp,.zip" />

                  {/* Text input */}
                  <textarea
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Mesaj yazın… (Enter — göndər, Shift+Enter — yeni sətir)"
                    rows={1}
                    className="flex-1 rounded-xl px-4 py-2.5 text-sm focus:outline-none resize-none"
                    style={{
                      background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)",
                      maxHeight: 120, overflowY: "auto",
                    }}
                    onInput={e => {
                      const el = e.currentTarget;
                      el.style.height = "auto";
                      el.style.height = Math.min(el.scrollHeight, 120) + "px";
                    }}
                  />

                  {/* Send button */}
                  <button onClick={sendMessage}
                    disabled={!canSend || sending}
                    className="w-9 h-9 rounded-xl flex-none flex items-center justify-center cursor-pointer disabled:opacity-30"
                    style={{ background: "#6C47FF", color: "white" }}>
                    {sending ? (
                      <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                      </svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
