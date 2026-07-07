"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Registration {
  id: string;
  name: string;
  email: string;
  country: string;
  status: string;
  area: string;
  orcid: string;
  message: string;
  createdAt: string;
  type: "researcher" | "other";
}

type Tab = "dashboard" | "users" | "email" | "add";

const AREAS = [
  "Texnologiya və Süni İntellekt", "Data Analitika", "Kibertəhlükəsizlik",
  "Təhsil və Pedaqogika", "Səhiyyə və Tibb", "Sosial Elmlər",
  "İqtisadiyyat və İdarəetmə", "Mühəndislik", "Ekologiya",
  "Humanitar Elmlər", "İnnovasiya və Startap", "Rəqəmsal Transformasiya",
];

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [regs, setRegs] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);

  // Email form
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [discordLink, setDiscordLink] = useState("");
  const [emailTarget, setEmailTarget] = useState("all");
  const [emailGroup, setEmailGroup] = useState("");
  const [emailSending, setEmailSending] = useState(false);
  const [emailResult, setEmailResult] = useState<{ sent?: number; total?: number; error?: string } | null>(null);

  // Add user form
  const [addForm, setAddForm] = useState({ name: "", email: "", country: "", status: "", area: "", orcid: "", message: "", type: "researcher" });
  const [addLoading, setAddLoading] = useState(false);
  const [addResult, setAddResult] = useState<{ ok?: boolean; error?: string } | null>(null);

  // Search/filter
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");

  const fetchRegs = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/registrations");
    if (res.status === 401) { router.push("/admin/login"); return; }
    const data = await res.json();
    setRegs(Array.isArray(data) ? data : []);
    setLoading(false);
  }, [router]);

  useEffect(() => { fetchRegs(); }, [fetchRegs]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  async function deleteUser(id: string) {
    if (!confirm("Bu istifadəçini silmək istəyirsiniz?")) return;
    await fetch(`/api/admin/registrations?id=${id}`, { method: "DELETE" });
    fetchRegs();
  }

  async function sendEmail(e: React.FormEvent) {
    e.preventDefault();
    setEmailSending(true); setEmailResult(null);
    const res = await fetch("/api/admin/send-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject: emailSubject, body: emailBody, discordLink, target: emailTarget, groupArea: emailGroup }),
    });
    const data = await res.json();
    setEmailResult(res.ok ? { sent: data.sent, total: data.total } : { error: data.error });
    setEmailSending(false);
  }

  async function addUser(e: React.FormEvent) {
    e.preventDefault();
    setAddLoading(true); setAddResult(null);
    const res = await fetch("/api/admin/add-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(addForm),
    });
    const data = await res.json();
    if (res.ok) {
      setAddResult({ ok: true });
      setAddForm({ name: "", email: "", country: "", status: "", area: "", orcid: "", message: "", type: "researcher" });
      fetchRegs();
    } else {
      setAddResult({ error: data.error });
    }
    setAddLoading(false);
  }

  const researchers = regs.filter(r => r.type === "researcher");
  const supporters = regs.filter(r => r.type === "other");
  const groups = Array.from(new Set(researchers.map(r => r.area).filter(Boolean)));

  const filtered = regs.filter(r => {
    const matchType = filterType === "all" || r.type === filterType || (filterType === "researcher" && r.type === "researcher") || (filterType === "other" && r.type === "other");
    const matchSearch = !search || r.name.toLowerCase().includes(search.toLowerCase()) || r.email.toLowerCase().includes(search.toLowerCase()) || r.orcid?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  const tabBtn = (id: Tab, label: string, icon: React.ReactNode) => (
    <button
      onClick={() => setTab(id)}
      className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium w-full text-left transition-colors cursor-pointer"
      style={{
        background: tab === id ? "rgba(108,71,255,0.15)" : "transparent",
        color: tab === id ? "#8B6FFF" : "#718096",
        border: tab === id ? "1px solid rgba(108,71,255,0.3)" : "1px solid transparent",
      }}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="min-h-screen flex" style={{ background: "#0a0a0f", fontFamily: "sans-serif" }}>
      {/* Sidebar */}
      <aside className="w-60 flex-none flex flex-col gap-2 p-5 border-r" style={{ borderColor: "#1e1e2e", background: "#0d0d15" }}>
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8 px-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#6C47FF" }}>
            <svg width="16" height="16" viewBox="0 0 28 28" fill="none">
              <circle cx="9" cy="9" r="2" fill="white" />
              <circle cx="14" cy="9" r="2" fill="white" fillOpacity="0.6" />
              <circle cx="19" cy="9" r="2" fill="white" fillOpacity="0.3" />
              <circle cx="9" cy="14" r="2" fill="white" fillOpacity="0.6" />
              <circle cx="14" cy="14" r="2" fill="white" />
              <circle cx="19" cy="14" r="2" fill="white" fillOpacity="0.6" />
              <circle cx="9" cy="19" r="2" fill="white" fillOpacity="0.3" />
              <circle cx="14" cy="19" r="2" fill="white" fillOpacity="0.6" />
              <circle cx="19" cy="19" r="2" fill="white" />
            </svg>
          </div>
          <div>
            <p className="font-bold text-sm" style={{ color: "#e2e8f0" }}>IHRG Admin</p>
            <p className="text-[10px]" style={{ color: "#4a5568" }}>Admin Panel</p>
          </div>
        </div>

        <nav className="flex flex-col gap-1 flex-1">
          {tabBtn("dashboard", "İcmal", <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>)}
          {tabBtn("users", "İstifadəçilər", <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>)}
          {tabBtn("email", "E-poçt göndər", <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>)}
          {tabBtn("add", "İstifadəçi əlavə et", <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>)}
        </nav>

        <button onClick={logout}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-colors"
          style={{ color: "#718096", border: "1px solid #1e1e2e" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Çıxış
        </button>
      </aside>

      {/* Main */}
      <main className="flex-1 p-8 overflow-auto">

        {/* ── Dashboard ── */}
        {tab === "dashboard" && (
          <div>
            <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "#e2e8f0" }}>İcmal</h1>
            <p className="text-sm mb-8" style={{ color: "#718096" }}>Platformanın ümumi statistikası</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
              {[
                { label: "Ümumi üzv", value: regs.length, color: "#6C47FF" },
                { label: "Tədqiqatçı", value: researchers.length, color: "#4F7FFF" },
                { label: "Dəstəkçi", value: supporters.length, color: "#10B981" },
                { label: "Aktiv qrup", value: groups.length, color: "#F59E0B" },
              ].map(s => (
                <div key={s.label} className="rounded-2xl p-6"
                  style={{ background: "#111118", border: "1px solid #1e1e2e" }}>
                  <p className="text-xs mb-2" style={{ color: "#718096" }}>{s.label}</p>
                  <p className="text-3xl font-extrabold" style={{ fontFamily: "'Space Grotesk',sans-serif", color: s.color }}>
                    {loading ? "—" : s.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Groups breakdown */}
            <h2 className="text-base font-bold mb-4" style={{ color: "#e2e8f0" }}>Qruplar üzrə bölgü</h2>
            <div className="flex flex-col gap-2">
              {groups.map(g => {
                const count = researchers.filter(r => r.area === g).length;
                const pct = Math.round((count / Math.max(researchers.length, 1)) * 100);
                return (
                  <div key={g} className="flex items-center gap-4 rounded-xl px-5 py-3"
                    style={{ background: "#111118", border: "1px solid #1e1e2e" }}>
                    <p className="text-sm flex-1 truncate" style={{ color: "#cbd5e0" }}>{g}</p>
                    <p className="text-sm font-bold w-8 text-right" style={{ color: "#6C47FF" }}>{count}</p>
                    <div className="w-32 h-1.5 rounded-full overflow-hidden" style={{ background: "#1e1e2e" }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "#6C47FF" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Users ── */}
        {tab === "users" && (
          <div>
            <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "#e2e8f0" }}>İstifadəçilər</h1>
            <p className="text-sm mb-6" style={{ color: "#718096" }}>Bütün qeydiyyatlı istifadəçilər</p>

            {/* Filters */}
            <div className="flex gap-3 mb-6 flex-wrap">
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Ad, email, ORCID axtar…"
                className="rounded-xl px-4 py-2.5 text-sm focus:outline-none flex-1 min-w-[200px]"
                style={{ background: "#111118", border: "1px solid #2d2d3a", color: "#e2e8f0" }}
              />
              {["all", "researcher", "other"].map(t => (
                <button key={t} onClick={() => setFilterType(t)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{
                    background: filterType === t ? "rgba(108,71,255,0.15)" : "#111118",
                    border: `1px solid ${filterType === t ? "rgba(108,71,255,0.4)" : "#2d2d3a"}`,
                    color: filterType === t ? "#8B6FFF" : "#718096",
                  }}>
                  {t === "all" ? "Hamısı" : t === "researcher" ? "Tədqiqatçılar" : "Dəstəkçilər"}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              {loading ? (
                <div className="flex justify-center py-16">
                  <svg className="animate-spin" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                  </svg>
                </div>
              ) : filtered.length === 0 ? (
                <p className="text-center py-16 text-sm" style={{ color: "#4a5568" }}>Nəticə tapılmadı</p>
              ) : filtered.map(r => (
                <div key={r.id} className="rounded-xl px-5 py-4 flex items-start gap-4"
                  style={{ background: "#111118", border: "1px solid #1e1e2e" }}>
                  <div className="w-9 h-9 rounded-full flex-none flex items-center justify-center font-bold text-sm"
                    style={{ background: r.type === "researcher" ? "rgba(108,71,255,0.2)" : "rgba(16,185,129,0.15)", color: r.type === "researcher" ? "#8B6FFF" : "#10B981" }}>
                    {r.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold" style={{ color: "#e2e8f0" }}>{r.name}</p>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                        style={{ background: r.type === "researcher" ? "rgba(108,71,255,0.15)" : "rgba(16,185,129,0.1)", color: r.type === "researcher" ? "#8B6FFF" : "#10B981" }}>
                        {r.type === "researcher" ? "Tədqiqatçı" : "Dəstəkçi"}
                      </span>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "#718096" }}>{r.email}</p>
                    {r.orcid && <p className="text-xs font-mono mt-0.5" style={{ color: "#4a5568" }}>{r.orcid}</p>}
                    {r.area && <p className="text-xs mt-0.5" style={{ color: "#4a5568" }}>{r.area}</p>}
                  </div>
                  <div className="flex-none flex flex-col items-end gap-2">
                    <p className="text-[10px]" style={{ color: "#4a5568" }}>
                      {new Date(r.createdAt).toLocaleDateString("az-AZ")}
                    </p>
                    <button onClick={() => deleteUser(r.id)}
                      className="text-[11px] px-3 py-1 rounded-lg cursor-pointer"
                      style={{ background: "rgba(239,68,68,0.1)", color: "#f87171", border: "1px solid rgba(239,68,68,0.2)" }}>
                      Sil
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {filtered.length > 0 && (
              <p className="text-xs mt-4 text-right" style={{ color: "#4a5568" }}>{filtered.length} istifadəçi</p>
            )}
          </div>
        )}

        {/* ── Send Email ── */}
        {tab === "email" && (
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "#e2e8f0" }}>E-poçt göndər</h1>
            <p className="text-sm mb-8" style={{ color: "#718096" }}>Qeydiyyatlı istifadəçilərə toplu e-poçt və Discord linki göndərin</p>

            <form onSubmit={sendEmail} className="flex flex-col gap-5 rounded-2xl p-8"
              style={{ background: "#111118", border: "1px solid #1e1e2e" }}>

              {/* Target */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium" style={{ color: "#718096" }}>Alıcılar</label>
                <div className="flex gap-2 flex-wrap">
                  {[
                    { v: "all", l: "Hamısı" }, { v: "researchers", l: "Tədqiqatçılar" },
                    { v: "supporters", l: "Dəstəkçilər" }, { v: "group", l: "Qrupa görə" },
                  ].map(o => (
                    <button type="button" key={o.v} onClick={() => { setEmailTarget(o.v); setEmailGroup(""); }}
                      className="px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                      style={{
                        background: emailTarget === o.v ? "rgba(108,71,255,0.15)" : "#0f0f18",
                        border: `1px solid ${emailTarget === o.v ? "rgba(108,71,255,0.4)" : "#2d2d3a"}`,
                        color: emailTarget === o.v ? "#8B6FFF" : "#718096",
                      }}>
                      {o.l}
                    </button>
                  ))}
                </div>
                {emailTarget === "group" && (
                  <select value={emailGroup} onChange={e => setEmailGroup(e.target.value)} required
                    className="rounded-xl px-4 py-2.5 text-sm focus:outline-none mt-1"
                    style={{ background: "#0f0f18", border: "1px solid #2d2d3a", color: "#e2e8f0" }}>
                    <option value="">Qrup seçin…</option>
                    {groups.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                )}
              </div>

              {/* Subject */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium" style={{ color: "#718096" }}>Mövzu</label>
                <input value={emailSubject} onChange={e => setEmailSubject(e.target.value)} required
                  placeholder="E-poçtun mövzusu…"
                  className="rounded-xl px-4 py-3 text-sm focus:outline-none"
                  style={{ background: "#0f0f18", border: "1px solid #2d2d3a", color: "#e2e8f0" }}
                />
              </div>

              {/* Body */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium" style={{ color: "#718096" }}>Mətn</label>
                <textarea value={emailBody} onChange={e => setEmailBody(e.target.value)} required
                  rows={6} placeholder="E-poçtun məzmunu…"
                  className="rounded-xl px-4 py-3 text-sm focus:outline-none resize-none"
                  style={{ background: "#0f0f18", border: "1px solid #2d2d3a", color: "#e2e8f0" }}
                />
              </div>

              {/* Discord link */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium" style={{ color: "#718096" }}>
                  Discord linki <span style={{ color: "#4a5568" }}>(istəyə bağlı)</span>
                </label>
                <input value={discordLink} onChange={e => setDiscordLink(e.target.value)}
                  placeholder="https://discord.gg/..."
                  className="rounded-xl px-4 py-3 text-sm focus:outline-none"
                  style={{ background: "#0f0f18", border: "1px solid #2d2d3a", color: "#e2e8f0" }}
                />
              </div>

              {emailResult && (
                <div className="rounded-xl px-4 py-3 text-sm"
                  style={emailResult.error
                    ? { background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }
                    : { background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)", color: "#34d399" }}>
                  {emailResult.error || `✓ ${emailResult.sent}/${emailResult.total} e-poçt göndərildi`}
                </div>
              )}

              <button type="submit" disabled={emailSending}
                className="w-full py-3 rounded-xl font-semibold text-sm text-white cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: "#6C47FF" }}>
                {emailSending ? (
                  <><svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Göndərilir…</>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                    </svg>
                    Göndər
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* ── Add User ── */}
        {tab === "add" && (
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "#e2e8f0" }}>İstifadəçi əlavə et</h1>
            <p className="text-sm mb-8" style={{ color: "#718096" }}>Kənardan qoşulmaq istəyən şəxsi əl ilə əlavə edin</p>

            <form onSubmit={addUser} className="flex flex-col gap-4 rounded-2xl p-8"
              style={{ background: "#111118", border: "1px solid #1e1e2e" }}>

              {/* Type */}
              <div className="flex gap-3">
                {[{ v: "researcher", l: "Tədqiqatçı" }, { v: "other", l: "Dəstəkçi" }].map(o => (
                  <button type="button" key={o.v} onClick={() => setAddForm(f => ({ ...f, type: o.v }))}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                    style={{
                      background: addForm.type === o.v ? "rgba(108,71,255,0.15)" : "#0f0f18",
                      border: `1px solid ${addForm.type === o.v ? "rgba(108,71,255,0.4)" : "#2d2d3a"}`,
                      color: addForm.type === o.v ? "#8B6FFF" : "#718096",
                    }}>
                    {o.l}
                  </button>
                ))}
              </div>

              {[
                { key: "name", label: "Ad Soyad", required: true, placeholder: "Əli Həsənov" },
                { key: "email", label: "E-poçt", required: true, placeholder: "ali@example.com" },
                { key: "country", label: "Ölkə", placeholder: "Azərbaycan" },
                { key: "status", label: "Status", placeholder: "Doktorant, Professor..." },
                { key: "message", label: "Qeyd", placeholder: "İstəyə bağlı qeyd..." },
              ].map(f => (
                <div key={f.key} className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium" style={{ color: "#718096" }}>
                    {f.label} {f.required && <span style={{ color: "#f87171" }}>*</span>}
                  </label>
                  <input
                    value={(addForm as Record<string, string>)[f.key]}
                    onChange={e => setAddForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    placeholder={f.placeholder} required={f.required}
                    className="rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                    style={{ background: "#0f0f18", border: "1px solid #2d2d3a", color: "#e2e8f0" }}
                  />
                </div>
              ))}

              {addForm.type === "researcher" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium" style={{ color: "#718096" }}>ORCID iD</label>
                    <input value={addForm.orcid} onChange={e => setAddForm(f => ({ ...f, orcid: e.target.value }))}
                      placeholder="0000-0000-0000-0000" className="rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none"
                      style={{ background: "#0f0f18", border: "1px solid #2d2d3a", color: "#e2e8f0" }} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium" style={{ color: "#718096" }}>Tədqiqat sahəsi</label>
                    <select value={addForm.area} onChange={e => setAddForm(f => ({ ...f, area: e.target.value }))}
                      className="rounded-xl px-4 py-2.5 text-sm focus:outline-none"
                      style={{ background: "#0f0f18", border: "1px solid #2d2d3a", color: "#e2e8f0" }}>
                      <option value="">Sahə seçin…</option>
                      {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                </>
              )}

              {addResult && (
                <div className="rounded-xl px-4 py-3 text-sm"
                  style={addResult.error
                    ? { background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }
                    : { background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)", color: "#34d399" }}>
                  {addResult.error || "✓ İstifadəçi uğurla əlavə edildi"}
                </div>
              )}

              <button type="submit" disabled={addLoading}
                className="w-full py-3 rounded-xl font-semibold text-sm text-white cursor-pointer disabled:opacity-50"
                style={{ background: "#6C47FF" }}>
                {addLoading ? "Əlavə edilir…" : "Əlavə et"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
