"use client";
import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import MessageModal from "@/components/ui/MessageModal";

// ── Types ──────────────────────────────────────────────────────
interface Member { name: string; country: string; orcid: string; status: string; }
interface Group  { area: string; count: number; members: Member[]; }
interface TopicMember { orcid: string; name: string; joinedAt: string; }
interface Meeting {
  id: string; groupArea: string; title: string; datetime: string;
  discordLink: string; createdBy: string; createdByName: string; createdAt: string;
}
interface Applicant { orcid: string; name: string; appliedAt: string; status: "pending" | "approved" | "rejected"; }
interface TopicMeeting { id: string; type: "discord" | "googlemeet"; title: string; datetime: string; link: string; createdBy: string; createdAt: string; }
interface Topic {
  id: string; area: string; title: string; desc: string;
  createdBy: string; createdByName: string; createdAt: string;
  members: TopicMember[]; applicants: Applicant[]; topicMeetings: TopicMeeting[];
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const MIN_MEMBERS = 3; // tədqiqatların qəbulu üçün minimum

const areaColors: Record<string, string> = {
  "Texnologiya və Süni İntellekt": "#6C47FF",
  "Data Analitika": "#4F7FFF",
  "Kibertəhlükəsizlik": "#EF4444",
  "Təhsil və Pedaqogika": "#F59E0B",
  "Səhiyyə və Tibb": "#10B981",
  "Sosial Elmlər": "#EC4899",
  "İqtisadiyyat və İdarəetmə": "#F97316",
  "Mühəndislik": "#8B5CF6",
  "Ekologiya": "#22C55E",
  "Humanitar Elmlər": "#06B6D4",
  "İnnovasiya və Startap": "#A855F7",
  "Rəqəmsal Transformasiya": "#3B82F6",
};
function getAreaColor(area: string) { return areaColors[area] || "#6C47FF"; }

function maskOrcid(orcid: string): string {
  const p = orcid.split("-");
  return p.length === 4 ? `${p[0]}-****-****-${p[3]}` : orcid;
}
function formatOrcid(raw: string): string {
  const d = raw.replace(/[^0-9Xx]/gi, "").toUpperCase();
  const p: string[] = [];
  for (let i = 0; i < d.length && i < 16; i += 4) p.push(d.slice(i, i + 4));
  return p.join("-");
}
function isValidOrcid(v: string) { return /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(v); }
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("az-AZ", { day: "2-digit", month: "short", year: "numeric" });
}

// ── New Topic Modal ────────────────────────────────────────────
function NewTopicModal({ area, color, orcid, name, onClose, onCreated }: {
  area: string; color: string; orcid: string; name: string;
  onClose: () => void; onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ area, title: title.trim(), desc: desc.trim(), createdBy: orcid, createdByName: name }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      onCreated(); onClose();
    } catch { setError("Şəbəkə xətası"); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md rounded-2xl p-7 flex flex-col gap-5"
        style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-none"
            style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
              Yeni tədqiqat mövzusu
            </h3>
            <p className="text-xs truncate mt-0.5" style={{ color: "var(--fg-muted)" }}>{area}</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer flex-none"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
              Mövzu başlığı <span style={{ color: "#f87171" }}>*</span>
            </label>
            <input value={title} onChange={e => setTitle(e.target.value)} required autoFocus
              placeholder="Məs: Böyük Dil Modellərinin Tədqiqi..."
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              onFocus={e => (e.target.style.borderColor = color)}
              onBlur={e => (e.target.style.borderColor = "var(--input-border)")}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>Açıqlama</label>
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={4}
              placeholder="Bu mövzuda nə tədqiq edəcəyinizi izah edin..."
              className="rounded-xl px-4 py-3 text-sm focus:outline-none resize-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              onFocus={e => (e.target.style.borderColor = color)}
              onBlur={e => (e.target.style.borderColor = "var(--input-border)")}
            />
          </div>

          {error && (
            <p className="text-xs rounded-xl px-4 py-3"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 rounded-xl text-sm font-medium cursor-pointer"
              style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
              Ləğv et
            </button>
            <button type="submit" disabled={loading || !title.trim()}
              className="flex-1 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-40"
              style={{ background: color }}>
              {loading ? "Yaradılır…" : "Yarat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Topic Meet Modal ───────────────────────────────────────────
function TopicMeetModal({ topic, myOrcid, onClose, onCreated }: {
  topic: Topic; myOrcid: string; onClose: () => void; onCreated: () => void;
}) {
  const [meetType, setMeetType] = useState<"discord" | "googlemeet">("discord");
  const [title, setTitle] = useState("");
  const [datetime, setDatetime] = useState(() => {
    const d = new Date(); d.setHours(d.getHours() + 1, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [link, setLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/topics/meeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId: topic.id, type: meetType, title: title.trim(), datetime, link: link.trim(), createdBy: myOrcid }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      onCreated(); onClose();
    } catch { setError("Şəbəkə xətası"); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md rounded-2xl p-7 flex flex-col gap-5"
        style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}>

        <div className="flex items-center gap-3">
          <div className="flex-1">
            <h3 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>Görüş yarat</h3>
            <p className="text-xs mt-0.5 truncate" style={{ color: "var(--fg-muted)" }}>{topic.title}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Type selector */}
        <div className="grid grid-cols-2 gap-2">
          {(["discord", "googlemeet"] as const).map(t => (
            <button key={t} type="button" onClick={() => setMeetType(t)}
              className="flex items-center gap-2 px-4 py-3 rounded-xl cursor-pointer transition-all"
              style={{ background: meetType === t ? (t === "discord" ? "rgba(88,101,242,0.15)" : "rgba(66,133,244,0.12)") : "var(--icon-box-bg)", border: `1px solid ${meetType === t ? (t === "discord" ? "rgba(88,101,242,0.4)" : "rgba(66,133,244,0.35)") : "var(--icon-box-border)"}` }}>
              {t === "discord" ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#5865F2">
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.08.114 18.1.132 18.113a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
              )}
              <span className="text-xs font-semibold" style={{ color: meetType === t ? (t === "discord" ? "#818cf8" : "#4285F4") : "var(--fg-muted)" }}>
                {t === "discord" ? "Discord" : "Google Meet"}
              </span>
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>Görüş mövzusu <span style={{ color: "#f87171" }}>*</span></label>
            <input value={title} onChange={e => setTitle(e.target.value)} required autoFocus
              placeholder="Həftəlik yeniliklərin müzakirəsi..."
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>Tarix və saat</label>
            <input type="datetime-local" value={datetime} onChange={e => setDatetime(e.target.value)}
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
              {meetType === "discord" ? "Discord linki" : "Google Meet linki"}
            </label>
            <input value={link} onChange={e => setLink(e.target.value)}
              placeholder={meetType === "discord" ? "https://discord.gg/..." : "https://meet.google.com/..."}
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }} />
          </div>
          {error && <p className="text-xs rounded-xl px-4 py-3" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>{error}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-medium cursor-pointer"
              style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>Ləğv et</button>
            <button type="submit" disabled={loading || !title.trim()} className="flex-1 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-40"
              style={{ background: meetType === "discord" ? "#5865F2" : "#4285F4" }}>
              {loading ? "Yaradılır…" : "Yarat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Topic Card ─────────────────────────────────────────────────
function TopicCard({ topic, myOrcid, myName, color, onRefresh }: {
  topic: Topic; myOrcid: string; myName: string; color: string; onRefresh: () => void;
}) {
  const isMember  = topic.members.some(m => m.orcid === myOrcid);
  const isCreator = topic.createdBy === myOrcid;
  const myApplicant = (topic.applicants || []).find(a => a.orcid === myOrcid);
  const pendingApplicants = (topic.applicants || []).filter(a => a.status === "pending");
  const hasOtherMembers = topic.members.some(m => m.orcid !== topic.createdBy);

  // Days remaining before auto-expire
  const ageMs = Date.now() - new Date(topic.createdAt).getTime();
  const daysLeft = Math.max(0, Math.ceil((WEEK_MS - ageMs) / 86400000));
  const isExpiring = daysLeft <= 2 && !hasOtherMembers;

  const [loading, setLoading] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showMeetModal, setShowMeetModal] = useState(false);
  const [showMeets, setShowMeets] = useState(false);

  async function apply() {
    setLoading(true);
    await fetch("/api/topics/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topicId: topic.id, orcid: myOrcid, name: myName }) });
    setLoading(false); onRefresh();
  }
  async function leave() {
    setLoading(true);
    await fetch("/api/topics/leave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topicId: topic.id, orcid: myOrcid }) });
    setLoading(false); onRefresh();
  }
  async function deleteTopic() {
    if (!confirm("Bu mövzunu silmək istəyirsiniz?")) return;
    await fetch(`/api/topics?id=${topic.id}&orcid=${myOrcid}`, { method: "DELETE" });
    onRefresh();
  }
  async function approve(applicantOrcid: string, action: "approve" | "reject") {
    await fetch("/api/topics/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topicId: topic.id, creatorOrcid: myOrcid, applicantOrcid, action }) });
    onRefresh();
  }
  async function deleteMeeting(meetingId: string) {
    await fetch(`/api/topics/meeting?topicId=${topic.id}&meetingId=${meetingId}&orcid=${myOrcid}`, { method: "DELETE" });
    onRefresh();
  }

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ background: "var(--bg)", border: `1px solid ${isMember ? `${color}40` : isExpiring ? "rgba(239,68,68,0.3)" : "var(--divider)"}` }}>

      {/* Header */}
      <div className="px-4 py-3 flex items-start gap-3"
        style={{ borderBottom: "1px solid var(--divider)", background: isMember ? `${color}06` : "transparent" }}>
        <div className="w-8 h-8 rounded-xl flex-none flex items-center justify-center font-bold text-sm"
          style={{ background: `${color}18`, color }}>
          {topic.title.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-sm font-bold leading-snug" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
              {topic.title}
            </h4>
            {isMember && <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{ background: `${color}18`, color }}>Üzvsünüz</span>}
            {isExpiring && <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{ background: "rgba(239,68,68,0.1)", color: "#f87171" }}>{daysLeft}g qaldı</span>}
            {pendingApplicants.length > 0 && isCreator && (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold animate-pulse" style={{ background: "rgba(245,158,11,0.15)", color: "#F59E0B" }}>
                {pendingApplicants.length} müraciət
              </span>
            )}
          </div>
          <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>
            {topic.createdByName} · {formatDate(topic.createdAt)}
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="px-4 py-3 flex flex-col gap-3">
        {topic.desc && <p className="text-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>{topic.desc}</p>}

        {/* Expire warning */}
        {isExpiring && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <p className="text-[10px]" style={{ color: "#f87171" }}>
              {daysLeft === 0 ? "Bu gün silinəcək" : `${daysLeft} gün içində üzv olmasa avtomatik silinəcək`}
            </p>
          </div>
        )}

        {/* Member avatars */}
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2">
            {topic.members.slice(0, 5).map((m, i) => (
              <div key={i} title={m.name}
                className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold"
                style={{ background: `${color}20`, color, outline: "2px solid var(--bg)" }}>
                {m.name ? m.name.charAt(0).toUpperCase() : "?"}
              </div>
            ))}
          </div>
          <button onClick={() => setShowMembers(v => !v)} className="text-xs cursor-pointer" style={{ color: "var(--fg-dim)" }}>
            {topic.members.length} üzv {showMembers ? "▲" : "▼"}
          </button>
          {(topic.topicMeetings || []).length > 0 && (
            <button onClick={() => setShowMeets(v => !v)} className="text-xs cursor-pointer ml-auto flex items-center gap-1" style={{ color: "#5865F2" }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="#5865F2">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.08.114 18.1.132 18.113a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
              </svg>
              {(topic.topicMeetings || []).length} görüş
            </button>
          )}
        </div>

        {/* Members expanded */}
        {showMembers && (
          <div className="rounded-xl p-3 flex flex-col gap-1.5" style={{ background: "var(--bg-2)", border: "1px solid var(--divider)" }}>
            {topic.members.map((m, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full flex-none flex items-center justify-center text-[9px] font-bold" style={{ background: `${color}18`, color }}>
                  {m.name ? m.name.charAt(0).toUpperCase() : "?"}
                </div>
                <span className="text-xs flex-1" style={{ color: "var(--fg-muted)" }}>{m.name || m.orcid}</span>
                {m.orcid === topic.createdBy && <span className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: `${color}15`, color }}>Yaradıcı</span>}
              </div>
            ))}
          </div>
        )}

        {/* Topic meetings expanded */}
        {showMeets && (topic.topicMeetings || []).length > 0 && (
          <div className="flex flex-col gap-2">
            {(topic.topicMeetings || []).map(m => (
              <div key={m.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
                style={{ background: m.type === "discord" ? "rgba(88,101,242,0.08)" : "rgba(66,133,244,0.07)", border: `1px solid ${m.type === "discord" ? "rgba(88,101,242,0.2)" : "rgba(66,133,244,0.18)"}` }}>
                {m.type === "discord" ? (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="#5865F2" className="flex-none">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.08.114 18.1.132 18.113a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
                  </svg>
                ) : (
                  <svg width="13" height="13" viewBox="0 0 24 24" className="flex-none">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate" style={{ color: "var(--fg)" }}>{m.title}</p>
                  {m.datetime && <p className="text-[10px] mt-0.5" style={{ color: "var(--fg-dim)" }}>{new Date(m.datetime).toLocaleString("az-AZ", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" })}</p>}
                </div>
                {m.link && (
                  <a href={m.link} target="_blank" rel="noreferrer"
                    className="text-[10px] px-2.5 py-1 rounded-lg font-semibold flex-none"
                    style={{ background: m.type === "discord" ? "rgba(88,101,242,0.2)" : "rgba(66,133,244,0.15)", color: m.type === "discord" ? "#818cf8" : "#4285F4", textDecoration: "none" }}>
                    Qoşul
                  </a>
                )}
                {m.createdBy === myOrcid && (
                  <button onClick={() => deleteMeeting(m.id)} className="text-[10px] px-2 py-1 rounded-lg cursor-pointer flex-none"
                    style={{ background: "rgba(239,68,68,0.08)", color: "#f87171" }}>Sil</button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pending applicants (creator view) */}
        {isCreator && pendingApplicants.length > 0 && (
          <div className="flex flex-col gap-2 rounded-xl p-3" style={{ background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.2)" }}>
            <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color: "#F59E0B" }}>Müraciətlər</p>
            {pendingApplicants.map(a => (
              <div key={a.orcid} className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full flex-none flex items-center justify-center text-[10px] font-bold" style={{ background: "rgba(245,158,11,0.15)", color: "#F59E0B" }}>
                  {a.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs flex-1 truncate" style={{ color: "var(--fg-muted)" }}>{a.name}</span>
                <button onClick={() => approve(a.orcid, "approve")}
                  className="text-[10px] px-2.5 py-1 rounded-lg font-semibold cursor-pointer"
                  style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)", color: "#22c55e" }}>
                  ✓ Qəbul
                </button>
                <button onClick={() => approve(a.orcid, "reject")}
                  className="text-[10px] px-2.5 py-1 rounded-lg cursor-pointer"
                  style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}>
                  ✕ Rədd
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {/* Non-member actions */}
          {!isCreator && !isMember && (
            myApplicant?.status === "pending" ? (
              <div className="flex-1 py-2 rounded-xl text-xs text-center font-medium"
                style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.25)", color: "#F59E0B" }}>
                Müraciətniz gözlənilir…
              </div>
            ) : (
              <button onClick={apply} disabled={loading}
                className="flex-1 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                style={{ background: color }}>
                {loading ? "…" : myApplicant?.status === "rejected" ? "Yenidən müraciət et" : "Müraciət et"}
              </button>
            )
          )}

          {/* Member (non-creator) leave */}
          {!isCreator && isMember && (
            <button onClick={leave} disabled={loading}
              className="flex-1 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-40"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}>
              {loading ? "…" : "Çıx"}
            </button>
          )}

          {/* Create meeting — only if has other members */}
          {isMember && hasOtherMembers && (
            <button onClick={() => setShowMeetModal(true)}
              className="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              style={{ background: "rgba(88,101,242,0.12)", border: "1px solid rgba(88,101,242,0.25)", color: "#818cf8" }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Görüş
            </button>
          )}

          {/* Creator delete */}
          {isCreator && (
            <button onClick={deleteTopic}
              className="ml-auto px-3 py-2 rounded-xl text-xs cursor-pointer"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}>
              Sil
            </button>
          )}
        </div>
      </div>

      {showMeetModal && (
        <TopicMeetModal topic={topic} myOrcid={myOrcid} onClose={() => setShowMeetModal(false)} onCreated={onRefresh} />
      )}
    </div>
  );
}

// ── New Meeting Modal ──────────────────────────────────────────
function NewMeetingModal({ area, color, orcid, name, onClose, onCreated }: {
  area: string; color: string; orcid: string; name: string;
  onClose: () => void; onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [datetime, setDatetime] = useState("");
  const [discordLink, setDiscordLink] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Default datetime = 1 saat sonra, dəqiqəsi 0
  useEffect(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    setDatetime(d.toISOString().slice(0, 16));
  }, []);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !datetime) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupArea: area, title: title.trim(), datetime, discordLink: discordLink.trim(), createdBy: orcid, createdByName: name }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      onCreated(); onClose();
    } catch { setError("Şəbəkə xətası"); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md rounded-2xl p-7 flex flex-col gap-5"
        style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-none"
            style={{ background: "rgba(88,101,242,0.15)", border: "1px solid rgba(88,101,242,0.3)" }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="#5865F2">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.08.114 18.1.132 18.113a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
              Yeni Discord Görüşü
            </h3>
            <p className="text-xs mt-0.5 truncate" style={{ color: "var(--fg-muted)" }}>{area}</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer flex-none"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
              Görüş mövzusu <span style={{ color: "#f87171" }}>*</span>
            </label>
            <input value={title} onChange={e => setTitle(e.target.value)} required autoFocus
              placeholder="Məs: Həftəlik tədqiqat müzakirəsi..."
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              onFocus={e => (e.target.style.borderColor = "#5865F2")}
              onBlur={e => (e.target.style.borderColor = "var(--input-border)")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
              Tarix və saat <span style={{ color: "#f87171" }}>*</span>
            </label>
            <input type="datetime-local" value={datetime} onChange={e => setDatetime(e.target.value)} required
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              onFocus={e => (e.target.style.borderColor = "#5865F2")}
              onBlur={e => (e.target.style.borderColor = "var(--input-border)")}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>Discord linki</label>
            <input value={discordLink} onChange={e => setDiscordLink(e.target.value)}
              placeholder="https://discord.gg/..."
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              onFocus={e => (e.target.style.borderColor = "#5865F2")}
              onBlur={e => (e.target.style.borderColor = "var(--input-border)")}
            />
          </div>

          {error && (
            <p className="text-xs rounded-xl px-4 py-3"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-3 rounded-xl text-sm font-medium cursor-pointer"
              style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
              Ləğv et
            </button>
            <button type="submit" disabled={loading || !title.trim() || !datetime}
              className="flex-1 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-40"
              style={{ background: "#5865F2" }}>
              {loading ? "Yaradılır…" : "Yarat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Meeting Card ───────────────────────────────────────────────
function MeetingCard({ meeting, myOrcid, onRefresh }: {
  meeting: Meeting; myOrcid: string; onRefresh: () => void;
}) {
  const isCreator = meeting.createdBy === myOrcid;
  const dt = new Date(meeting.datetime);
  const now = new Date();
  const diffMs = dt.getTime() - now.getTime();
  const diffH = Math.floor(diffMs / 3600000);
  const diffM = Math.floor((diffMs % 3600000) / 60000);
  const isSoon = diffMs > 0 && diffMs < 3600000 * 2; // 2 saat içindədir

  const dateStr = dt.toLocaleDateString("az-AZ", { day: "2-digit", month: "long", year: "numeric" });
  const timeStr = dt.toLocaleTimeString("az-AZ", { hour: "2-digit", minute: "2-digit" });

  let countdown = "";
  if (diffMs > 0) {
    if (diffH > 0) countdown = `${diffH} saat ${diffM} dəq sonra`;
    else if (diffM > 0) countdown = `${diffM} dəqiqə sonra`;
    else countdown = "İndi başlayır";
  }

  async function deleteMeeting() {
    if (!confirm("Bu görüşü silmək istəyirsiniz?")) return;
    await fetch(`/api/meetings?id=${meeting.id}&orcid=${myOrcid}`, { method: "DELETE" });
    onRefresh();
  }

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{
        background: "var(--bg)",
        border: isSoon ? "1px solid rgba(88,101,242,0.45)" : "1px solid var(--divider)",
        boxShadow: isSoon ? "0 0 0 3px rgba(88,101,242,0.08)" : "none",
      }}>

      {/* Top stripe */}
      <div className="flex items-center gap-3 px-4 py-3"
        style={{ background: isSoon ? "rgba(88,101,242,0.08)" : "var(--bg-2)", borderBottom: "1px solid var(--divider)" }}>
        {/* Discord icon */}
        <div className="w-8 h-8 rounded-xl flex-none flex items-center justify-center"
          style={{ background: "rgba(88,101,242,0.15)", border: "1px solid rgba(88,101,242,0.25)" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#5865F2">
            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.08.114 18.1.132 18.113a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
          </svg>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold truncate" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
            {meeting.title}
          </p>
          <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>
            {meeting.createdByName}
          </p>
        </div>

        {isSoon && (
          <span className="text-[10px] font-bold px-2 py-1 rounded-full flex-none animate-pulse"
            style={{ background: "rgba(88,101,242,0.2)", color: "#818cf8" }}>
            CANLI
          </span>
        )}
      </div>

      {/* Body */}
      <div className="px-4 py-3 flex flex-col gap-3">
        {/* Date/time */}
        <div className="flex items-center gap-2">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#5865F2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span className="text-xs font-semibold" style={{ color: "var(--fg)" }}>{dateStr} — {timeStr}</span>
        </div>

        {/* Countdown */}
        {countdown && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: isSoon ? "rgba(88,101,242,0.1)" : "var(--bg-2)", border: isSoon ? "1px solid rgba(88,101,242,0.2)" : "1px solid var(--divider)" }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={isSoon ? "#818cf8" : "var(--fg-muted)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
            <span className="text-xs font-medium" style={{ color: isSoon ? "#818cf8" : "var(--fg-muted)" }}>
              {countdown}
            </span>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {meeting.discordLink ? (
            <a href={meeting.discordLink} target="_blank" rel="noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold text-white"
              style={{ background: "#5865F2", textDecoration: "none" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="white">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.08.114 18.1.132 18.113a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
              </svg>
              Qoşul
            </a>
          ) : (
            <div className="flex-1 flex items-center justify-center py-2 rounded-xl text-xs"
              style={{ background: "var(--bg-2)", border: "1px solid var(--divider)", color: "var(--fg-dim)" }}>
              Link hələ əlavə edilməyib
            </div>
          )}
          {isCreator && (
            <button onClick={deleteMeeting}
              className="px-3 py-2 rounded-xl text-xs cursor-pointer"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}>
              Sil
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Group Meets Section ────────────────────────────────────────
function GroupMeetsSection({ group, myOrcid, myName }: {
  group: Group; myOrcid: string; myName: string;
}) {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const loadMeetings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/meetings?group=${encodeURIComponent(group.area)}`);
      setMeetings(await res.json());
    } finally { setLoading(false); }
  }, [group.area]);

  useEffect(() => { loadMeetings(); }, [loadMeetings]);

  const color = getAreaColor(group.area);

  return (
    <div className="mt-6" style={{ borderTop: "1px solid var(--divider)", paddingTop: "24px" }}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ background: "rgba(88,101,242,0.12)", border: "1px solid rgba(88,101,242,0.25)" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#5865F2">
            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.08.114 18.1.132 18.113a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
            Discord Görüşləri
          </h3>
          <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>
            {loading ? "Yüklənir…" : meetings.length === 0 ? "Planlaşdırılmış görüş yoxdur" : `${meetings.length} görüş planlanıb`}
          </p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
          style={{ background: "#5865F2" }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Yeni görüş
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-6">
          <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5865F2" strokeWidth="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
          </svg>
        </div>
      ) : meetings.length === 0 ? (
        <div className="text-center py-8 rounded-2xl"
          style={{ border: "1px dashed rgba(88,101,242,0.25)", background: "rgba(88,101,242,0.04)" }}>
          <div className="w-10 h-10 rounded-2xl mx-auto mb-3 flex items-center justify-center"
            style={{ background: "rgba(88,101,242,0.12)", border: "1px solid rgba(88,101,242,0.25)" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#5865F2">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.08.114 18.1.132 18.113a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
            </svg>
          </div>
          <p className="text-sm font-semibold mb-1" style={{ color: "var(--fg)" }}>Görüş planlanmayıb</p>
          <p className="text-xs" style={{ color: "var(--fg-muted)" }}>İlk Discord görüşünü yaradın</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {meetings.map(m => (
            <MeetingCard key={m.id} meeting={m} myOrcid={myOrcid} onRefresh={loadMeetings} />
          ))}
        </div>
      )}

      {/* unused color ref to avoid TS warning */}
      <span style={{ display: "none" }}>{color}</span>

      {showModal && (
        <NewMeetingModal
          area={group.area}
          color={color}
          orcid={myOrcid}
          name={myName}
          onClose={() => setShowModal(false)}
          onCreated={loadMeetings}
        />
      )}
    </div>
  );
}

// ── Group Topics Section ───────────────────────────────────────
function GroupTopicsSection({ group, myOrcid, myName }: {
  group: Group; myOrcid: string; myName: string;
}) {
  const color = getAreaColor(group.area);
  const isAccepted = group.count >= MIN_MEMBERS;
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const loadTopics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/topics?area=${encodeURIComponent(group.area)}`);
      setTopics(await res.json());
    } finally { setLoading(false); }
  }, [group.area]);

  useEffect(() => { loadTopics(); }, [loadTopics]);

  return (
    <div className="mt-6" style={{ borderTop: "1px solid var(--divider)", paddingTop: "24px" }}>

      {/* Section header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-none"
          style={{ background: `${color}15`, border: `1px solid ${color}25` }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
            Tədqiqat Mövzuları
          </h3>
          <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>
            {loading ? "…" : `${topics.length} mövzu · 1 həftə ərzində üzv olmasa silinir`}
          </p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer flex-none"
          style={{ background: color }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Yeni mövzu
        </button>
      </div>

      {/* Accepted badge */}
      {isAccepted && (
        <div className="flex items-center gap-2 mb-4 px-3.5 py-2 rounded-xl w-fit"
          style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)" }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/>
          </svg>
          <span className="text-xs font-semibold" style={{ color: "#22c55e" }}>Qrup qəbul olundu — Tədqiqatlar aktivdir</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
          </svg>
        </div>
      ) : topics.length === 0 ? (
        <div className="text-center py-10 rounded-2xl" style={{ border: `1px dashed ${color}25`, background: `${color}04` }}>
          <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center"
            style={{ background: `${color}12`, border: `1px solid ${color}25` }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </div>
          <p className="text-sm font-semibold mb-1" style={{ color: "var(--fg)" }}>Hələ mövzu yoxdur</p>
          <p className="text-xs" style={{ color: "var(--fg-muted)" }}>İlk tədqiqat mövzusunu siz yaradın</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {topics.map(topic => (
            <TopicCard key={topic.id} topic={topic} myOrcid={myOrcid} myName={myName} color={color} onRefresh={loadTopics} />
          ))}
        </div>
      )}

      {showModal && (
        <NewTopicModal area={group.area} color={color} orcid={myOrcid} name={myName}
          onClose={() => setShowModal(false)} onCreated={loadTopics} />
      )}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────
export default function GroupsPage() {
  const t = useTranslations("groups");
  const locale = useLocale();
  const [total, setTotal] = useState(0);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ name: string; orcid: string } | null>(null);

  const [orcidInput, setOrcidInput] = useState("");
  const [orcidValid, setOrcidValid] = useState<boolean | null>(null);
  const [identifiedOrcid, setIdentifiedOrcid] = useState<string | null>(null);
  const [identifyError, setIdentifyError] = useState("");
  const [userGroup, setUserGroup] = useState<Group | null>(null);
  const [myName, setMyName] = useState("");
  const [showChangeGroup, setShowChangeGroup] = useState(false);
  // 2FA
  const [needs2FA, setNeeds2FA] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [pendingOrcid, setPendingOrcid] = useState<string | null>(null);
  // My profile (for artiproof badge)
  const [myProfile, setMyProfile] = useState<{ scopusId: string; location: string; website: string; twoFactor: { enabled: boolean } } | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then(r => r.json())
      .then(d => { setTotal(d.total); setGroups(d.groups); })
      .finally(() => setLoading(false));

    const saved = localStorage.getItem("userOrcid");
    if (saved) {
      setIdentifiedOrcid(saved);
      fetch(`/api/profile?orcid=${encodeURIComponent(saved)}`).then(r => r.json()).then(d => setMyProfile(d)).catch(() => {});
    }

    const handler = () => {
      const o = localStorage.getItem("userOrcid");
      setIdentifiedOrcid(o);
      if (!o) { setUserGroup(null); setMyName(""); }
    };
    window.addEventListener("ihrg-identity-change", handler);
    return () => window.removeEventListener("ihrg-identity-change", handler);
  }, []);

  useEffect(() => {
    if (!identifiedOrcid || groups.length === 0) { setUserGroup(null); return; }
    const found = groups.find(g => g.members.some(m => m.orcid === identifiedOrcid));
    setUserGroup(found || null);
    if (found) {
      const me = found.members.find(m => m.orcid === identifiedOrcid);
      if (me) setMyName(me.name);
    }
  }, [identifiedOrcid, groups]);

  useEffect(() => {
    const timer = setTimeout(() => {
      document.querySelectorAll(".reveal:not(.in-view)").forEach(el => el.classList.add("in-view"));
    }, 50);
    return () => clearTimeout(timer);
  }, [loading, identifiedOrcid, userGroup]);

  function handleOrcidInput(val: string) {
    const f = formatOrcid(val);
    setOrcidInput(f);
    setOrcidValid(f.length === 19 ? isValidOrcid(f) : null);
    setIdentifyError("");
  }

  async function identify() {
    if (!orcidValid) return;
    const found = groups.find(g => g.members.some(m => m.orcid === orcidInput));
    if (!found) { setIdentifyError(t("notMemberError")); return; }

    // Check 2FA
    try {
      const prof = await fetch(`/api/profile?orcid=${encodeURIComponent(orcidInput)}`).then(r => r.json());
      if (prof?.twoFactor?.enabled && prof.twoFactor.pin) {
        setPendingOrcid(orcidInput);
        setNeeds2FA(true);
        return;
      }
    } catch { /* no profile = no 2FA */ }

    completeIdentify(orcidInput, found);
  }

  function completeIdentify(orcid: string, found: Group) {
    setIdentifiedOrcid(orcid);
    setUserGroup(found);
    const me = found.members.find(m => m.orcid === orcid);
    if (me) { setMyName(me.name); localStorage.setItem("userName", me.name); }
    localStorage.setItem("userOrcid", orcid);
    window.dispatchEvent(new Event("ihrg-identity-change"));
    setNeeds2FA(false); setPinInput(""); setPinError(""); setPendingOrcid(null);
    // Load profile for artiproof badges
    fetch(`/api/profile?orcid=${encodeURIComponent(orcid)}`).then(r => r.json()).then(d => setMyProfile(d)).catch(() => {});
  }

  async function verify2FA() {
    if (!pendingOrcid || !pinInput) return;
    try {
      const prof = await fetch(`/api/profile?orcid=${encodeURIComponent(pendingOrcid)}`).then(r => r.json());
      if (prof?.twoFactor?.pin !== pinInput) { setPinError("Yanlış PIN"); return; }
      const found = groups.find(g => g.members.some(m => m.orcid === pendingOrcid));
      if (found) completeIdentify(pendingOrcid, found);
    } catch { setPinError("Xəta baş verdi"); }
  }

  function signOut() {
    setIdentifiedOrcid(null); setUserGroup(null); setMyName("");
    setOrcidInput(""); setOrcidValid(null); setIdentifyError("");
    localStorage.removeItem("userOrcid"); localStorage.removeItem("userName");
    window.dispatchEvent(new Event("ihrg-identity-change"));
  }

  async function refreshGroups() {
    const d = await fetch("/api/stats").then(r => r.json());
    setTotal(d.total); setGroups(d.groups);
  }

  async function handleChangeGroup(newArea: string) {
    if (!identifiedOrcid) return;
    const res = await fetch("/api/change-group", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orcid: identifiedOrcid, newArea }),
    });
    if (res.ok) { setShowChangeGroup(false); await refreshGroups(); }
  }

  // Always show all groups; user's own group is pinned first
  const displayGroups = identifiedOrcid && userGroup
    ? [userGroup, ...groups.filter(g => g.area !== userGroup.area)]
    : groups;

  return (
    <div className="min-h-screen pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">

        {/* Header */}
        <div className="reveal mb-6">
          <div className="section-line mb-6">{t("label")}</div>
          <h1 className="text-5xl lg:text-6xl font-extrabold leading-tight"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("title")} <span style={{ color: "#6C47FF" }}>{t("titleHighlight")}</span>
          </h1>
          <p className="mt-4 text-base max-w-2xl leading-relaxed" style={{ color: "var(--fg-muted)" }}>
            {t("subtitle")}
          </p>
        </div>

        {/* Identity panel */}
        <div className="reveal mb-8">
          {identifiedOrcid ? (
            <div className="rounded-2xl px-6 py-4 flex items-center gap-4 flex-wrap"
              style={{ background: "rgba(108,71,255,0.08)", border: "1px solid rgba(108,71,255,0.25)" }}>
              <span className="w-2.5 h-2.5 rounded-full flex-none" style={{ background: "#22c55e" }} />
              <span className="text-sm font-mono flex-1 min-w-0 truncate" style={{ color: "var(--fg-muted)" }}>
                {identifiedOrcid}
              </span>
              {userGroup && (
                <span className="text-xs px-2.5 py-1 rounded-full flex-none font-semibold"
                  style={{ background: `${getAreaColor(userGroup.area)}18`, color: getAreaColor(userGroup.area) }}>
                  {userGroup.area}
                </span>
              )}
              {userGroup && userGroup.count >= MIN_MEMBERS && (
                <span className="text-xs px-2.5 py-1 rounded-full flex-none font-semibold"
                  style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e" }}>
                  ✓ Qəbul olundu
                </span>
              )}
              <button onClick={() => setShowChangeGroup(true)}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5"
                style={{ background: "rgba(108,71,255,0.12)", border: "1px solid rgba(108,71,255,0.3)", color: "#8B6FFF" }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
                </svg>
                Qrupu dəyiş
              </button>
              <button onClick={signOut}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
                {t("logoutBtn")}
              </button>
            </div>
          ) : (
            <div className="card-dark rounded-2xl p-6">
              <h3 className="text-sm font-bold mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                {t("identifyTitle")}
              </h3>
              <p className="text-xs mb-4" style={{ color: "var(--fg-muted)" }}>{t("identifyDesc")}</p>
              <div className="flex gap-2">
                <input type="text" value={orcidInput} onChange={e => handleOrcidInput(e.target.value)}
                  placeholder="0000-0000-0000-0000" maxLength={19}
                  onKeyDown={e => e.key === "Enter" && identify()}
                  className="flex-1 rounded-xl px-4 py-3 text-sm focus:outline-none font-mono"
                  style={{ background: "var(--input-bg)", border: `1px solid ${orcidValid === true ? "rgba(108,71,255,0.5)" : orcidValid === false ? "rgba(239,68,68,0.4)" : "var(--input-border)"}`, color: "var(--fg)" }}
                />
                <button onClick={identify} disabled={!orcidValid || loading}
                  className="px-5 py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  style={{ background: "#6C47FF" }}>
                  {t("identifyBtn")}
                </button>
              </div>
              {identifyError && <p className="text-xs mt-2" style={{ color: "#f87171" }}>{identifyError}</p>}

              {/* 2FA PIN prompt */}
              {needs2FA && (
                <div className="mt-3 p-4 rounded-xl flex flex-col gap-3"
                  style={{ background: "rgba(108,71,255,0.06)", border: "1px solid rgba(108,71,255,0.25)" }}>
                  <div className="flex items-center gap-2">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8B6FFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    </svg>
                    <span className="text-xs font-semibold" style={{ color: "#8B6FFF" }}>İki addımlı doğrulama aktiv — PIN daxil edin</span>
                  </div>
                  <div className="flex gap-2">
                    <input type="password" value={pinInput} onChange={e => { setPinInput(e.target.value.replace(/\D/g, "").slice(0, 8)); setPinError(""); }}
                      placeholder="••••••••" maxLength={8}
                      onKeyDown={e => e.key === "Enter" && verify2FA()}
                      className="flex-1 rounded-xl px-4 py-2.5 text-sm focus:outline-none font-mono"
                      style={{ background: "var(--input-bg)", border: `1px solid ${pinError ? "rgba(239,68,68,0.4)" : "rgba(108,71,255,0.4)"}`, color: "var(--fg)" }} />
                    <button onClick={verify2FA} disabled={!pinInput}
                      className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
                      style={{ background: "#6C47FF" }}>
                      Təsdiq
                    </button>
                  </div>
                  {pinError && <p className="text-xs" style={{ color: "#f87171" }}>{pinError}</p>}
                  <button onClick={() => { setNeeds2FA(false); setPinInput(""); setPendingOrcid(null); }}
                    className="text-xs text-left cursor-pointer" style={{ color: "var(--fg-dim)" }}>
                    ← Geri
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="reveal mb-14">
          <div className="rounded-2xl px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center gap-4"
            style={{ background: "rgba(108,71,255,0.08)", border: "1px solid rgba(108,71,255,0.2)" }}>
            <div className="flex-1">
              <p className="text-sm font-medium mb-1" style={{ color: "var(--fg-muted)" }}>{t("totalLabel")}</p>
              <p className="text-5xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "#6C47FF" }}>
                {loading ? "—" : total}
              </p>
            </div>
            <div className="flex gap-6">
              <div className="text-center">
                <p className="text-2xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {groups.length}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>{t("activeGroups")}</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {groups.filter(g => g.count >= MIN_MEMBERS).length}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>Qəbul olunmuş</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {total > 0 ? Math.round(total / Math.max(groups.length, 1)) : 0}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>{t("avgMembers")}</p>
              </div>
            </div>
          </div>
        </div>

        {identifiedOrcid && (
          <h2 className="reveal text-lg font-bold mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("allGroupsTitle")}
          </h2>
        )}

        {/* Groups list */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <svg className="animate-spin" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2">
              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
            </svg>
          </div>
        ) : displayGroups.length === 0 ? (
          <div className="reveal text-center py-20">
            <div className="w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center"
              style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </div>
            <h2 className="text-2xl font-bold mb-3" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
              {identifiedOrcid ? t("notMemberError") : t("emptyTitle")}
            </h2>
            {!identifiedOrcid && <p className="text-sm mb-8" style={{ color: "var(--fg-muted)" }}>{t("emptyDesc")}</p>}
            <Link href={`/${locale}/contact`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white"
              style={{ background: "#6C47FF" }}>
              {t("emptyBtn")}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {displayGroups.map((group, gi) => {
              const color = getAreaColor(group.area);
              const isAccepted = group.count >= MIN_MEMBERS;
              const isMyGroup = identifiedOrcid && userGroup?.area === group.area;
              return (
                <div key={group.area}
                  className={`reveal reveal-d${(gi % 6) + 1} card-dark rounded-2xl overflow-hidden`}
                  style={isMyGroup ? { boxShadow: `0 0 0 2px ${color}50` } : {}}>

                  {/* Group header */}
                  <div className="flex items-center gap-4 px-6 py-5"
                    style={{ borderBottom: "1px solid var(--divider)" }}>
                    <div className="w-1 h-10 rounded-full flex-none" style={{ background: color }} />
                    <div className="flex-1 min-w-0">
                      <h2 className="text-base font-bold truncate"
                        style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                        {group.area}
                      </h2>
                      <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>
                        {group.count} {t("members")}
                        {!isAccepted && (
                          <span style={{ color: "var(--fg-dim)" }}>
                            {" "}· Tədqiqatlar üçün {MIN_MEMBERS - group.count} üzv daha lazımdır
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-none flex-wrap justify-end">
                      {isMyGroup && (
                        <span className="text-[10px] px-2.5 py-1 rounded-full font-bold"
                          style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}>
                          ★ Sizin qrupunuz
                        </span>
                      )}
                      {isAccepted && (
                        <span className="text-[10px] px-2.5 py-1 rounded-full font-semibold"
                          style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e" }}>
                          ✓ Qəbul olundu
                        </span>
                      )}
                      <div className="px-3 py-1.5 rounded-full text-xs font-semibold"
                        style={{ background: `${color}18`, color }}>
                        {group.count} {t("memberCount")}
                      </div>
                    </div>
                  </div>

                  {/* Members grid */}
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {group.members.map((m, mi) => {
                      const isMe = m.orcid === identifiedOrcid;
                      return (
                        <div key={mi} className="rounded-xl px-4 py-3 flex items-start gap-3 group/card"
                          style={{ background: isMe ? `${color}08` : "var(--bg)", border: `1px solid ${isMe ? `${color}40` : "var(--divider)"}` }}>
                          <div className="w-8 h-8 rounded-full flex-none flex items-center justify-center text-xs font-bold"
                            style={{ background: `${color}18`, color }}>
                            {m.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold truncate" style={{ color: "var(--fg)" }}>{m.name}</p>
                            <p className="text-xs mt-0.5 truncate" style={{ color: "var(--fg-muted)" }}>
                              {m.country}{m.status ? ` · ${m.status}` : ""}
                            </p>
                            <p className="text-xs mt-0.5 font-mono" style={{ color: "var(--fg-dim)" }}>
                              {maskOrcid(m.orcid)}
                            </p>
                            {/* Artiproof badges — only for logged-in user's own card */}
                            {isMe && myProfile && (
                              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                {myProfile.scopusId && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold flex items-center gap-1"
                                    style={{ background: "rgba(14,165,233,0.12)", color: "#0EA5E9", border: "1px solid rgba(14,165,233,0.25)" }}>
                                    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/></svg>
                                    Scopus
                                  </span>
                                )}
                                {myProfile.twoFactor?.enabled && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold flex items-center gap-1"
                                    style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.25)" }}>
                                    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                                    2FA
                                  </span>
                                )}
                                {myProfile.location && myProfile.location !== m.country && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded-full flex items-center gap-1"
                                    style={{ background: "var(--icon-box-bg)", color: "var(--fg-dim)", border: "1px solid var(--icon-box-border)" }}>
                                    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                                    {myProfile.location}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                          {isMe ? (
                            <a href={`/${locale}/profile`}
                              className="flex-none w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer opacity-0 group-hover/card:opacity-100 transition-opacity"
                              style={{ background: `${color}20`, color, textDecoration: "none" }}
                              title="Profilim">
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                              </svg>
                            </a>
                          ) : identifiedOrcid && (
                            <button onClick={() => setModal({ name: m.name, orcid: m.orcid })}
                              title={t("memberBtn")}
                              className="flex-none w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer opacity-0 group-hover/card:opacity-100 transition-opacity"
                              style={{ background: "rgba(108,71,255,0.15)", color: "#8B6FFF" }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                              </svg>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Meets + Topics — only for user's own group */}
                  {identifiedOrcid && userGroup && group.area === userGroup.area && (
                    <div className="px-6 pb-6">
                      <GroupMeetsSection
                        group={group}
                        myOrcid={identifiedOrcid}
                        myName={myName}
                      />
                      <GroupTopicsSection
                        group={group}
                        myOrcid={identifiedOrcid}
                        myName={myName}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!identifiedOrcid && (
          <div className="reveal mt-16 text-center">
            <p className="text-sm mb-4" style={{ color: "var(--fg-muted)" }}>{t("ctaDesc")}</p>
            <Link href={`/${locale}/contact`}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-semibold text-sm text-white transition-all hover:-translate-y-0.5"
              style={{ background: "#6C47FF", boxShadow: "0 4px 24px rgba(108,71,255,0.3)" }}>
              {t("ctaBtn")}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </Link>
          </div>
        )}
      </div>

      {modal && (
        <MessageModal toName={modal.name} toOrcid={modal.orcid} onClose={() => setModal(null)} />
      )}

      {/* Change group modal */}
      {showChangeGroup && (
        <ChangeGroupModal
          currentArea={userGroup?.area || ""}
          onClose={() => setShowChangeGroup(false)}
          onSelect={handleChangeGroup}
        />
      )}
    </div>
  );
}

// ── Change Group Modal ─────────────────────────────────────────
const ALL_AREAS = [
  "Texnologiya və Süni İntellekt", "Data Analitika", "Kibertəhlükəsizlik",
  "Təhsil və Pedaqogika", "Səhiyyə və Tibb", "Sosial Elmlər",
  "İqtisadiyyat və İdarəetmə", "Mühəndislik", "Ekologiya",
  "Humanitar Elmlər", "İnnovasiya və Startap", "Rəqəmsal Transformasiya",
];
function ChangeGroupModal({ currentArea, onClose, onSelect }: {
  currentArea: string; onClose: () => void; onSelect: (area: string) => Promise<void>;
}) {
  const [mounted, setMounted] = useState(false);
  const [selected, setSelected] = useState(currentArea);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  async function confirm() {
    if (selected === currentArea) { onClose(); return; }
    setLoading(true);
    await onSelect(selected);
    setLoading(false);
  }

  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)", zIndex: 9999 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-2xl p-7 flex flex-col gap-5"
        style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-none"
            style={{ background: "rgba(108,71,255,0.15)", border: "1px solid rgba(108,71,255,0.3)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8B6FFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>Qrupu Dəyiş</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>Yeni tədqiqat sahəsi seçin</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
          {ALL_AREAS.map(area => {
            const color = getAreaColor(area);
            const isCurrent = area === currentArea;
            const isChosen = area === selected;
            return (
              <button key={area} onClick={() => setSelected(area)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-left cursor-pointer transition-all"
                style={{
                  background: isChosen ? `${color}12` : "var(--icon-box-bg)",
                  border: `1px solid ${isChosen ? `${color}45` : "var(--icon-box-border)"}`,
                  boxShadow: isChosen ? `0 0 0 2px ${color}20` : "none",
                }}>
                <div className="w-3 h-3 rounded-full flex-none" style={{ background: isChosen ? color : "var(--divider)", transition: "background 0.2s" }} />
                <span className="text-xs font-medium flex-1 leading-snug" style={{ color: isChosen ? "var(--fg)" : "var(--fg-muted)" }}>
                  {area}
                </span>
                {isCurrent && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full flex-none" style={{ background: `${color}15`, color }}>Cari</span>
                )}
              </button>
            );
          })}
        </div>

        {selected !== currentArea && (
          <div className="flex items-start gap-2 px-4 py-3 rounded-xl"
            style={{ background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.25)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-none mt-0.5">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <p className="text-xs" style={{ color: "#F59E0B" }}>
              <strong>"{currentArea}"</strong> qrupundan <strong>"{selected}"</strong> qrupuna keçəcəksiniz. Mövzu üzvlükləriniz saxlanır.
            </p>
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-medium cursor-pointer"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
            Ləğv et
          </button>
          <button onClick={confirm} disabled={loading}
            className="flex-1 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-40"
            style={{ background: selected === currentArea ? "var(--fg-dim)" : "#6C47FF" }}>
            {loading ? "Dəyişdirilir…" : selected === currentArea ? "Dəyişiklik yoxdur" : "Təsdiqlə"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
