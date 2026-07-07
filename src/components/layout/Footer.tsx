"use client";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";

const DISCORD_URL = process.env.NEXT_PUBLIC_DISCORD_URL;

export default function Footer() {
  const t = useTranslations("footer");
  const locale = useLocale();

  const footerLinks = {
    [t("platform")]: [
      { label: t("links.home"), href: `/${locale}` },
      { label: t("links.about"), href: `/${locale}/about` },
      { label: t("links.research"), href: `/${locale}/research` },
      { label: t("links.solutions"), href: `/${locale}/solutions` },
    ],
    [t("joinUs")]: [
      { label: t("links.join"), href: `/${locale}/contact` },
      { label: t("links.mission"), href: `/${locale}/about#mission` },
      { label: t("links.vision"), href: `/${locale}/about#vision` },
      { label: t("links.values"), href: `/${locale}/about#values` },
    ],
  };

  return (
    <footer className="relative mt-24" style={{ borderTop: "1px solid var(--divider)" }}>
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-5">
              <DotGridIcon />
              <div className="flex flex-col leading-none">
                <span className="text-base font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  IHRG
                </span>
                <span className="text-[10px]" style={{ color: "var(--fg-muted)" }}>
                  International Hero Researchers Group
                </span>
              </div>
            </div>
            <p className="text-sm leading-relaxed max-w-xs" style={{ color: "var(--fg-muted)" }}>
              {t("description")}
            </p>
            <p className="text-xs mt-4 italic" style={{ color: "var(--fg-dim)" }}>
              {t("quote")}
            </p>
            <div className="flex gap-3 mt-6">
              {["twitter", "linkedin", "github"].map((s) => (
                <a key={s} href="#" aria-label={s}
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                  style={{ border: "1px solid var(--card-border)", color: "var(--fg-dim)" }}>
                  <SocialIcon name={s} />
                </a>
              ))}
              {DISCORD_URL && (
                <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" aria-label="Discord"
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                  style={{ background: "#5865F2", border: "1px solid #5865F2", color: "white" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                  </svg>
                </a>
              )}
            </div>
          </div>

          {Object.entries(footerLinks).map(([group, links]) => (
            <div key={group}>
              <h4 className="text-xs font-semibold uppercase tracking-widest mb-5" style={{ color: "var(--fg-dim)" }}>
                {group}
              </h4>
              <ul className="flex flex-col gap-3">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm transition-colors" style={{ color: "var(--fg-muted)" }}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{ borderTop: "1px solid var(--divider)" }}>
          <p className="text-xs" style={{ color: "var(--fg-dim)" }}>
            © {new Date().getFullYear()} International Hero Researchers Group. {t("rights")}
          </p>
          <p className="text-xs" style={{ color: "var(--fg-dim)" }}>
            {t("motto")}
          </p>
        </div>
      </div>
    </footer>
  );
}

function DotGridIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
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

function SocialIcon({ name }: { name: string }) {
  if (name === "twitter")
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>;
  if (name === "linkedin")
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>;
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" /></svg>;
}
