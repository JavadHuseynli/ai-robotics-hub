"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { routing } from "@/i18n/routing";

function useIdentity() {
  const [orcid, setOrcid] = useState<string | null>(null);
  const [name, setName] = useState<string>("");
  useEffect(() => {
    setOrcid(localStorage.getItem("userOrcid"));
    setName(localStorage.getItem("userName") || "");
    const handler = () => {
      setOrcid(localStorage.getItem("userOrcid"));
      setName(localStorage.getItem("userName") || "");
    };
    window.addEventListener("ihrg-identity-change", handler);
    return () => window.removeEventListener("ihrg-identity-change", handler);
  }, []);
  return { orcid, name };
}

const LOCALE_LABELS: Record<string, string> = {
  az: "AZ", en: "EN", it: "IT", es: "ES", pl: "PL",
  uz: "UZ", kk: "KK", zh: "中文", hi: "हि",
};
const LOCALE_NAMES: Record<string, string> = {
  az: "Azərbaycan", en: "English", it: "Italiano", es: "Español",
  pl: "Polski", uz: "O'zbek", kk: "Қазақша", zh: "中文", hi: "हिन्दी",
};

export default function Navbar() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const { orcid: identifiedOrcid, name: identifiedName } = useIdentity();

  const links = [
    { label: t("home"), href: `/${locale}` },
    { label: t("about"), href: `/${locale}/about` },
    { label: t("research"), href: `/${locale}/research` },
    { label: t("groups"), href: `/${locale}/groups` },
    ...(identifiedOrcid ? [{ label: t("messages"), href: `/${locale}/messages` }] : []),
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function switchLocale(newLocale: string) {
    setLangOpen(false);
    const segments = pathname.split("/");
    segments[1] = newLocale;
    router.push(segments.join("/") || `/${newLocale}`);
  }

  function signOut() {
    localStorage.removeItem("userOrcid");
    localStorage.removeItem("userName");
    window.dispatchEvent(new Event("ihrg-identity-change"));
    setUserOpen(false);
    router.push(`/${locale}`);
  }

  const initials = identifiedName
    ? identifiedName.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={scrolled
        ? { background: "var(--nav-bg)", backdropFilter: "blur(20px)", borderBottom: "1px solid var(--nav-border)" }
        : { background: "transparent" }}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href={`/${locale}`} className="flex items-center gap-2.5">
            <DotGridIcon />
            <div className="flex flex-col leading-none">
              <span className="text-base font-bold tracking-tight"
                style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                IHRG
              </span>
              <span className="text-[10px] font-medium hidden sm:block" style={{ color: "var(--fg-muted)" }}>
                {t("tagline")}
              </span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-6">
            {links.map((l) => (
              <Link key={l.href} href={l.href}
                className="text-sm font-medium transition-colors duration-150 whitespace-nowrap"
                style={{ color: pathname === l.href ? "var(--fg)" : "var(--fg-muted)" }}>
                {l.label}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="hidden lg:flex items-center gap-3">
            {/* Language switcher */}
            <div className="relative" ref={langRef}>
              <button onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
                {LOCALE_LABELS[locale] || locale.toUpperCase()}
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  style={{ transform: langOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>
              {langOpen && (
                <div className="absolute right-0 top-full mt-2 w-40 rounded-xl overflow-hidden z-50"
                  style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: "0 16px 48px rgba(0,0,0,0.4)" }}>
                  {routing.locales.map((loc) => (
                    <button key={loc} onClick={() => switchLocale(loc)}
                      className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer text-left"
                      style={{
                        color: loc === locale ? "#8B6FFF" : "var(--fg-muted)",
                        background: loc === locale ? "rgba(108,71,255,0.08)" : "transparent",
                      }}>
                      <span>{LOCALE_NAMES[loc]}</span>
                      <span className="font-mono text-[10px]" style={{ color: "var(--fg-dim)" }}>{LOCALE_LABELS[loc]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* User menu or Join button */}
            {identifiedOrcid ? (
              <div className="relative" ref={userRef}>
                <button onClick={() => setUserOpen(!userOpen)}
                  className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-xl cursor-pointer transition-all hover:opacity-90"
                  style={{ background: "rgba(108,71,255,0.12)", border: "1px solid rgba(108,71,255,0.3)" }}>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: "#6C47FF" }}>
                    {initials}
                  </div>
                  <span className="text-sm font-semibold max-w-[120px] truncate" style={{ color: "var(--fg)" }}>
                    {identifiedName || "Profil"}
                  </span>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                    strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--fg-muted)", transform: userOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>

                {userOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 rounded-xl overflow-hidden"
                    style={{ background: "var(--bg-2)", border: "1px solid var(--card-border)", boxShadow: "0 20px 60px rgba(0,0,0,0.45)", zIndex: 9999 }}>
                    {/* Identity header */}
                    <div className="px-4 py-3 flex items-center gap-3" style={{ borderBottom: "1px solid var(--divider)" }}>
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold text-white flex-none"
                        style={{ background: "#6C47FF" }}>
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate" style={{ color: "var(--fg)" }}>{identifiedName}</p>
                        <p className="text-[10px] font-mono truncate" style={{ color: "var(--fg-dim)" }}>
                          {identifiedOrcid}
                        </p>
                      </div>
                    </div>

                    {/* Menu items */}
                    <div className="py-1">
                      <Link href={`/${locale}/profile`} onClick={() => setUserOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer transition-colors w-full"
                        style={{ color: "var(--fg-muted)" }}
                        onMouseEnter={e => (e.currentTarget.style.background = "var(--icon-box-bg)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                        </svg>
                        Profilim
                      </Link>
                      <Link href={`/${locale}/messages`} onClick={() => setUserOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer transition-colors w-full"
                        style={{ color: "var(--fg-muted)" }}
                        onMouseEnter={e => (e.currentTarget.style.background = "var(--icon-box-bg)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                        </svg>
                        Mesajlar
                      </Link>
                      <Link href={`/${locale}/groups`} onClick={() => setUserOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer transition-colors w-full"
                        style={{ color: "var(--fg-muted)" }}
                        onMouseEnter={e => (e.currentTarget.style.background = "var(--icon-box-bg)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                        </svg>
                        Qrupum
                      </Link>
                    </div>

                    <div style={{ borderTop: "1px solid var(--divider)" }}>
                      <button onClick={signOut}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer w-full text-left"
                        style={{ color: "#f87171" }}
                        onMouseEnter={e => (e.currentTarget.style.background = "rgba(239,68,68,0.07)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
                        </svg>
                        Çıxış
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link href={`/${locale}/contact`}
                className="text-sm font-semibold px-5 py-2.5 rounded-lg text-white transition-all hover:-translate-y-0.5 whitespace-nowrap"
                style={{ background: "#6C47FF", boxShadow: "0 2px 12px rgba(108,71,255,0.35)" }}>
                {t("join")}
              </Link>
            )}
          </div>

          {/* Mobile hamburger */}
          <button onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden flex flex-col gap-1.5 p-2 cursor-pointer" aria-label="Menyu">
            <span className="block w-5 h-0.5 transition-transform duration-200"
              style={{ background: "var(--fg)", transform: mobileOpen ? "rotate(45deg) translateY(8px)" : "none" }} />
            <span className="block w-5 h-0.5 transition-opacity duration-200"
              style={{ background: "var(--fg)", opacity: mobileOpen ? 0 : 1 }} />
            <span className="block w-5 h-0.5 transition-transform duration-200"
              style={{ background: "var(--fg)", transform: mobileOpen ? "rotate(-45deg) translateY(-8px)" : "none" }} />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden px-6 py-4 flex flex-col gap-4"
          style={{ background: "var(--bg-2)", borderTop: "1px solid var(--nav-border)" }}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)}
              className="text-sm font-medium py-1 transition-colors"
              style={{ color: pathname === l.href ? "var(--fg)" : "var(--fg-muted)" }}>
              {l.label}
            </Link>
          ))}
          {identifiedOrcid && (
            <Link href={`/${locale}/profile`} onClick={() => setMobileOpen(false)}
              className="text-sm font-medium py-1" style={{ color: "var(--fg-muted)" }}>
              Profilim
            </Link>
          )}
          <div className="flex flex-wrap gap-2 pt-2" style={{ borderTop: "1px solid var(--divider)" }}>
            {routing.locales.map((loc) => (
              <button key={loc} onClick={() => { switchLocale(loc); setMobileOpen(false); }}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                style={{
                  background: loc === locale ? "rgba(108,71,255,0.15)" : "var(--icon-box-bg)",
                  border: `1px solid ${loc === locale ? "rgba(108,71,255,0.4)" : "var(--icon-box-border)"}`,
                  color: loc === locale ? "#8B6FFF" : "var(--fg-muted)",
                }}>
                {LOCALE_LABELS[loc]}
              </button>
            ))}
          </div>
          {identifiedOrcid ? (
            <button onClick={() => { signOut(); setMobileOpen(false); }}
              className="mt-2 text-sm font-semibold px-5 py-2.5 rounded-lg text-center"
              style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>
              Çıxış
            </button>
          ) : (
            <Link href={`/${locale}/contact`} onClick={() => setMobileOpen(false)}
              className="mt-2 text-sm font-semibold px-5 py-2.5 rounded-lg text-white text-center"
              style={{ background: "#6C47FF" }}>
              {t("join")}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}

function DotGridIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 28 28" fill="none">
      <rect width="28" height="28" rx="8" fill="#6C47FF" />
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
  );
}
