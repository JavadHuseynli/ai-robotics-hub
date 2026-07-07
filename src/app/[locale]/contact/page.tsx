"use client";
import { useState, useEffect } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import CountrySelect, { getCountryByCode } from "@/components/ui/CountrySelect";
import { signIn as googleSignIn, signOut as googleSignOut, useSession } from "next-auth/react";

type View =
  | "loading"
  | "gate"
  | "signin"
  | "signin_orcid"
  | "signin_google"
  | "signedin"
  | "regtype"
  | "form"
  | "form_supporter";

interface OrcidProfile {
  orcid: string;
  fullName: string;
  biography: string;
  keywords: string[];
  country: string;
  institution: string;
  department: string;
  role: string;
  urls: { name: string; url: string }[];
}

function formatOrcid(raw: string): string {
  const digits = raw.replace(/[^0-9Xx]/gi, "").toUpperCase();
  const parts: string[] = [];
  for (let i = 0; i < digits.length && i < 16; i += 4) parts.push(digits.slice(i, i + 4));
  return parts.join("-");
}

function isValidOrcid(v: string) {
  return /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(v);
}

function ContactForm() {
  const t = useTranslations("contact");
  const locale = useLocale();
  useSearchParams();
  const { data: session, status: sessionStatus } = useSession();

  const [view, setView] = useState<View>("loading");
  const [authMethod, setAuthMethod] = useState<"orcid" | "google" | null>(null);
  const [identifiedOrcid, setIdentifiedOrcid] = useState<string | null>(null);
  const [identifiedGoogle, setIdentifiedGoogle] = useState<{ email: string; name: string } | null>(null);

  // ORCID sign-in state
  const [signInOrcid, setSignInOrcid] = useState("");
  const [signInValid, setSignInValid] = useState<boolean | null>(null);
  const [signInLoading, setSignInLoading] = useState(false);
  const [signInError, setSignInError] = useState("");

  // Google sign-in state
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");

  // Researcher registration state
  const [regType, setRegType] = useState<"researcher" | "other" | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [nameValue, setNameValue] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [countryName, setCountryName] = useState("");
  const [orcidInput, setOrcidInput] = useState("");
  const [orcidValid, setOrcidValid] = useState<boolean | null>(null);
  const [orcidLookupLoading, setOrcidLookupLoading] = useState(false);
  const [orcidLookupError, setOrcidLookupError] = useState("");
  const [orcidProfile, setOrcidProfile] = useState<OrcidProfile | null>(null);

  // Supporter registration state
  const [supporterName, setSupporterName] = useState("");
  const [supporterEmail, setSupporterEmail] = useState("");
  const [supporterMessage, setSupporterMessage] = useState("");
  const [supporterLoading, setSupporterLoading] = useState(false);
  const [supporterError, setSupporterError] = useState("");
  const [supporterSent, setSupporterSent] = useState(false);

  // Google connect flow (for supporter form)
  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleFormVisible, setGoogleFormVisible] = useState(false);
  const [googleTempName, setGoogleTempName] = useState("");
  const [googleTempEmail, setGoogleTempEmail] = useState("");

  // Group selection state
  const [availableGroups, setAvailableGroups] = useState<{ name: string; area: string; count: number }[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<{ name: string; area: string } | null>(null);

  const statusOptions = t.raw("statusOptions") as string[];
  const areaOptions = t.raw("areaOptions") as string[];
  const whoCanJoin = t.raw("whoCanJoin") as string[];

  function resolveIdentity() {
    const orcid = localStorage.getItem("userOrcid");
    const google = localStorage.getItem("userGoogle");
    const name = localStorage.getItem("userName") || "";
    if (orcid) {
      setIdentifiedOrcid(orcid);
      setAuthMethod("orcid");
      setView("signedin");
    } else if (google) {
      setIdentifiedGoogle({ email: google, name });
      setAuthMethod("google");
      setView("signedin");
    } else {
      setIdentifiedOrcid(null);
      setIdentifiedGoogle(null);
      setAuthMethod(null);
      setView("gate");
    }
  }

  useEffect(() => {
    resolveIdentity();
    fetch("/api/register").then(r => r.json()).then(d => setTotalCount(d.count)).catch(() => {});
  }, []);

  useEffect(() => {
    window.addEventListener("ihrg-identity-change", resolveIdentity);
    return () => window.removeEventListener("ihrg-identity-change", resolveIdentity);
  }, []);

  // view dəyişdikdə yeni .reveal elementlərini görünən edir
  useEffect(() => {
    const timer = setTimeout(() => {
      document.querySelectorAll(".reveal:not(.in-view)").forEach(el => {
        el.classList.add("in-view");
      });
    }, 50);
    return () => clearTimeout(timer);
  }, [view]);

  // Google OAuth geri dönüş — session yükləndikdə intent yoxla
  useEffect(() => {
    if (sessionStatus === "loading") return;
    const intent = sessionStorage.getItem("googleIntent");
    if (!intent || !session?.user) return;
    sessionStorage.removeItem("googleIntent");

    const name = session.user.name || "";
    const email = session.user.email || "";

    if (intent === "register") {
      setSupporterName(name);
      setSupporterEmail(email);
      setGoogleTempName(name);
      setGoogleTempEmail(email);
      setGoogleConnected(true);
      setRegType("other");
      setView("form_supporter");
      fetchAvailableGroups();
    } else if (intent === "signin") {
      const doCheck = async () => {
        const lower = email.toLowerCase();
        setGoogleLoading(true);
        setGoogleError("");
        try {
          const res = await fetch(`/api/supporter-check?email=${encodeURIComponent(lower)}`);
          const data = await res.json();
          if (!data.found) {
            setView("signin_google");
            setGoogleEmail(email);
            setGoogleError(t("googleNotFound"));
          } else {
            localStorage.setItem("userGoogle", lower);
            localStorage.setItem("userName", data.name || name);
            window.dispatchEvent(new Event("ihrg-identity-change"));
          }
        } catch {
          setView("signin_google");
          setGoogleError(t("errorNetwork"));
        } finally {
          setGoogleLoading(false);
        }
      };
      doCheck();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionStatus, session]);

  // ORCID sign-in
  function handleSignInInput(val: string) {
    const f = formatOrcid(val);
    setSignInOrcid(f);
    setSignInValid(f.length === 19 ? isValidOrcid(f) : null);
    setSignInError("");
  }

  async function handleOrcidSignIn() {
    if (!signInValid) return;
    setSignInLoading(true);
    setSignInError("");
    try {
      const res = await fetch("/api/stats");
      const data = await res.json();
      const found = (data.groups as { members: { orcid: string }[] }[])?.some(g =>
        g.members?.some(m => m.orcid?.toUpperCase() === signInOrcid.toUpperCase())
      );
      if (!found) { setSignInError(t("signInNotFound")); return; }
      localStorage.setItem("userOrcid", signInOrcid.toUpperCase());
      window.dispatchEvent(new Event("ihrg-identity-change"));
    } catch {
      setSignInError(t("errorNetwork"));
    } finally {
      setSignInLoading(false);
    }
  }

  // Google sign-in via OAuth
  function triggerGoogleSignIn(intent: "signin" | "register") {
    sessionStorage.setItem("googleIntent", intent);
    googleSignIn("google", { callbackUrl: window.location.href });
  }

  function signOut() {
    const wasGoogle = !!localStorage.getItem("userGoogle");
    localStorage.removeItem("userOrcid");
    localStorage.removeItem("userGoogle");
    localStorage.removeItem("userName");
    window.dispatchEvent(new Event("ihrg-identity-change"));
    if (wasGoogle) googleSignOut({ redirect: false });
  }

  // ORCID lookup
  function handleOrcidInput(val: string) {
    const formatted = formatOrcid(val);
    setOrcidInput(formatted);
    setOrcidProfile(null);
    setOrcidLookupError("");
    if (formatted.length === 19) setOrcidValid(isValidOrcid(formatted));
    else setOrcidValid(null);
  }

  async function lookupOrcid() {
    if (!orcidValid) return;
    setOrcidLookupLoading(true);
    setOrcidLookupError("");
    setOrcidProfile(null);
    try {
      const res = await fetch(`/api/orcid-lookup?id=${encodeURIComponent(orcidInput)}`);
      const data = await res.json();
      if (!res.ok) { setOrcidLookupError(data.error || t("orcidNotFound")); }
      else {
        setOrcidProfile(data);
        if (data.fullName) setNameValue(data.fullName);
        if (data.country) {
          const found = getCountryByCode(data.country);
          if (found) { setCountryCode(found.code); setCountryName(found.name); }
          else { setCountryName(data.country); }
        }
      }
    } catch { setOrcidLookupError(t("errorNetwork")); }
    finally { setOrcidLookupLoading(false); }
  }

  function resetOrcid() {
    setOrcidInput(""); setOrcidValid(null);
    setOrcidProfile(null); setOrcidLookupError("");
    setNameValue(""); setCountryCode(""); setCountryName("");
  }

  async function handleResearcherSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!orcidProfile) { setError(t("errorOrcidRequired")); return; }
    setLoading(true);
    const form = e.currentTarget;
    const data = {
      type: "researcher",
      name: (form.elements.namedItem("name") as HTMLInputElement).value,
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      country: countryName,
      status: (form.elements.namedItem("status") as HTMLSelectElement).value,
      area: (form.elements.namedItem("area") as HTMLSelectElement).value,
      orcid: orcidProfile.orcid,
      message: (form.elements.namedItem("message") as HTMLTextAreaElement).value,
    };
    try {
      const res = await fetch("/api/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) {
        if (result.error?.includes("ORCID")) setError(t("errorDuplicate"));
        else if (result.error?.includes("email")) setError(t("errorEmailDuplicate"));
        else setError(result.error || t("errorGeneral"));
      } else {
        setSent(true);
        setTotalCount(c => (c !== null ? c + 1 : 1));
        localStorage.setItem("userOrcid", orcidProfile.orcid);
        window.dispatchEvent(new Event("ihrg-identity-change"));
      }
    } catch { setError(t("errorNetwork")); }
    finally { setLoading(false); }
  }

  async function handleSupporterSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedGroup) return;
    setSupporterError("");
    setSupporterLoading(true);
    const data = {
      type: "other",
      name: supporterName,
      email: supporterEmail,
      country: "", status: "",
      area: selectedGroup.area,
      orcid: "",
      message: supporterMessage || `Supports: ${selectedGroup.name}`,
    };
    try {
      const res = await fetch("/api/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) {
        if (result.error?.includes("email")) setSupporterError(t("errorEmailDuplicate"));
        else setSupporterError(result.error || t("errorGeneral"));
      } else {
        setSupporterSent(true);
        localStorage.setItem("userGoogle", supporterEmail.toLowerCase());
        localStorage.setItem("userName", supporterName);
        window.dispatchEvent(new Event("ihrg-identity-change"));
      }
    } catch { setSupporterError(t("errorNetwork")); }
    finally { setSupporterLoading(false); }
  }

  async function fetchAvailableGroups() {
    setGroupsLoading(true);
    try {
      const res = await fetch("/api/stats");
      const data = await res.json();
      setAvailableGroups(
        (data.groups || []).map((g: { name: string; area: string; members: { orcid: string }[] }) => ({
          name: g.name,
          area: g.area,
          count: g.members?.length || 0,
        }))
      );
    } catch {}
    finally { setGroupsLoading(false); }
  }

  function handleGoogleConnectClick() {
    triggerGoogleSignIn("register");
  }

  function confirmGoogleConnect() {
    if (!googleTempName.trim() || !googleTempEmail.trim()) return;
    setSupporterName(googleTempName.trim());
    setSupporterEmail(googleTempEmail.trim());
    setGoogleConnected(true);
    setGoogleFormVisible(false);
    fetchAvailableGroups();
  }

  function resetSupporterForm() {
    setGoogleConnected(false);
    setGoogleFormVisible(false);
    setGoogleTempName("");
    setGoogleTempEmail("");
    setSupporterName("");
    setSupporterEmail("");
    setSupporterMessage("");
    setSupporterError("");
    setSelectedGroup(null);
    setAvailableGroups([]);
  }

  // ── Shared back button ───────────────────────────────────────────
  function BackBtn({ to }: { to: View }) {
    return (
      <button onClick={() => setView(to)}
        className="inline-flex items-center gap-1.5 text-xs font-medium mb-6 cursor-pointer transition-colors"
        style={{ color: "var(--fg-dim)" }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 5l-7 7 7 7" />
        </svg>
        {t("backBtn")}
      </button>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // LOADING
  // ════════════════════════════════════════════════════════════════
  if (view === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <svg className="animate-spin" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2">
          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // ALREADY SIGNED IN
  // ════════════════════════════════════════════════════════════════
  if (view === "signedin") {
    const isResearcher = authMethod === "orcid";
    return (
      <div className="min-h-screen pt-28 pb-24 flex items-center">
        <div className="max-w-lg mx-auto px-6 lg:px-10 w-full">
          <div className="reveal card-dark rounded-2xl p-10 flex flex-col items-center gap-5 text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: "rgba(108,71,255,0.12)", border: "2px solid rgba(108,71,255,0.35)" }}>
              {isResearcher ? (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="M22 4 12 14.01l-3-3" />
                </svg>
              ) : (
                <GoogleIcon size={28} />
              )}
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-3"
                style={isResearcher
                  ? { background: "rgba(108,71,255,0.12)", color: "#8B6FFF" }
                  : { background: "rgba(66,133,244,0.12)", color: "#4285F4" }}>
                {isResearcher ? <OrcidIcon size={12} /> : <GoogleIcon size={12} />}
                {isResearcher ? t("roleResearcher") : t("roleSupporter")}
              </div>
              <h1 className="text-2xl font-extrabold mb-2"
                style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                {isResearcher ? t("alreadyLoggedInTitle") : t("alreadyLoggedInSupporterTitle")}
              </h1>
              <p className="text-sm leading-relaxed mb-3" style={{ color: "var(--fg-muted)" }}>
                {isResearcher ? t("alreadyLoggedInDesc") : t("alreadyLoggedInSupporterDesc")}
              </p>
              {isResearcher ? (
                <p className="text-xs font-mono px-3 py-1.5 rounded-lg inline-block"
                  style={{ background: "rgba(108,71,255,0.1)", color: "#8B6FFF" }}>
                  {identifiedOrcid}
                </p>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <p className="text-sm font-semibold" style={{ color: "var(--fg)" }}>
                    {identifiedGoogle?.name}
                  </p>
                  <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
                    {identifiedGoogle?.email}
                  </p>
                </div>
              )}
            </div>

            {!isResearcher && (
              <div className="w-full rounded-xl px-4 py-3 text-xs text-left"
                style={{ background: "rgba(66,133,244,0.06)", border: "1px solid rgba(66,133,244,0.2)", color: "var(--fg-muted)" }}>
                {t("supporterNote")}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
              <Link href={`/${locale}/groups`}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white transition-all hover:-translate-y-0.5"
                style={{ background: "#6C47FF", boxShadow: "0 4px 20px rgba(108,71,255,0.3)" }}>
                {t("myGroupBtn")}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
              <button onClick={signOut}
                className="flex-1 px-6 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer"
                style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
                {t("signOutLink")}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // GATE — sign in or sign up
  // ════════════════════════════════════════════════════════════════
  if (view === "gate") {
    return (
      <div className="min-h-screen pt-28 pb-24">
        <div className="max-w-3xl mx-auto px-6 lg:px-10">
          <div className="reveal mb-12">
            <div className="section-line mb-6">{t("label")}</div>
            <h1 className="text-5xl lg:text-6xl font-extrabold"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
              {t("title")}{" "}
              <span style={{ color: "#6C47FF" }}>{t("titleHighlight")}</span>
            </h1>
            <p className="mt-4 text-base max-w-lg leading-relaxed" style={{ color: "var(--fg-muted)" }}>
              {t("regTypeTitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Sign In card */}
            <button
              onClick={() => setView("signin")}
              className="reveal reveal-d1 card-dark rounded-2xl p-8 text-left flex flex-col gap-4 cursor-pointer transition-all hover:-translate-y-1 group"
              style={{ border: "1px solid var(--card-border)" }}
            >
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(108,71,255,0.12)", border: "1px solid rgba(108,71,255,0.25)" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8B6FFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                  <polyline points="10 17 15 12 10 7" />
                  <line x1="15" y1="12" x2="3" y2="12" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {t("gateSignInTitle")}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {t("gateSignInDesc")}
                </p>
              </div>
              <div className="mt-auto flex items-center gap-2 text-sm font-semibold" style={{ color: "#8B6FFF" }}>
                <OrcidIcon size={14} />
                <span className="text-xs" style={{ color: "var(--fg-dim)" }}>ORCID iD</span>
                <span className="text-xs" style={{ color: "var(--fg-dim)" }}>•</span>
                <GoogleIcon size={14} />
                <span className="text-xs" style={{ color: "var(--fg-dim)" }}>Google</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  className="ml-auto group-hover:translate-x-1 transition-transform" style={{ color: "#8B6FFF" }}>
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
            </button>

            {/* Sign Up card */}
            <button
              onClick={() => setView("regtype")}
              className="reveal reveal-d2 card-dark rounded-2xl p-8 text-left flex flex-col gap-4 cursor-pointer transition-all hover:-translate-y-1 group"
              style={{ border: "1px solid var(--card-border)" }}
            >
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(108,71,255,0.06)", border: "1px solid var(--icon-box-border)" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--fg-muted)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {t("gateSignUpTitle")}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {t("gateSignUpDesc")}
                </p>
              </div>
              <div className="mt-auto flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--fg-muted)" }}>
                <span className="text-xs" style={{ color: "var(--fg-dim)" }}>{t("regTypeResearcher")}</span>
                <span className="text-xs" style={{ color: "var(--fg-dim)" }}>•</span>
                <span className="text-xs" style={{ color: "var(--fg-dim)" }}>{t("regTypeSupporterTitle")}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  className="ml-auto group-hover:translate-x-1 transition-transform">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          </div>

          <div className="reveal mt-6 rounded-xl px-5 py-3 text-xs"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-dim)" }}>
            {t("regTypeOtherNote")}
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // SIGN IN — method selection
  // ════════════════════════════════════════════════════════════════
  if (view === "signin") {
    return (
      <div className="min-h-screen pt-28 pb-24">
        <div className="max-w-3xl mx-auto px-6 lg:px-10">
          <div className="reveal mb-12">
            <BackBtn to="gate" />
            <div className="section-line mb-6">{t("label")}</div>
            <h1 className="text-5xl lg:text-6xl font-extrabold"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
              {t("signInTitle")}{" "}
              <span style={{ color: "#6C47FF" }}>{t("signInTitleHighlight")}</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed" style={{ color: "var(--fg-muted)" }}>
              {t("signInMethod")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* ORCID option */}
            <button
              onClick={() => setView("signin_orcid")}
              className="reveal reveal-d1 card-dark rounded-2xl p-8 text-left flex flex-col gap-4 cursor-pointer transition-all hover:-translate-y-1 group"
              style={{ border: "1px solid rgba(108,71,255,0.3)" }}
            >
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(166,206,57,0.15)", border: "1px solid rgba(166,206,57,0.3)" }}>
                <OrcidIcon size={28} />
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {t("signInOrcidCard")}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {t("signInOrcidCardDesc")}
                </p>
              </div>
              <div className="mt-auto flex items-center gap-2">
                <span className="text-xs px-2.5 py-1 rounded-full font-semibold"
                  style={{ background: "rgba(108,71,255,0.12)", color: "#8B6FFF" }}>
                  {t("roleResearcher")}
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8B6FFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  className="ml-auto group-hover:translate-x-1 transition-transform">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
            </button>

            {/* Google option */}
            <button
              onClick={() => triggerGoogleSignIn("signin")}
              className="reveal reveal-d2 card-dark rounded-2xl p-8 text-left flex flex-col gap-4 cursor-pointer transition-all hover:-translate-y-1 group"
              style={{ border: "1px solid rgba(66,133,244,0.3)" }}
            >
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(66,133,244,0.1)", border: "1px solid rgba(66,133,244,0.25)" }}>
                <GoogleIcon size={28} />
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {t("signInGoogleCard")}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {t("signInGoogleCardDesc")}
                </p>
              </div>
              <div className="mt-auto flex items-center gap-2">
                <span className="text-xs px-2.5 py-1 rounded-full font-semibold"
                  style={{ background: "rgba(66,133,244,0.12)", color: "#4285F4" }}>
                  {t("roleSupporter")}
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4285F4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  className="ml-auto group-hover:translate-x-1 transition-transform">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          </div>

          <p className="reveal text-xs text-center mt-6" style={{ color: "var(--fg-dim)" }}>
            {t("gateSignUpTitle")}{" "}
            <button onClick={() => setView("regtype")}
              className="underline cursor-pointer font-semibold"
              style={{ color: "#8B6FFF" }}>
              {t("signUpLink")}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // SIGN IN — ORCID iD
  // ════════════════════════════════════════════════════════════════
  if (view === "signin_orcid") {
    return (
      <div className="min-h-screen pt-28 pb-24">
        <div className="max-w-lg mx-auto px-6 lg:px-10">
          <div className="reveal mb-10">
            <BackBtn to="signin" />
            <div className="section-line mb-6">{t("label")}</div>
            <h1 className="text-5xl lg:text-6xl font-extrabold"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
              {t("signInTitle")}{" "}
              <span style={{ color: "#6C47FF" }}>{t("signInTitleHighlight")}</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed" style={{ color: "var(--fg-muted)" }}>
              {t("signInSubtitle")}
            </p>
          </div>

          <div className="reveal card-dark rounded-2xl p-8 flex flex-col gap-4">
            <div className="flex items-center gap-2 mb-1">
              <OrcidIcon size={18} />
              <span className="text-sm font-semibold" style={{ color: "var(--fg)" }}>ORCID iD</span>
              <span className="ml-auto text-xs px-2.5 py-0.5 rounded-full"
                style={{ background: "rgba(108,71,255,0.12)", color: "#8B6FFF" }}>
                {t("roleResearcher")}
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={signInOrcid}
                onChange={e => handleSignInInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleOrcidSignIn()}
                placeholder="0000-0000-0000-0000"
                maxLength={19}
                className="flex-1 rounded-xl px-4 py-3 text-sm focus:outline-none font-mono transition-colors"
                style={{
                  background: "var(--input-bg)",
                  border: `1px solid ${signInValid === true ? "rgba(108,71,255,0.5)" : signInValid === false ? "rgba(239,68,68,0.4)" : "var(--input-border)"}`,
                  color: "var(--fg)",
                }}
              />
              <button
                onClick={handleOrcidSignIn}
                disabled={signInValid !== true || signInLoading}
                className="px-5 py-3 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                style={{ background: "#6C47FF" }}
              >
                {signInLoading ? (
                  <span className="flex items-center gap-1.5">
                    <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                    {t("signInVerifying")}
                  </span>
                ) : t("signInVerifyBtn")}
              </button>
            </div>

            {signInValid === false && (
              <p className="text-xs" style={{ color: "#f87171" }}>{t("orcidFormatError")}</p>
            )}
            {signInError && (
              <div className="rounded-xl px-4 py-3 text-sm"
                style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>
                {signInError}
                <button onClick={() => setView("regtype")}
                  className="ml-2 underline cursor-pointer font-semibold"
                  style={{ color: "#8B6FFF" }}>
                  {t("signUpLink")} →
                </button>
              </div>
            )}
          </div>

          <p className="reveal text-xs text-center mt-6" style={{ color: "var(--fg-dim)" }}>
            {t("gateSignUpTitle")}{" "}
            <button onClick={() => setView("regtype")}
              className="underline cursor-pointer font-semibold"
              style={{ color: "#8B6FFF" }}>
              {t("signUpLink")}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // SIGN IN — Google (OAuth callback error state)
  // ════════════════════════════════════════════════════════════════
  if (view === "signin_google") {
    return (
      <div className="min-h-screen pt-28 pb-24 flex items-center">
        <div className="max-w-md mx-auto px-6 lg:px-10 w-full">
          <div className="reveal card-dark rounded-2xl p-10 flex flex-col items-center gap-5 text-center">
            {googleLoading ? (
              <>
                <svg className="animate-spin" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#4285F4" strokeWidth="2">
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
                <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
                  Google hesabı yoxlanılır…
                </p>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(239,68,68,0.1)", border: "2px solid rgba(239,68,68,0.3)" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-bold mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                    Hesab tapılmadı
                  </h2>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                    {googleEmail && <span className="font-medium" style={{ color: "var(--fg)" }}>{googleEmail}</span>}
                    {" "}{t("googleNotFound")}
                  </p>
                </div>
                <div className="flex flex-col gap-3 w-full">
                  <button
                    onClick={() => { setView("form_supporter"); setRegType("other"); }}
                    className="w-full py-3 rounded-xl font-semibold text-sm text-white cursor-pointer flex items-center justify-center gap-2"
                    style={{ background: "#4285F4" }}>
                    <GoogleIcon size={16} />
                    Dəstəkçi kimi qeydiyyat
                  </button>
                  <button onClick={() => setView("signin")}
                    className="w-full py-3 rounded-xl text-sm font-medium cursor-pointer"
                    style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-muted)" }}>
                    {t("backBtn")}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // REG TYPE SELECTOR
  // ════════════════════════════════════════════════════════════════
  if (view === "regtype") {
    return (
      <div className="min-h-screen pt-28 pb-24">
        <div className="max-w-3xl mx-auto px-6 lg:px-10">
          <div className="reveal mb-12">
            <BackBtn to="gate" />
            <div className="section-line mb-6">{t("label")}</div>
            <h1 className="text-5xl lg:text-6xl font-extrabold"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
              {t("title")}{" "}
              <span style={{ color: "#6C47FF" }}>{t("titleHighlight")}</span>
            </h1>
            <p className="mt-4 text-base max-w-lg leading-relaxed" style={{ color: "var(--fg-muted)" }}>
              {t("regTypeTitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Researcher */}
            <button
              onClick={() => { setRegType("researcher"); setView("form"); }}
              className="reveal reveal-d1 card-dark rounded-2xl p-8 text-left flex flex-col gap-4 cursor-pointer transition-all hover:-translate-y-1 group"
              style={{ border: "1px solid rgba(108,71,255,0.3)" }}
            >
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(108,71,255,0.12)", border: "1px solid rgba(108,71,255,0.25)" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8B6FFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {t("regTypeResearcher")}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {t("regTypeResearcherDesc")}
                </p>
              </div>
              <div className="mt-auto flex items-center gap-2 text-sm font-semibold" style={{ color: "#8B6FFF" }}>
                <OrcidIcon size={16} />
                ORCID iD
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  className="ml-auto group-hover:translate-x-1 transition-transform">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
            </button>

            {/* Supporter */}
            <button
              onClick={() => { setRegType("other"); setView("form_supporter"); }}
              className="reveal reveal-d2 card-dark rounded-2xl p-8 text-left flex flex-col gap-4 cursor-pointer transition-all hover:-translate-y-1 group"
              style={{ border: "1px solid rgba(66,133,244,0.3)" }}
            >
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: "rgba(66,133,244,0.1)", border: "1px solid rgba(66,133,244,0.25)" }}>
                <GoogleIcon size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold mb-2"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {t("regTypeSupporterTitle")}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {t("regTypeSupporterDesc")}
                </p>
              </div>
              <div className="mt-auto flex items-center gap-2 text-sm font-semibold" style={{ color: "#4285F4" }}>
                <GoogleIcon size={16} />
                Google
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                  className="ml-auto group-hover:translate-x-1 transition-transform">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
            </button>
          </div>

          <div className="reveal mt-6 rounded-xl px-5 py-3 text-xs"
            style={{ background: "var(--icon-box-bg)", border: "1px solid var(--icon-box-border)", color: "var(--fg-dim)" }}>
            {t("regTypeOtherNote")}
          </div>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // FORM — SUPPORTER
  // ════════════════════════════════════════════════════════════════
  if (view === "form_supporter") {
    return (
      <div className="min-h-screen pt-28 pb-24">
        <div className="max-w-xl mx-auto px-6 lg:px-10">
          <div className="reveal mb-12">
            <button
              onClick={() => { resetSupporterForm(); setView("regtype"); }}
              className="inline-flex items-center gap-1.5 text-xs font-medium mb-6 cursor-pointer"
              style={{ color: "var(--fg-dim)" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 5l-7 7 7 7" />
              </svg>
              {t("backBtn")}
            </button>
            <div className="section-line mb-6">{t("regTypeSupporterTitle")}</div>
            <h1 className="text-5xl lg:text-6xl font-extrabold"
              style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
              {t("title")}{" "}
              <span style={{ color: "#4285F4" }}>{t("titleHighlight")}</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed" style={{ color: "var(--fg-muted)" }}>
              {t("regTypeSupporterDesc")}
            </p>
          </div>

          {supporterSent ? (
            <div className="reveal card-dark rounded-2xl p-10 flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(66,133,244,0.12)", border: "2px solid rgba(66,133,244,0.35)" }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#4285F4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="M22 4 12 14.01l-3-3" />
                </svg>
              </div>
              <h3 className="text-xl font-bold"
                style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                {t("supporterSuccessTitle")}
              </h3>
              <p className="text-sm" style={{ color: "var(--fg-muted)" }}>{t("supporterSuccessDesc")}</p>
              {selectedGroup && (
                <p className="text-xs px-4 py-2 rounded-xl font-medium"
                  style={{ background: "rgba(66,133,244,0.1)", border: "1px solid rgba(66,133,244,0.2)", color: "#4285F4" }}>
                  {selectedGroup.name}
                </p>
              )}
              <Link href={`/${locale}/groups`}
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium underline" style={{ color: "#4285F4" }}>
                {t("myGroupBtn")}
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSupporterSubmit} className="flex flex-col gap-4">

              {/* ── STEP 1: Google Connect ─────────────────────── */}
              <div className="reveal card-dark rounded-2xl overflow-hidden">
                {/* Step header */}
                <div className="flex items-center gap-3 px-6 py-4"
                  style={{ borderBottom: "1px solid var(--divider)" }}>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-none"
                    style={googleConnected
                      ? { background: "#34A853", color: "white" }
                      : { background: "rgba(66,133,244,0.15)", color: "#4285F4" }}>
                    {googleConnected ? "✓" : "1"}
                  </div>
                  <span className="text-sm font-semibold" style={{ color: "var(--fg)" }}>
                    Google ilə əlaqə
                  </span>
                  {googleConnected && (
                    <button type="button" onClick={resetSupporterForm}
                      className="ml-auto text-xs cursor-pointer"
                      style={{ color: "var(--fg-dim)" }}>
                      Dəyiş
                    </button>
                  )}
                </div>

                <div className="p-6">
                  {/* Not connected yet — Google OAuth button */}
                  {!googleConnected && (
                    <button
                      type="button"
                      onClick={handleGoogleConnectClick}
                      className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5 cursor-pointer"
                      style={{ background: "white", color: "#3c4043", boxShadow: "0 2px 8px rgba(0,0,0,0.25)" }}>
                      <GoogleIcon size={18} />
                      Google ilə daxil ol
                    </button>
                  )}

                  {/* Connected — show user info */}
                  {googleConnected && (
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-none"
                        style={{ background: "rgba(66,133,244,0.15)", color: "#4285F4" }}>
                        {supporterName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold" style={{ color: "var(--fg)" }}>{supporterName}</p>
                        <p className="text-xs" style={{ color: "var(--fg-muted)" }}>{supporterEmail}</p>
                      </div>
                      <span className="ml-auto text-xs px-2.5 py-1 rounded-full font-semibold"
                        style={{ background: "rgba(52,168,83,0.12)", color: "#34A853" }}>
                        Bağlıdır
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* ── STEP 2: Group Selection ───────────────────── */}
              {googleConnected && (
                <div className="reveal card-dark rounded-2xl overflow-hidden">
                  <div className="flex items-center gap-3 px-6 py-4"
                    style={{ borderBottom: "1px solid var(--divider)" }}>
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-none"
                      style={selectedGroup
                        ? { background: "#34A853", color: "white" }
                        : { background: "rgba(108,71,255,0.15)", color: "#8B6FFF" }}>
                      {selectedGroup ? "✓" : "2"}
                    </div>
                    <span className="text-sm font-semibold" style={{ color: "var(--fg)" }}>
                      Tədqiqat qrupu seçin
                    </span>
                    {selectedGroup && (
                      <span className="ml-auto text-xs px-2.5 py-1 rounded-full"
                        style={{ background: "rgba(108,71,255,0.1)", color: "#8B6FFF", maxWidth: "140px" }}
                        title={selectedGroup.name}>
                        {selectedGroup.name.length > 18 ? selectedGroup.name.slice(0, 18) + "…" : selectedGroup.name}
                      </span>
                    )}
                  </div>

                  <div className="p-6">
                    {groupsLoading ? (
                      <div className="flex justify-center py-6">
                        <svg className="animate-spin" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2">
                          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                        </svg>
                      </div>
                    ) : availableGroups.length === 0 ? (
                      <p className="text-sm text-center py-4" style={{ color: "var(--fg-muted)" }}>
                        Qrup tapılmadı.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {availableGroups.map(group => (
                          <button
                            key={group.area}
                            type="button"
                            onClick={() => setSelectedGroup({ name: group.name, area: group.area })}
                            className="w-full text-left rounded-xl px-4 py-3.5 transition-all cursor-pointer flex items-center gap-3"
                            style={{
                              background: selectedGroup?.area === group.area
                                ? "rgba(108,71,255,0.12)"
                                : "var(--bg)",
                              border: `1px solid ${selectedGroup?.area === group.area
                                ? "rgba(108,71,255,0.45)"
                                : "var(--divider)"}`,
                            }}>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold truncate" style={{ color: "var(--fg)" }}>
                                {group.name}
                              </p>
                              <p className="text-xs mt-0.5" style={{ color: "var(--fg-dim)" }}>
                                {group.area} · {group.count} üzv
                              </p>
                            </div>
                            <div className="w-4 h-4 rounded-full border-2 flex-none flex items-center justify-center"
                              style={{
                                borderColor: selectedGroup?.area === group.area ? "#6C47FF" : "var(--fg-dim)",
                                background: selectedGroup?.area === group.area ? "#6C47FF" : "transparent",
                              }}>
                              {selectedGroup?.area === group.area && (
                                <div className="w-1.5 h-1.5 rounded-full bg-white" />
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── Optional message ──────────────────────────── */}
              {selectedGroup && (
                <div className="reveal flex flex-col gap-2">
                  <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
                    {t("messageLabel")} <span style={{ color: "var(--fg-dim)" }}>(İstəyə bağlı)</span>
                  </label>
                  <textarea
                    value={supporterMessage}
                    onChange={e => setSupporterMessage(e.target.value)}
                    rows={2}
                    placeholder={t("messagePlaceholder")}
                    className="w-full rounded-xl px-4 py-3 text-sm resize-none focus:outline-none transition-colors"
                    style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
                  />
                </div>
              )}

              {supporterError && (
                <div className="rounded-xl px-4 py-3 text-sm"
                  style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>
                  {supporterError}
                </div>
              )}

              {/* ── Submit ───────────────────────────────────── */}
              <button
                type="submit"
                disabled={!googleConnected || !selectedGroup || supporterLoading}
                className="w-full py-3.5 rounded-xl font-semibold text-sm text-white transition-all hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
                style={{ background: "#4285F4", boxShadow: "0 4px 20px rgba(66,133,244,0.3)" }}>
                {supporterLoading ? (
                  <>
                    <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                    {t("submitting")}
                  </>
                ) : (
                  <>
                    <GoogleIcon size={16} />
                    {t("supporterSubmitBtn")}
                  </>
                )}
              </button>

              <div className="text-xs text-center" style={{ color: "var(--fg-dim)" }}>
                {t("supporterNote")}
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // FORM — RESEARCHER
  // ════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-screen pt-28 pb-24">
      <div className="max-w-6xl mx-auto px-6 lg:px-10">
        <div className="reveal mb-14">
          <button onClick={() => { setView("regtype"); setSent(false); setError(""); }}
            className="inline-flex items-center gap-1.5 text-xs font-medium mb-6 cursor-pointer transition-colors"
            style={{ color: "var(--fg-dim)" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 5l-7 7 7 7" />
            </svg>
            {t("backBtn")}
          </button>
          <div className="section-line mb-6">{t("regTypeResearcher")}</div>
          <h1 className="text-5xl lg:text-6xl font-extrabold"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("title")}{" "}
            <span style={{ color: "#6C47FF" }}>{t("titleHighlight")}</span>
          </h1>
          <p className="mt-4 text-base max-w-lg leading-relaxed" style={{ color: "var(--fg-muted)" }}>
            {t("subtitle")}
          </p>
          {totalCount !== null && (
            <div className="inline-flex items-center gap-2.5 mt-6 px-4 py-2.5 rounded-xl text-sm font-medium"
              style={{ background: "rgba(108,71,255,0.1)", border: "1px solid rgba(108,71,255,0.25)", color: "#8B6FFF" }}>
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: "#6C47FF" }} />
              {t("activeMembersPrefix")}{" "}
              <strong style={{ color: "var(--fg)", margin: "0 4px" }}>{totalCount}</strong>{" "}
              {t("activeMembersSuffix")}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
          <div className="lg:col-span-2 flex flex-col gap-5">
            <div className="reveal reveal-d1 card-dark rounded-2xl p-6">
              <h3 className="text-sm font-bold mb-4"
                style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                {t("whoCanJoinTitle")}
              </h3>
              <ul className="flex flex-col gap-2">
                {whoCanJoin.map(w => (
                  <li key={w} className="flex items-center gap-2.5 text-xs" style={{ color: "var(--fg-muted)" }}>
                    <span className="w-1.5 h-1.5 rounded-full flex-none" style={{ background: "#6C47FF" }} />
                    {w}
                  </li>
                ))}
              </ul>
            </div>
            <div className="reveal reveal-d2 card-dark rounded-2xl p-6 flex gap-4 items-start">
              <div className="icon-box flex-none" style={{ color: "#6C47FF" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </div>
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: "var(--fg-dim)" }}>Email</p>
                <p className="text-sm" style={{ color: "var(--fg-muted)" }}>info@ihrg.org</p>
              </div>
            </div>
            <div className="reveal reveal-d3 card-dark rounded-2xl p-6">
              <div className="flex items-start gap-3">
                <OrcidIcon size={20} />
                <div>
                  <p className="text-xs font-bold mb-1" style={{ color: "var(--fg)" }}>{t("orcidExplainTitle")}</p>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                    {t("orcidExplainDesc")}{" "}
                    <a href="https://orcid.org/register" target="_blank" rel="noopener noreferrer"
                      className="underline" style={{ color: "#8B6FFF" }}>orcid.org</a>.
                  </p>
                </div>
              </div>
            </div>
            <div className="reveal reveal-d4 rounded-2xl p-6 text-center"
              style={{ background: "rgba(108,71,255,0.08)", border: "1px solid rgba(108,71,255,0.2)" }}>
              <p className="text-sm font-medium italic leading-relaxed" style={{ color: "#8B6FFF" }}>
                {t("quote")}
              </p>
            </div>
          </div>

          <div className="reveal reveal-d2 lg:col-span-3">
            {sent ? (
              <div className="card-dark rounded-2xl p-10 text-center flex flex-col items-center justify-center gap-4">
                <div className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(108,71,255,0.12)", border: "2px solid rgba(108,71,255,0.35)" }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6C47FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="M22 4 12 14.01l-3-3" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {t("successTitle")}
                </h3>
                <p className="text-sm max-w-xs" style={{ color: "var(--fg-muted)" }}>{t("successDesc")}</p>
                {totalCount !== null && (
                  <p className="text-xs px-4 py-2 rounded-lg" style={{ background: "rgba(108,71,255,0.1)", color: "#8B6FFF" }}>
                    {t("memberText", { n: totalCount })}
                  </p>
                )}
                <Link href={`/${locale}/groups`} className="mt-2 text-sm font-medium underline" style={{ color: "#8B6FFF" }}>
                  {t("viewGroupsBtn")}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleResearcherSubmit} className="card-dark rounded-2xl p-8 flex flex-col gap-5">
                {error && (
                  <div className="rounded-xl px-4 py-3 text-sm"
                    style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171" }}>
                    {error}
                  </div>
                )}

                {/* ORCID section */}
                <div className="rounded-2xl p-5 flex flex-col gap-3"
                  style={{
                    background: "var(--bg)",
                    border: `1.5px solid ${orcidProfile ? "rgba(34,197,94,0.4)" : "rgba(108,71,255,0.25)"}`,
                  }}>
                  <div className="flex items-center gap-2">
                    <OrcidIcon size={16} />
                    <p className="text-sm font-semibold" style={{ color: "var(--fg)" }}>{t("orcidSection")}</p>
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium ml-auto"
                      style={{ background: "rgba(108,71,255,0.12)", color: "#8B6FFF" }}>{t("requiredTag")}</span>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input type="text" value={orcidInput}
                        onChange={e => handleOrcidInput(e.target.value)}
                        placeholder={t("orcidPlaceholder")} maxLength={19} disabled={!!orcidProfile}
                        className="w-full rounded-xl px-4 py-3 text-sm focus:outline-none font-mono transition-colors disabled:opacity-60"
                        style={{
                          background: "var(--input-bg)",
                          border: `1px solid ${orcidProfile ? "rgba(34,197,94,0.5)" : orcidValid === true ? "rgba(108,71,255,0.5)" : orcidValid === false ? "rgba(239,68,68,0.5)" : "var(--input-border)"}`,
                          color: "var(--fg)",
                        }} />
                      {orcidValid === false && !orcidProfile && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6 6 18M6 6l12 12" />
                          </svg>
                        </span>
                      )}
                    </div>
                    {orcidProfile ? (
                      <button type="button" onClick={resetOrcid}
                        className="px-4 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
                        style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", color: "var(--fg-muted)" }}>
                        {t("changeBtn")}
                      </button>
                    ) : (
                      <button type="button" onClick={lookupOrcid}
                        disabled={orcidValid !== true || orcidLookupLoading}
                        className="px-4 py-3 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                        style={{ background: "#6C47FF" }}>
                        {orcidLookupLoading ? (
                          <span className="flex items-center gap-1.5">
                            <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                            </svg>
                            {t("orcidSearching")}
                          </span>
                        ) : t("orcidBtn")}
                      </button>
                    )}
                  </div>
                  {orcidValid === false && <p className="text-xs" style={{ color: "#f87171" }}>{t("orcidFormatError")}</p>}
                  {orcidLookupError && <p className="text-xs" style={{ color: "#f87171" }}>{orcidLookupError}</p>}
                  {orcidProfile && (
                    <div className="rounded-xl p-4 flex flex-col gap-3"
                      style={{ background: "rgba(34,197,94,0.05)", border: "1px solid rgba(34,197,94,0.2)" }}>
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center flex-none text-sm font-bold"
                          style={{ background: "rgba(108,71,255,0.15)", color: "#8B6FFF" }}>
                          {orcidProfile.fullName ? orcidProfile.fullName.charAt(0).toUpperCase() : "?"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold" style={{ color: "var(--fg)" }}>{orcidProfile.fullName || "—"}</p>
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                              style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e" }}>
                              {t("verifiedTag")}
                            </span>
                          </div>
                          <a href={`https://orcid.org/${orcidProfile.orcid}`} target="_blank" rel="noopener noreferrer"
                            className="text-xs font-mono" style={{ color: "#8B6FFF" }}>
                            orcid.org/{orcidProfile.orcid}
                          </a>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {orcidProfile.institution && (
                          <ProfileDetail
                            icon={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>}
                            label={t("orgLabel")} value={[orcidProfile.institution, orcidProfile.department].filter(Boolean).join(", ")} />
                        )}
                        {orcidProfile.role && (
                          <ProfileDetail
                            icon={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>}
                            label={t("roleLabel")} value={orcidProfile.role} />
                        )}
                        {orcidProfile.country && (
                          <ProfileDetail
                            icon={<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>}
                            label={t("countryLabel")} value={orcidProfile.country} />
                        )}
                      </div>
                      {orcidProfile.keywords.length > 0 && (
                        <div>
                          <p className="text-xs mb-1.5" style={{ color: "var(--fg-dim)" }}>{t("keywordsLabel")}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {orcidProfile.keywords.map(kw => (
                              <span key={kw} className="text-xs px-2.5 py-1 rounded-full"
                                style={{ background: "rgba(108,71,255,0.12)", color: "#8B6FFF" }}>{kw}</span>
                            ))}
                          </div>
                        </div>
                      )}
                      {orcidProfile.biography && (
                        <p className="text-xs leading-relaxed line-clamp-3" style={{ color: "var(--fg-muted)" }}>
                          {orcidProfile.biography}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <Field label={t("nameLabel")} name="name" type="text" placeholder={t("namePlaceholder")} required
                    value={nameValue} onChange={setNameValue} />
                  <Field label={t("emailLabel")} name="email" type="email" placeholder={t("emailPlaceholder")} required />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>{t("countryLabel")}</label>
                  <CountrySelect value={countryCode || countryName}
                    onChange={(name, code) => { setCountryName(name); setCountryCode(code); }} required />
                </div>
                <SelectField label={t("statusLabel")} name="status" options={statusOptions} placeholder={t("selectPlaceholder")} />
                <SelectField label={t("areaLabel")} name="area" options={areaOptions} placeholder={t("selectPlaceholder")} required />

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>{t("messageLabel")}</label>
                  <textarea name="message" rows={3} placeholder={t("messagePlaceholder")}
                    className="w-full rounded-xl px-4 py-3 text-sm resize-none focus:outline-none transition-colors"
                    style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }} />
                </div>

                <p className="text-xs" style={{ color: "var(--fg-dim)" }}>{t("requiredNote")}</p>

                <button type="submit" disabled={loading || !orcidProfile}
                  className="w-full py-3.5 rounded-xl font-semibold text-sm text-white transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  style={{ background: "#6C47FF", boxShadow: "0 4px 20px rgba(108,71,255,0.3)" }}>
                  {loading ? t("submitting") : !orcidProfile ? t("orcidBtn") : t("submitBtn")}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return <Suspense><ContactForm /></Suspense>;
}

function ProfileDetail({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 flex-none" style={{ color: "var(--fg-dim)" }}>{icon}</span>
      <div className="min-w-0">
        <p className="text-xs" style={{ color: "var(--fg-dim)" }}>{label}</p>
        <p className="text-xs font-medium truncate" style={{ color: "var(--fg-muted)" }}>{value}</p>
      </div>
    </div>
  );
}

function OrcidIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" fill="none">
      <circle cx="128" cy="128" r="128" fill="#A6CE39" />
      <path d="M86.3 186.2H70.9V79.1h15.4v107.1zM108.9 79.1h41.6c39.6 0 57 28.3 57 53.6 0 27.5-21.5 53.6-56.8 53.6h-41.8V79.1zm15.4 93.3h24.5c34.9 0 42.9-26.5 42.9-39.7C191.7 111.2 178 93 148 93h-23.7v79.4zM88.7 56.8c0 5.5-4.5 10.1-10.1 10.1s-10.1-4.6-10.1-10.1c0-5.6 4.5-10.1 10.1-10.1s10.1 4.6 10.1 10.1z" fill="white" />
    </svg>
  );
}

function GoogleIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

function Field({ label, name, type, placeholder, required, value, onChange }: {
  label: string; name: string; type: string; placeholder: string; required?: boolean;
  value?: string; onChange?: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>{label}</label>
      <input id={name} name={name} type={type} placeholder={placeholder} required={required}
        value={value ?? undefined} onChange={onChange ? e => onChange(e.target.value) : undefined}
        className="w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors"
        style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}
        onFocus={e => (e.target.style.borderColor = "rgba(108,71,255,0.6)")}
        onBlur={e => (e.target.style.borderColor = "var(--input-border)")} />
    </div>
  );
}

function SelectField({ label, name, options, placeholder, required }: {
  label: string; name: string; options: string[]; placeholder: string; required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>{label}</label>
      <select name={name} required={required}
        className="w-full rounded-xl px-4 py-3 text-sm focus:outline-none transition-colors cursor-pointer"
        style={{ background: "var(--input-bg)", border: "1px solid var(--input-border)", color: "var(--fg)" }}>
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
