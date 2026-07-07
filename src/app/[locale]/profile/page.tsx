"use client";
import { useState, useEffect } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";

const AREA_COLORS: Record<string, string> = {
  "Texnologiya və Süni İntellekt": "#6C47FF",
  "Data Analitika": "#0EA5E9",
  "Kibertəhlükəsizlik": "#EF4444",
  "Təhsil və Pedaqogika": "#F59E0B",
  "Səhiyyə və Tibb": "#10B981",
  "Sosial Elmlər": "#EC4899",
  "İqtisadiyyat və İdarəetmə": "#8B5CF6",
  "Mühəndislik": "#F97316",
  "Ekologiya": "#22C55E",
  "Humanitar Elmlər": "#06B6D4",
  "İnnovasiya və Startap": "#A855F7",
  "Rəqəmsal Transformasiya": "#3B82F6",
};

function areaColor(a: string) { return AREA_COLORS[a] || "#6C47FF"; }

interface ProfileData {
  orcid: string; name: string; email: string; country: string;
  status: string; area: string; createdAt: string;
  bio: string; location: string; website: string; scopusId: string;
  twoFactor: { enabled: boolean; pin: string };
}

// ── 2FA Setup Modal ────────────────────────────────────────────
function TwoFAModal({ current, onSave, onClose }: {
  current: { enabled: boolean; pin: string };
  onSave: (tf: { enabled: boolean; pin: string }) => void;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [pin, setPin] = useState(current.pin || "");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { setMounted(true); }, []);

  function save() {
    if (!pin || pin.length < 4) { setError("PIN ən azı 4 rəqəm olmalıdır"); return; }
    if (pin !== confirm) { setError("PINlər uyğun gəlmir"); return; }
    onSave({ enabled: true, pin });
  }
  function disable() { onSave({ enabled: false, pin: "" }); }

  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(8px)", zIndex: 9999 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm rounded-2xl p-6 flex flex-col gap-4"
        style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: "0 32px 80px rgba(0,0,0,0.5)" }}>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
            İki Addımlı Doğrulama
          </h3>
          <button onClick={onClose} className="cursor-pointer" style={{ color: "var(--fg-dim)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <p className="text-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>
          Daxil olarkən ORCID-dən əlavə bir PIN kodu tələb olunacaq. Bu PINi yaddaşınızda saxlayın.
        </p>

        {error && <p className="text-xs px-3 py-2 rounded-lg" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>{error}</p>}

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>Yeni PIN (4-8 rəqəm)</label>
          <input type="password" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
            placeholder="••••••••" maxLength={8}
            className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none font-mono"
            style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>PINi Təsdiq Et</label>
          <input type="password" value={confirm} onChange={e => setConfirm(e.target.value.replace(/\D/g, "").slice(0, 8))}
            placeholder="••••••••" maxLength={8}
            className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none font-mono"
            style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }} />
        </div>

        <div className="flex gap-2">
          {current.enabled && (
            <button onClick={disable}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", color: "#f87171" }}>
              2FA-nı Sil
            </button>
          )}
          <button onClick={save}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
            style={{ background: "#6C47FF" }}>
            Aktivləşdir
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ── Main Profile Page ──────────────────────────────────────────
export default function ProfilePage() {
  const locale = useLocale();
  const router = useRouter();

  const [orcid, setOrcid] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [show2FA, setShow2FA] = useState(false);

  // Editable fields
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [scopusId, setScopusId] = useState("");
  const [twoFactor, setTwoFactor] = useState<{ enabled: boolean; pin: string }>({ enabled: false, pin: "" });

  useEffect(() => {
    const o = localStorage.getItem("userOrcid");
    if (!o) { router.push(`/${locale}/groups`); return; }
    setOrcid(o);
    fetch(`/api/profile?orcid=${encodeURIComponent(o)}`)
      .then(r => r.json())
      .then(d => {
        setProfile(d);
        setBio(d.bio || "");
        setLocation(d.location || d.country || "");
        setWebsite(d.website || "");
        setScopusId(d.scopusId || "");
        setTwoFactor(d.twoFactor || { enabled: false, pin: "" });
      })
      .finally(() => setLoading(false));
  }, [locale, router]);

  async function save() {
    if (!orcid) return;
    setSaving(true); setSaved(false);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orcid, bio, location, website, scopusId, twoFactor }),
    });
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  function handle2FASave(tf: { enabled: boolean; pin: string }) {
    setTwoFactor(tf);
    setShow2FA(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <svg className="animate-spin" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2">
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
      </div>
    );
  }

  if (!profile) return null;

  const color = areaColor(profile.area);
  const initials = profile.name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  const profileComplete = [bio, location, scopusId, website].filter(Boolean).length;
  const completePct = Math.round((profileComplete / 4) * 100);

  return (
    <div className="min-h-screen pt-24 pb-24">
      <div className="max-w-2xl mx-auto px-6">

        {/* Header card */}
        <div className="reveal rounded-2xl overflow-hidden mb-6"
          style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: `0 0 0 1px ${color}15` }}>
          <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${color}, ${color}55)` }} />
          <div className="p-6 flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold text-white flex-none"
              style={{ background: color }}>
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-bold truncate" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>
                {profile.name}
              </h1>
              <p className="text-xs font-mono mt-0.5" style={{ color: "var(--fg-dim)" }}>{profile.orcid}</p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold"
                  style={{ background: `${color}15`, color }}>
                  {profile.area}
                </span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full"
                  style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
                  {profile.status}
                </span>
                {twoFactor.enabled && (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold flex items-center gap-1"
                    style={{ background: "rgba(34,197,94,0.1)", color: "#22c55e" }}>
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    2FA
                  </span>
                )}
                {scopusId && (
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold flex items-center gap-1"
                    style={{ background: "rgba(14,165,233,0.1)", color: "#0EA5E9" }}>
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/></svg>
                    Scopus
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Completeness bar */}
          <div className="px-6 pb-5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px]" style={{ color: "var(--fg-dim)" }}>Profil dolğunluğu</span>
              <span className="text-[11px] font-semibold" style={{ color }}>{completePct}%</span>
            </div>
            <div className="h-1.5 rounded-full w-full" style={{ background: "var(--divider)" }}>
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${completePct}%`, background: color }} />
            </div>
          </div>
        </div>

        {/* Bio */}
        <section className="reveal rounded-2xl p-5 mb-4" style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)" }}>
          <h2 className="text-sm font-bold mb-3" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>Haqqımda</h2>
          <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3}
            placeholder="Tədqiqat sahəniz, maraqlarınız, layihələriniz haqqında qısaca yazın…"
            className="w-full rounded-xl px-4 py-3 text-sm resize-none focus:outline-none"
            style={{ background: "var(--bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
            onFocus={e => (e.target.style.borderColor = `${color}60`)}
            onBlur={e => (e.target.style.borderColor = "var(--input-border)")} />
        </section>

        {/* Location + Website */}
        <section className="reveal rounded-2xl p-5 mb-4" style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)" }}>
          <h2 className="text-sm font-bold mb-4" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>Əlaqə və Yer</h2>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium flex items-center gap-1.5" style={{ color: "var(--fg-muted)" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                Ölkə / Şəhər
              </label>
              <input value={location} onChange={e => setLocation(e.target.value)}
                placeholder="məs. Azərbaycan, Bakı"
                className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                style={{ background: "var(--bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
                onFocus={e => (e.target.style.borderColor = `${color}60`)}
                onBlur={e => (e.target.style.borderColor = "var(--input-border)")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium flex items-center gap-1.5" style={{ color: "var(--fg-muted)" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                Veb sayt / Portfolio
              </label>
              <input value={website} onChange={e => setWebsite(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                style={{ background: "var(--bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
                onFocus={e => (e.target.style.borderColor = `${color}60`)}
                onBlur={e => (e.target.style.borderColor = "var(--input-border)")} />
            </div>
          </div>
        </section>

        {/* Scopus Sync */}
        <section className="reveal rounded-2xl p-5 mb-4" style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)" }}>
          <div className="flex items-start gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-none"
              style={{ background: "rgba(14,165,233,0.12)", border: "1px solid rgba(14,165,233,0.25)" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0EA5E9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              </svg>
            </div>
            <div className="flex-1">
              <h2 className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>Scopus Sinxronizasiyası</h2>
              <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>Scopus Author ID ilə nəşrlərinizi profilinizlə əlaqələndirin</p>
            </div>
          </div>
          <div className="flex gap-2">
            <input value={scopusId} onChange={e => setScopusId(e.target.value)}
              placeholder="Scopus Author ID (məs. 57123456789)"
              className="flex-1 rounded-xl px-4 py-2.5 text-sm focus:outline-none font-mono"
              style={{ background: "var(--bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
              onFocus={e => (e.target.style.borderColor = "rgba(14,165,233,0.5)")}
              onBlur={e => (e.target.style.borderColor = "var(--input-border)")} />
            {scopusId && (
              <a href={`https://www.scopus.com/authid/detail.uri?authorId=${scopusId}`}
                target="_blank" rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap"
                style={{ background: "rgba(14,165,233,0.12)", border: "1px solid rgba(14,165,233,0.3)", color: "#0EA5E9", textDecoration: "none" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                </svg>
                Yoxla
              </a>
            )}
          </div>
          {scopusId && (
            <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-xl"
              style={{ background: "rgba(14,165,233,0.06)", border: "1px solid rgba(14,165,233,0.2)" }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0EA5E9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4 12 14.01l-3-3"/></svg>
              <span className="text-xs" style={{ color: "#0EA5E9" }}>Scopus ID qeydə alındı — profil kartınızda görünəcək</span>
            </div>
          )}
        </section>

        {/* Two-Factor Auth */}
        <section className="reveal rounded-2xl p-5 mb-6" style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-none"
              style={{
                background: twoFactor.enabled ? "rgba(34,197,94,0.12)" : "var(--icon-box-bg)",
                border: `1px solid ${twoFactor.enabled ? "rgba(34,197,94,0.3)" : "var(--icon-box-border)"}`,
              }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={twoFactor.enabled ? "#22c55e" : "var(--fg-muted)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <div className="flex-1">
              <h2 className="text-sm font-bold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>İki Addımlı Doğrulama</h2>
              <p className="text-xs mt-0.5" style={{ color: "var(--fg-muted)" }}>
                {twoFactor.enabled ? "Aktiv — daxil olarkən PIN tələb olunur" : "Deaktiv — hesabınız daha yaxşı qorumaq üçün aktivləşdirin"}
              </p>
            </div>
            <button onClick={() => setShow2FA(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer flex-none"
              style={{
                background: twoFactor.enabled ? "rgba(34,197,94,0.1)" : "rgba(108,71,255,0.12)",
                border: `1px solid ${twoFactor.enabled ? "rgba(34,197,94,0.3)" : "rgba(108,71,255,0.3)"}`,
                color: twoFactor.enabled ? "#22c55e" : "#8B6FFF",
              }}>
              {twoFactor.enabled ? "Dəyiş / Sil" : "Aktivləşdir"}
            </button>
          </div>
        </section>

        {/* Read-only info */}
        <section className="reveal rounded-2xl p-5 mb-6" style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)" }}>
          <h2 className="text-sm font-bold mb-4" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "var(--fg)" }}>Qeydiyyat Məlumatları</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Ad Soyad", value: profile.name },
              { label: "Email", value: profile.email },
              { label: "Ölkə", value: profile.country },
              { label: "Status", value: profile.status },
              { label: "Sahə", value: profile.area },
              { label: "Qeydiyyat", value: new Date(profile.createdAt).toLocaleDateString("az-AZ") },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: "var(--fg-dim)" }}>{label}</p>
                <p className="text-xs font-medium truncate" style={{ color: "var(--fg-muted)" }}>{value}</p>
              </div>
            ))}
          </div>
          <p className="text-[10px] mt-4" style={{ color: "var(--fg-dim)" }}>
            Bu məlumatları dəyişdirmək üçün <a href={`/${locale}/contact`} className="underline" style={{ color: "#6C47FF" }}>admin ilə əlaqə</a> saxlayın.
          </p>
        </section>

        {/* Save button */}
        <button onClick={save} disabled={saving}
          className="w-full py-3.5 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5"
          style={{ background: color, boxShadow: `0 4px 20px ${color}40` }}>
          {saving ? (
            <svg className="animate-spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
          ) : saved ? (
            <>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
              Saxlanıldı!
            </>
          ) : (
            <>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
              </svg>
              Yadda Saxla
            </>
          )}
        </button>
      </div>

      {show2FA && (
        <TwoFAModal current={twoFactor} onSave={handle2FASave} onClose={() => setShow2FA(false)} />
      )}
    </div>
  );
}
