"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

function formatOrcid(raw: string) {
  const d = raw.replace(/[^0-9Xx]/gi, "").toUpperCase();
  const p: string[] = [];
  for (let i = 0; i < d.length && i < 16; i += 4) p.push(d.slice(i, i + 4));
  return p.join("-");
}
function isValidOrcid(v: string) {
  return /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(v);
}

interface Props { toName: string; toOrcid: string; onClose: () => void; }

export default function MessageModal({ toName, toOrcid, onClose }: Props) {
  const [mounted, setMounted] = useState(false);
  const [fromName, setFromName] = useState("");
  const [fromOrcid, setFromOrcid] = useState("");
  const [orcidValid, setOrcidValid] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMounted(true);
    // Auto-fill if logged in
    const saved = localStorage.getItem("userOrcid");
    if (saved) { setFromOrcid(saved); setOrcidValid(true); }
    const savedName = localStorage.getItem("userName") || "";
    if (savedName) setFromName(savedName);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", handler); document.body.style.overflow = ""; };
  }, [onClose]);

  function handleOrcidInput(val: string) {
    const f = formatOrcid(val);
    setFromOrcid(f);
    setOrcidValid(f.length === 19 ? isValidOrcid(f) : null);
  }

  async function handleSend() {
    if (!fromName.trim() || !orcidValid || !text.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromName, fromOrcid, fromType: "orcid", toOrcid, text }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Xəta baş verdi.");
      else setSent(true);
    } catch { setError("Şəbəkə xətası."); }
    finally { setLoading(false); }
  }

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(8px)", zIndex: 9999 }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>

      <div className="w-full max-w-md rounded-2xl p-6 flex flex-col gap-4"
        style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: "0 32px 80px rgba(0,0,0,0.55)" }}>

        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center flex-none text-sm font-bold"
              style={{ background: "rgba(108,71,255,0.15)", color: "#8B6FFF" }}>
              {toName.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: "var(--fg)" }}>{toName}</p>
              <p className="text-xs font-mono" style={{ color: "var(--fg-dim)" }}>{toOrcid}</p>
            </div>
          </div>
          <button onClick={onClose} className="cursor-pointer rounded-lg p-1.5" style={{ color: "var(--fg-dim)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {sent ? (
          <div className="text-center py-6 flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: "rgba(108,71,255,0.12)", border: "2px solid rgba(108,71,255,0.3)" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/>
              </svg>
            </div>
            <p className="text-base font-bold" style={{ color: "var(--fg)" }}>Mesaj göndərildi!</p>
            <p className="text-xs" style={{ color: "var(--fg-muted)" }}>{toName} email bildirişi alacaq.</p>
            <button onClick={onClose}
              className="mt-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
              style={{ background: "#6C47FF" }}>Bağla</button>
          </div>
        ) : (
          <>
            <div style={{ height: "1px", background: "var(--divider)" }} />

            {error && (
              <p className="text-xs px-3 py-2 rounded-lg"
                style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>
                {error}
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>Adınız</label>
              <input type="text" value={fromName} onChange={e => setFromName(e.target.value)}
                placeholder="Adınızı yazın"
                className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
                onFocus={e => (e.target.style.borderColor = "rgba(108,71,255,0.5)")}
                onBlur={e => (e.target.style.borderColor = "var(--input-border)")} />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>ORCID iD-niz</label>
              <div className="relative">
                <input type="text" value={fromOrcid} onChange={e => handleOrcidInput(e.target.value)}
                  placeholder="0000-0000-0000-0000" maxLength={19}
                  className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none font-mono pr-9"
                  style={{
                    background: "var(--input-bg)",
                    border: `1px solid ${orcidValid === true ? "rgba(34,197,94,0.4)" : orcidValid === false ? "rgba(239,68,68,0.4)" : "var(--input-border)"}`,
                    color: "var(--fg)",
                  }} />
                {orcidValid === true && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>Mesajınız</label>
              <textarea value={text} onChange={e => setText(e.target.value)}
                rows={4} placeholder="Salam, tədqiqat mövzunuz haqqında danışmaq istəyirdim..."
                className="w-full rounded-xl px-4 py-3 text-sm resize-none focus:outline-none"
                style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
                onFocus={e => (e.target.style.borderColor = "rgba(108,71,255,0.5)")}
                onBlur={e => (e.target.style.borderColor = "var(--input-border)")} />
            </div>

            <button onClick={handleSend}
              disabled={loading || !fromName.trim() || !orcidValid || !text.trim()}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
              style={{ background: "#6C47FF", boxShadow: "0 4px 16px rgba(108,71,255,0.3)" }}>
              {loading ? (
                <svg className="animate-spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              )}
              {loading ? "Göndərilir..." : "Mesaj Göndər"}
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
