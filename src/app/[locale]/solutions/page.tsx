import { getTranslations } from "next-intl/server";
import Link from "next/link";

export default async function SolutionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "solutions" });
  const steps = t.raw("steps") as { num: string; title: string; desc: string; features: string[] }[];
  const benefits = t.raw("benefits") as { title: string; desc: string }[];

  return (
    <div className="min-h-screen pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">

        {/* Header */}
        <div className="reveal max-w-3xl mb-20">
          <div className="section-line mb-6">{t("label")}</div>
          <h1 className="text-5xl lg:text-6xl font-extrabold leading-tight"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("title")} <span style={{ color: "#6C47FF" }}>{t("titleHighlight")}</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed" style={{ color: "var(--fg-muted)" }}>{t("subtitle")}</p>
        </div>

        {/* Steps */}
        <div className="flex flex-col gap-6 mb-20">
          {steps.map((step, i) => (
            <div key={i} className={`reveal reveal-d${(i % 6) + 1} card-dark rounded-2xl p-8`}>
              <div className="flex items-start gap-6">
                <div className="flex-none w-14 h-14 rounded-2xl flex items-center justify-center font-extrabold text-lg"
                  style={{ background: "rgba(108,71,255,0.12)", color: "#8B6FFF", fontFamily: "'Space Grotesk', sans-serif", border: "1px solid rgba(108,71,255,0.2)" }}>
                  {step.num}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold mb-2"
                    style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                    {step.title}
                  </h2>
                  <p className="text-sm leading-relaxed mb-4" style={{ color: "var(--fg-muted)" }}>{step.desc}</p>
                  <div className="flex flex-wrap gap-2">
                    {step.features.map((f, fi) => (
                      <span key={fi} className="text-xs px-3 py-1 rounded-full"
                        style={{ background: "rgba(108,71,255,0.1)", color: "#8B6FFF", border: "1px solid rgba(108,71,255,0.2)" }}>
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Benefits */}
        <div className="mb-20">
          <h2 className="reveal text-2xl font-bold mb-8" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("benefitsTitle")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {benefits.map((b, i) => (
              <div key={i} className={`reveal reveal-d${(i % 6) + 1} card-dark rounded-2xl p-6`}>
                <div className="w-8 h-8 rounded-xl mb-4 flex items-center justify-center"
                  style={{ background: "rgba(108,71,255,0.12)", border: "1px solid rgba(108,71,255,0.2)" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8B6FFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5"/>
                  </svg>
                </div>
                <h3 className="text-base font-semibold mb-2" style={{ color: "var(--fg)" }}>{b.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>{b.desc}</p>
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
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}
