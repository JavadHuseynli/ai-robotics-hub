"use client";
import { useTranslations, useLocale } from "next-intl";

export default function ProcessSection() {
  const t = useTranslations("process");
  const locale = useLocale();
  const steps = t.raw("steps") as { title: string; desc: string }[];

  return (
    <section className="py-24 relative">
      <div className="absolute top-0 left-0 right-0 h-px"
        style={{ background: "linear-gradient(90deg, transparent, var(--divider), transparent)" }} />

      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Header */}
        <div className="reveal text-center mb-16">
          <div className="section-line justify-center mb-6">{t("label")}</div>
          <h2 className="text-4xl lg:text-5xl font-extrabold"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
            {t("title")} <span style={{ color: "#6C47FF" }}>{t("titleHighlight")}</span> {t("titleEnd")}
          </h2>
          <p className="mt-4 text-base max-w-xl mx-auto leading-relaxed" style={{ color: "var(--fg-muted)" }}>
            {t("subtitle")}
          </p>
        </div>

        {/* Desktop: horizontal */}
        <div className="reveal hidden lg:flex items-start gap-0 relative">
          {steps.map((step, i) => (
            <div key={i} className="flex-1 flex flex-col items-center relative">
              {i < steps.length - 1 && (
                <div className="absolute top-7 left-1/2 w-full h-px" style={{
                  background: "linear-gradient(90deg, rgba(108,71,255,0.5) 0%, rgba(108,71,255,0.12) 100%)", zIndex: 0,
                }} />
              )}
              <div className="relative z-10 w-14 h-14 rounded-full flex items-center justify-center mb-5 text-base font-extrabold"
                style={{ background: "var(--icon-box-bg)", border: "1.5px solid rgba(108,71,255,0.5)", color: "#8B6FFF", fontFamily: "'Space Grotesk', sans-serif" }}>
                0{i + 1}
              </div>
              <div className="text-center px-4">
                <h3 className="text-base font-bold mb-2" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {step.title}
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile: vertical */}
        <div className="reveal lg:hidden flex flex-col gap-0 relative">
          <div className="absolute left-6 top-7 bottom-7 w-px"
            style={{ background: "linear-gradient(180deg, rgba(108,71,255,0.5), rgba(108,71,255,0.1))" }} />
          {steps.map((step, i) => (
            <div key={i} className="flex gap-5 pb-10">
              <div className="relative z-10 flex-none w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-sm"
                style={{ background: "var(--bg)", border: "1.5px solid rgba(108,71,255,0.5)", color: "#8B6FFF", fontFamily: "'Space Grotesk', sans-serif" }}>
                0{i + 1}
              </div>
              <div className="pt-3">
                <h3 className="text-base font-bold mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}>
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-16 text-center">
          <a href={`/${locale}/contact`}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-semibold text-sm text-white transition-all hover:-translate-y-0.5"
            style={{ background: "linear-gradient(135deg, #7c55ff 0%, #6C47FF 50%, #4C27EF 100%)", boxShadow: "0 4px 24px rgba(108,71,255,0.3)" }}>
            {t("joinBtn")}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
