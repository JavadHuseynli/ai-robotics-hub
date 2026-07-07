"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";

// ── Types ──────────────────────────────────────────────────────
interface TopicMember { orcid: string; name: string; joinedAt: string; }
interface Topic {
  id: string; area: string; title: string; desc: string;
  createdBy: string; createdByName: string; createdAt: string;
  members: TopicMember[];
}
interface AreaStat { area: string; count: number; }

const COLORS: Record<string, string> = {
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
function areaColor(a: string) {
  const key = Object.keys(COLORS).find(k => a.includes(k.split(" ")[0]) || k.includes(a.split(" ")[0]));
  return COLORS[a] ?? (key ? COLORS[key] : "#6C47FF");
}

const AREA_ICONS = [
  <svg key="0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a10 10 0 1 0 10 10H12V2z"/><path d="M21.18 8.02A10 10 0 0 0 12 2v10l9.18-3.98z"/></svg>,
  <svg key="1" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>,
  <svg key="2" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  <svg key="3" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>,
  <svg key="4" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>,
  <svg key="5" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  <svg key="6" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  <svg key="7" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>,
  <svg key="8" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>,
  <svg key="9" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>,
  <svg key="10" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  <svg key="11" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>,
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("az-AZ", { day: "2-digit", month: "short" });
}

// ── Pop animation style (injected once) ───────────────────────
const POP_STYLE = `
@keyframes topic-pop-in {
  0%   { opacity:0; transform: scale(0.88) translateY(24px); }
  60%  { opacity:1; transform: scale(1.02) translateY(-4px); }
  100% { transform: scale(1) translateY(0); }
}
.topic-pop { animation: topic-pop-in 0.28s cubic-bezier(0.34,1.56,0.64,1) both; }
`;

// ── Topic detail popup ─────────────────────────────────────────
function TopicPopup({
  topic, color, myOrcid, myName, onClose, onRefresh,
}: {
  topic: Topic; color: string; myOrcid: string | null; myName: string;
  onClose: () => void; onRefresh: () => void;
}) {
  const isMember  = myOrcid ? topic.members.some(m => m.orcid === myOrcid) : false;
  const isCreator = myOrcid === topic.createdBy;
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showMembers, setShowMembers] = useState(false);

  useEffect(() => {
    setMounted(true);
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  async function join() {
    if (!myOrcid) return;
    setLoading(true);
    await fetch("/api/topics/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topicId: topic.id, orcid: myOrcid, name: myName }) });
    setLoading(false); onRefresh();
  }
  async function leave() {
    if (!myOrcid) return;
    setLoading(true);
    await fetch("/api/topics/leave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topicId: topic.id, orcid: myOrcid }) });
    setLoading(false); onRefresh();
  }
  async function deleteTopic() {
    if (!myOrcid || !confirm("Bu mövzunu silmək istəyirsiniz?")) return;
    await fetch(`/api/topics?id=${topic.id}&orcid=${myOrcid}`, { method: "DELETE" });
    onRefresh(); onClose();
  }

  if (!mounted) return null;
  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)", zIndex: 9999 }}
      onClick={e => e.target === e.currentTarget && onClose()}>

      <div
        className="topic-pop w-full max-w-md rounded-2xl overflow-hidden flex flex-col"
        style={{
          background: "var(--bg-2)",
          border: `1px solid ${isMember ? `${color}50` : "var(--card-border)"}`,
          boxShadow: `0 0 0 1px ${color}20, 0 32px 80px rgba(0,0,0,0.55)`,
          maxHeight: "85vh",
        }}>

        {/* Coloured top strip */}
        <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${color}, ${color}66)` }} />

        {/* Header */}
        <div className="px-6 py-5 flex items-start gap-4" style={{ borderBottom: "1px solid var(--divider)" }}>
          <div className="w-10 h-10 rounded-xl flex-none flex items-center justify-center font-bold text-base"
            style={{ background: `${color}18`, color }}>
            {topic.title.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold leading-snug"
                style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
                {topic.title}
              </h3>
              {isMember && (
                <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                  style={{ background: `${color}18`, color }}>Üzvsünüz</span>
              )}
            </div>
            <p className="text-xs mt-1" style={{ color: "var(--fg-muted)" }}>
              {topic.createdByName} · {formatDate(topic.createdAt)}
            </p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-xl flex-none flex items-center justify-center cursor-pointer mt-0.5"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 flex flex-col gap-4 overflow-y-auto flex-1">
          {topic.desc && (
            <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>{topic.desc}</p>
          )}

          {/* Members */}
          <div>
            <button onClick={() => setShowMembers(v => !v)}
              className="flex items-center gap-2.5 w-full cursor-pointer group">
              <div className="flex -space-x-2 flex-none">
                {topic.members.slice(0, 6).map((m, i) => (
                  <div key={i} title={m.name}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold"
                    style={{ background: `${color}20`, color, outline: "2px solid var(--bg-2)" }}>
                    {m.name ? m.name.charAt(0).toUpperCase() : "?"}
                  </div>
                ))}
                {topic.members.length > 6 && (
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-semibold"
                    style={{ background: "var(--icon-box-bg)", color: "var(--fg-muted)", outline: "2px solid var(--bg-2)" }}>
                    +{topic.members.length - 6}
                  </div>
                )}
              </div>
              <span className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
                {topic.members.length} üzv
              </span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--fg-dim)" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round"
                style={{ transform: showMembers ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            {showMembers && (
              <div className="mt-3 rounded-xl p-3 flex flex-col gap-1.5"
                style={{ background: "var(--bg)", border: "1px solid var(--divider)" }}>
                {topic.members.map((m, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-full flex-none flex items-center justify-center text-[9px] font-bold"
                      style={{ background: `${color}18`, color }}>
                      {m.name ? m.name.charAt(0).toUpperCase() : "?"}
                    </div>
                    <span className="text-xs flex-1" style={{ color: "var(--fg-muted)" }}>{m.name || m.orcid}</span>
                    {m.orcid === topic.createdBy && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full"
                        style={{ background: `${color}15`, color }}>Yaradıcı</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 flex gap-2" style={{ borderTop: "1px solid var(--divider)" }}>
          {myOrcid && !isCreator && (
            isMember ? (
              <button onClick={leave} disabled={loading}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-40"
                style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}>
                {loading ? "…" : "Çıx"}
              </button>
            ) : (
              <button onClick={join} disabled={loading}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-40"
                style={{ background: color }}>
                {loading ? "…" : "Qoşul"}
              </button>
            )
          )}
          {!myOrcid && (
            <a href="/az/contact"
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white text-center"
              style={{ background: color, textDecoration: "none" }}>
              Daxil ol → Qoşul
            </a>
          )}
          {isCreator && (
            <button onClick={deleteTopic}
              className="px-4 py-2.5 rounded-xl text-sm cursor-pointer"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}>
              Sil
            </button>
          )}
          <button onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm cursor-pointer"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
            Bağla
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Compact topic row ──────────────────────────────────────────
function TopicRow({
  topic, color, myOrcid, onClick,
}: {
  topic: Topic; color: string; myOrcid: string | null; onClick: () => void;
}) {
  const isMember = myOrcid ? topic.members.some(m => m.orcid === myOrcid) : false;
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left cursor-pointer transition-all group"
      style={{
        background: isMember ? `${color}07` : "var(--bg)",
        border: `1px solid ${isMember ? `${color}35` : "var(--divider)"}`,
      }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = `${color}50`; e.currentTarget.style.background = `${color}08`; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = isMember ? `${color}35` : "var(--divider)"; e.currentTarget.style.background = isMember ? `${color}07` : "var(--bg)"; }}>

      {/* Letter avatar */}
      <div className="w-7 h-7 rounded-lg flex-none flex items-center justify-center text-xs font-bold"
        style={{ background: `${color}18`, color }}>
        {topic.title.charAt(0).toUpperCase()}
      </div>

      {/* Title */}
      <span className="flex-1 min-w-0 text-sm font-medium truncate" style={{ color: "var(--fg)" }}>
        {topic.title}
      </span>

      {/* Member avatars */}
      <div className="flex -space-x-1.5 flex-none">
        {topic.members.slice(0, 4).map((m, i) => (
          <div key={i} title={m.name}
            className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold"
            style={{ background: `${color}20`, color, outline: "1.5px solid var(--bg-2)" }}>
            {m.name ? m.name.charAt(0).toUpperCase() : "?"}
          </div>
        ))}
        {topic.members.length > 4 && (
          <div className="w-5 h-5 rounded-full flex items-center justify-center text-[8px]"
            style={{ background: "var(--icon-box-bg)", color: "var(--fg-dim)", outline: "1.5px solid var(--bg-2)" }}>
            +{topic.members.length - 4}
          </div>
        )}
      </div>

      {/* Badge */}
      {isMember ? (
        <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold flex-none"
          style={{ background: `${color}18`, color }}>✓</span>
      ) : (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color}
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          className="flex-none opacity-0 group-hover:opacity-100 transition-opacity">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      )}
    </button>
  );
}

// ── New Topic Modal ────────────────────────────────────────────
function NewTopicModal({ area, onClose, onCreated, orcid, name }: {
  area: string; onClose: () => void; onCreated: () => void; orcid: string; name: string;
}) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const color = areaColor(area);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", h); document.body.style.overflow = ""; };
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ area, title, desc, createdBy: orcid, createdByName: name }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      onCreated(); onClose();
    } catch { setError("Şəbəkə xətası"); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="topic-pop w-full max-w-md rounded-2xl p-7 flex flex-col gap-5"
        style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-none"
            style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>Yeni mövzu yarat</h2>
            <p className="text-xs truncate mt-0.5" style={{ color: "var(--fg-muted)" }}>{area}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>Mövzu başlığı <span style={{ color: "#f87171" }}>*</span></label>
            <input value={title} onChange={e => setTitle(e.target.value)} required autoFocus
              placeholder="Məs: Böyük Dil Modellərinin Tədqiqi..."
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              onFocus={e => (e.target.style.borderColor = color)}
              onBlur={e => (e.target.style.borderColor = "var(--input-border)")} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>Açıqlama</label>
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3}
              placeholder="Bu mövzuda nə tədqiq ediləcəyini qısaca izah edin..."
              className="rounded-xl px-4 py-3 text-sm focus:outline-none resize-none"
              style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              onFocus={e => (e.target.style.borderColor = color)}
              onBlur={e => (e.target.style.borderColor = "var(--input-border)")} />
          </div>
          {error && <p className="text-xs rounded-xl px-4 py-3" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>{error}</p>}
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-medium cursor-pointer"
              style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
              Ləğv et
            </button>
            <button type="submit" disabled={loading || !title.trim()} className="flex-1 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-40"
              style={{ background: color }}>
              {loading ? "Yaradılır…" : "Yarat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────
export default function ResearchPage() {
  const t = useTranslations("research");
  const areas = t.raw("areas") as { title: string; desc: string }[];

  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [areaStats, setAreaStats] = useState<AreaStat[]>([]);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [showNewTopic, setShowNewTopic] = useState(false);
  const [activeTopic, setActiveTopic] = useState<Topic | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const [myOrcid, setMyOrcid] = useState<string | null>(null);
  const [myName, setMyName]   = useState("");
  const [myArea, setMyArea]   = useState<string | null>(null);

  // Inject pop animation CSS once
  useEffect(() => {
    if (document.getElementById("topic-pop-style")) return;
    const el = document.createElement("style");
    el.id = "topic-pop-style";
    el.textContent = POP_STYLE;
    document.head.appendChild(el);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      document.querySelectorAll(".reveal:not(.in-view)").forEach(el => el.classList.add("in-view"));
    }, 80);
    return () => clearTimeout(timer);
  }, [selectedArea, topics]);

  useEffect(() => {
    const orcid = localStorage.getItem("userOrcid");
    if (orcid) { setMyOrcid(orcid); }
    fetch("/api/stats").then(r => r.json()).then(d => {
      setAreaStats((d.groups || []).map((g: { area: string; count: number }) => ({ area: g.area, count: g.count })));
      if (orcid) {
        const allMembers = (d.groups || []).flatMap((g: { area: string; members: { orcid: string; name: string }[] }) =>
          g.members.map((m: { orcid: string; name: string }) => ({ ...m, area: g.area }))
        );
        const me = allMembers.find((m: { orcid: string }) => m.orcid === orcid);
        if (me) { setMyName(me.name); setMyArea(me.area); }
      }
    });
    const handler = () => {
      const o = localStorage.getItem("userOrcid");
      setMyOrcid(o);
      if (!o) { setMyName(""); setMyArea(null); }
    };
    window.addEventListener("ihrg-identity-change", handler);
    return () => window.removeEventListener("ihrg-identity-change", handler);
  }, []);

  const fetchTopics = useCallback(async (area: string) => {
    setTopicsLoading(true);
    try {
      const res = await fetch(`/api/topics?area=${encodeURIComponent(area)}`);
      setTopics(await res.json());
    } finally { setTopicsLoading(false); }
  }, []);

  function selectArea(title: string) {
    if (selectedArea === title) { setSelectedArea(null); setTopics([]); return; }
    setSelectedArea(title);
    fetchTopics(title);
    setTimeout(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  const color = selectedArea ? areaColor(selectedArea) : "#6C47FF";
  const isMemberOfSelected = myArea === selectedArea;

  function getAreaMemberCount(areaTitle: string) {
    const stat = areaStats.find(s => s.area === areaTitle);
    return stat?.count ?? 0;
  }

  return (
    <div className="min-h-screen pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">

        {/* Header */}
        <div className="reveal mb-10">
          <div className="section-line mb-6">{t("label")}</div>
          <h1 className="text-5xl lg:text-6xl font-extrabold"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("title")} <span style={{ color: "#6C47FF" }}>{t("titleHighlight")}</span>
          </h1>
          <p className="mt-4 text-base max-w-2xl leading-relaxed" style={{ color: "var(--fg-muted)" }}>
            {t("subtitle")}
          </p>
        </div>

        {/* Identity hint */}
        {myOrcid && myArea && (
          <div className="reveal mb-6 rounded-2xl px-5 py-3 flex items-center gap-3"
            style={{ background: `${areaColor(myArea)}08`, border: `1px solid ${areaColor(myArea)}25` }}>
            <span className="w-2 h-2 rounded-full flex-none" style={{ background: "#22c55e" }} />
            <span className="text-xs font-mono flex-1 truncate" style={{ color: "var(--fg-muted)" }}>{myOrcid}</span>
            <span className="text-xs px-2.5 py-1 rounded-full font-semibold"
              style={{ background: `${areaColor(myArea)}15`, color: areaColor(myArea) }}>
              {myArea}
            </span>
          </div>
        )}

        {/* Area cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-4">
          {areas.map((a, i) => {
            const c = areaColor(a.title);
            const isSelected = selectedArea === a.title;
            const memberCount = getAreaMemberCount(a.title);
            const isMyArea = myArea === a.title;
            return (
              <button key={i}
                onClick={() => selectArea(a.title)}
                className={`reveal reveal-d${(i % 6) + 1} text-left rounded-2xl p-5 flex flex-col gap-3 cursor-pointer transition-all hover:-translate-y-0.5 active:scale-[0.98]`}
                style={{
                  background: isSelected ? `${c}12` : "var(--bg-2)",
                  border: `1px solid ${isSelected ? `${c}55` : "var(--card-border)"}`,
                  boxShadow: isSelected ? `0 0 0 2px ${c}22, 0 8px 32px ${c}18` : "none",
                  transition: "all 0.18s ease",
                }}>
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-none"
                    style={{ background: `${c}15`, color: c }}>
                    {AREA_ICONS[i]}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {memberCount > 0 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                        style={{ background: `${c}15`, color: c }}>
                        {memberCount} üzv
                      </span>
                    )}
                    {isMyArea && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                        style={{ background: "rgba(34,197,94,0.15)", color: "#22c55e" }}>
                        Qrupunuz
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-bold mb-1 leading-snug"
                    style={{ fontFamily: "'Space Grotesk',sans-serif", color: isSelected ? c : "var(--fg)" }}>
                    {a.title}
                  </h3>
                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: "var(--fg-muted)" }}>
                    {a.desc}
                  </p>
                </div>
                <div className="flex items-center gap-1 pt-2" style={{ borderTop: "1px solid var(--divider)" }}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.5"
                    strokeLinecap="round" strokeLinejoin="round"
                    style={{ transform: isSelected ? "rotate(90deg)" : "none", transition: "transform 0.2s" }}>
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                  <span className="text-[10px] font-semibold" style={{ color: c }}>
                    {isSelected ? "Bağla" : "Mövzular"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Expanded panel — compact topics list */}
        {selectedArea && (
          <div ref={panelRef}
            className="rounded-2xl overflow-hidden mb-10"
            style={{
              border: `1px solid ${color}30`,
              background: "var(--bg-2)",
              animation: "topic-pop-in 0.22s cubic-bezier(0.34,1.2,0.64,1) both",
            }}>

            {/* Panel header */}
            <div className="flex items-center gap-3 px-5 py-4" style={{ borderBottom: `1px solid ${color}20`, background: `${color}07` }}>
              <div className="w-1 h-8 rounded-full flex-none" style={{ background: color }} />
              <div className="flex-1 min-w-0">
                <h2 className="text-sm font-bold truncate" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
                  {selectedArea}
                </h2>
                <p className="text-[11px] mt-0.5" style={{ color: "var(--fg-muted)" }}>
                  {topicsLoading ? "Yüklənir…" : `${topics.length} mövzu · klik edərək detalları görün`}
                </p>
              </div>

              {myOrcid && isMemberOfSelected && (
                <button onClick={() => setShowNewTopic(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white cursor-pointer flex-none"
                  style={{ background: color }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                  </svg>
                  Yeni
                </button>
              )}
              {!myOrcid && (
                <a href="/az/contact" className="text-xs px-3 py-1.5 rounded-xl font-semibold flex-none"
                  style={{ background: `${color}12`, color, textDecoration: "none" }}>
                  Daxil ol
                </a>
              )}
              <button onClick={() => { setSelectedArea(null); setTopics([]); }}
                className="w-7 h-7 rounded-lg flex-none flex items-center justify-center cursor-pointer"
                style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            {/* Topics list */}
            <div className="p-4">
              {topicsLoading ? (
                <div className="flex justify-center py-8">
                  <svg className="animate-spin" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                  </svg>
                </div>
              ) : topics.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center"
                    style={{ background: `${color}10`, border: `1px solid ${color}25` }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                  </div>
                  <p className="text-sm font-semibold mb-1" style={{ color: "var(--fg)" }}>Hələ mövzu yoxdur</p>
                  <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
                    {isMemberOfSelected ? "Yeni mövzu yaradın" : "Bu sahənin üzvləri mövzu yarada bilər"}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {topics.map(topic => (
                    <TopicRow
                      key={topic.id}
                      topic={topic}
                      color={color}
                      myOrcid={myOrcid}
                      onClick={() => setActiveTopic(topic)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CTA */}
        {!myOrcid && (
          <div className="reveal text-center mt-6">
            <p className="text-base mb-6" style={{ color: "var(--fg-muted)" }}>{t("ctaDesc")}</p>
            <a href="/az/contact"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-semibold text-sm text-white"
              style={{ background: "#6C47FF", boxShadow: "0 4px 24px rgba(108,71,255,0.3)", textDecoration: "none" }}>
              {t("ctaBtn")}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </a>
          </div>
        )}
      </div>

      {/* Topic detail popup */}
      {activeTopic && selectedArea && (
        <TopicPopup
          topic={activeTopic}
          color={color}
          myOrcid={myOrcid}
          myName={myName}
          onClose={() => setActiveTopic(null)}
          onRefresh={() => {
            fetchTopics(selectedArea);
            setActiveTopic(null);
          }}
        />
      )}

      {/* New topic modal */}
      {showNewTopic && selectedArea && myOrcid && (
        <NewTopicModal
          area={selectedArea}
          orcid={myOrcid}
          name={myName}
          onClose={() => setShowNewTopic(false)}
          onCreated={() => fetchTopics(selectedArea)}
        />
      )}
    </div>
  );
}
