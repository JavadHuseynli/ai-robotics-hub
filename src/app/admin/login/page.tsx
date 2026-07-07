"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      router.push("/admin");
    } catch { setError("Şəbəkə xətası"); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ background: "#0a0a0f" }}>
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-10 justify-center">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: "#6C47FF" }}>
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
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
            <p className="font-bold text-lg" style={{ fontFamily: "'Space Grotesk',sans-serif", color: "#e2e8f0" }}>IHRG Admin</p>
            <p className="text-xs" style={{ color: "#718096" }}>İdarəetmə paneli</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}
          className="rounded-2xl p-8 flex flex-col gap-5"
          style={{ background: "#111118", border: "1px solid #1e1e2e" }}>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "#718096" }}>İstifadəçi adı</label>
            <input
              type="text" value={username} onChange={e => setUsername(e.target.value)}
              placeholder="admin" autoFocus required
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "#0f0f18", border: "1px solid #2d2d3a", color: "#e2e8f0" }}
              onFocus={e => (e.target.style.borderColor = "#6C47FF")}
              onBlur={e => (e.target.style.borderColor = "#2d2d3a")}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium" style={{ color: "#718096" }}>Şifrə</label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" required
              className="rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{ background: "#0f0f18", border: "1px solid #2d2d3a", color: "#e2e8f0" }}
              onFocus={e => (e.target.style.borderColor = "#6C47FF")}
              onBlur={e => (e.target.style.borderColor = "#2d2d3a")}
            />
          </div>

          {error && (
            <p className="text-xs rounded-xl px-4 py-3"
              style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>
              {error}
            </p>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl font-semibold text-sm text-white cursor-pointer disabled:opacity-50"
            style={{ background: "#6C47FF" }}>
            {loading ? "Yüklənir…" : "Daxil ol"}
          </button>
        </form>
      </div>
    </div>
  );
}
