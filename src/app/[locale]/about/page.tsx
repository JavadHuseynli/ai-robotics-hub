import { getTranslations } from "next-intl/server";
import Link from "next/link";
import StrategySection from "@/components/layout/StrategySection";

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });

  const values = t.raw("values") as { title: string; desc: string }[];
  const outcomes = t.raw("outcomes") as string[];

  return (
    <div className="min-h-screen pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">

        {/* Hero */}
        <div className="reveal max-w-3xl mb-20">
          <div className="section-line mb-6">{t("label")}</div>
          <h1 className="text-5xl lg:text-6xl font-extrabold leading-tight"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("title")} <span style={{ color: "#6C47FF" }}>{t("titleHighlight")}</span>
          </h1>
          <p className="mt-6 text-lg leading-relaxed" style={{ color: "var(--fg-muted)" }}>{t("desc1")}</p>
          <p className="mt-4 text-base leading-relaxed" style={{ color: "var(--fg-muted)" }}>{t("desc2")}</p>
        </div>

        {/* Mission & Vision */}
        <div id="mission" className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-20">
          <div className="reveal reveal-d1 card-dark rounded-2xl p-8">
            <div className="icon-box mb-5" style={{ color: "#6C47FF" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
              </svg>
            </div>
            <h2 className="text-xl font-bold mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
              {t("missionTitle")}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>{t("missionDesc")}</p>
          </div>

          <div id="vision" className="reveal reveal-d2 card-dark rounded-2xl p-8">
            <div className="icon-box mb-5" style={{ color: "#6C47FF" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
              </svg>
            </div>
            <h2 className="text-xl font-bold mb-4" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
              {t("visionTitle")}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>{t("visionDesc")}</p>
          </div>
        </div>

        {/* Values */}
        <div id="values" className="mb-20">
          <h2 className="reveal text-2xl font-bold mb-8" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("valuesTitle")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {values.map((v, i) => (
              <div key={i} className={`reveal reveal-d${(i % 6) + 1} card-dark rounded-2xl p-6`}>
                <div className="w-1 h-8 rounded-full mb-4" style={{ background: "#6C47FF" }} />
                <h3 className="text-base font-semibold mb-2" style={{ color: "var(--fg)" }}>{v.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <StrategySection />

        {/* Expected outcomes */}
        <div className="mb-20">
          <h2 className="reveal text-2xl font-bold mb-8" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("outcomesTitle")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {outcomes.map((o, i) => (
              <div key={i} className={`reveal reveal-d${(i % 6) + 1} card-dark rounded-xl px-5 py-4 flex items-start gap-3`}>
                <span className="w-2 h-2 rounded-full flex-none mt-1.5" style={{ background: "#6C47FF" }} />
                <span className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>{o}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="reveal rounded-2xl p-10 text-center"
          style={{ background: "rgba(108,71,255,0.08)", border: "1px solid rgba(108,71,255,0.18)" }}>
          <h2 className="text-3xl font-extrabold mb-4"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("ctaTitle")}
          </h2>
          <p className="mb-8 max-w-md mx-auto text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
            {t("ctaDesc")}
          </p>
          <Link href={`/${locale}/contact`}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-semibold text-sm text-white"
            style={{ background: "#6C47FF", boxShadow: "0 4px 24px rgba(108,71,255,0.35)" }}>
            {t("ctaBtn")}
          </Link>
        </div>
      </div>
    </div>
  );
}
