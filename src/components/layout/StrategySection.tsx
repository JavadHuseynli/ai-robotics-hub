"use client";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";

interface Phase {
  num: string;
  tag: string;
  title: string;
  desc: string;
  items: string[];
}

const phaseColors = ["#6C47FF", "#4F7FFF", "#22c55e"];

export default function StrategySection() {
  const t = useTranslations("strategy");
  const locale = useLocale();

  const phases = t.raw("phases") as Phase[];

  return (
    <div className="mb-20">
      {/* Header */}
      <div className="reveal mb-12">
        <div className="section-line mb-6">{t("label")}</div>
        <h2
          className="text-4xl lg:text-5xl font-extrabold"
          style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}
        >
          {t("title")} <span style={{ color: "#6C47FF" }}>{t("titleHighlight")}</span>
        </h2>
        <p className="mt-4 text-base max-w-2xl leading-relaxed" style={{ color: "var(--fg-muted)" }}>
          {t("subtitle")}
        </p>
      </div>

      {/* Phases */}
      <div className="flex flex-col gap-4">
        {phases.map((phase, i) => {
          const color = phaseColors[i] ?? "#6C47FF";
          return (
            <div
              key={phase.num}
              className={`reveal reveal-d${i + 1} card-dark rounded-2xl overflow-hidden`}
            >
              <div className="flex flex-col lg:flex-row">
                {/* Left accent */}
                <div
                  className="flex-none flex flex-row lg:flex-col items-center lg:items-start gap-4 lg:gap-0 px-6 py-5 lg:py-8 lg:px-8 lg:w-56"
                  style={{ borderBottom: "1px solid var(--divider)" }}
                >
                  {/* on desktop: stack vertically; on mobile: row */}
                  <div
                    className="text-4xl font-extrabold"
                    style={{ fontFamily: "'Space Grotesk', sans-serif", color }}
                  >
                    {phase.num}
                  </div>
                  <div className="lg:mt-3">
                    <span
                      className="text-xs font-semibold px-2.5 py-1 rounded-full"
                      style={{ background: `${color}18`, color }}
                    >
                      {phase.tag}
                    </span>
                  </div>
                </div>

                {/* Main content */}
                <div
                  className="flex-1 px-6 py-5 lg:py-8 lg:px-8 flex flex-col lg:flex-row gap-6"
                  style={{ borderLeft: `1px solid var(--divider)` }}
                >
                  <div className="flex-1">
                    <h3
                      className="text-lg font-bold mb-2"
                      style={{ fontFamily: "'Space Grotesk', sans-serif", color: "var(--fg)" }}
                    >
                      {phase.title}
                    </h3>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                      {phase.desc}
                    </p>
                  </div>

                  {/* Items grid */}
                  <div className="grid grid-cols-2 gap-2 lg:w-64 flex-none">
                    {phase.items.map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2 rounded-xl px-3 py-2"
                        style={{ background: "var(--bg)", border: "1px solid var(--divider)" }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full flex-none"
                          style={{ background: color }}
                        />
                        <span className="text-xs leading-snug" style={{ color: "var(--fg-muted)" }}>
                          {item}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* CTA */}
      <div className="reveal mt-10 flex flex-col sm:flex-row items-center gap-4 justify-between rounded-2xl px-8 py-6"
        style={{ background: "rgba(108,71,255,0.07)", border: "1px solid rgba(108,71,255,0.2)" }}>
        <p className="text-sm font-medium" style={{ color: "var(--fg-muted)" }}>
          {t("ctaText")}
        </p>
        <Link
          href={`/${locale}/contact`}
          className="flex-none inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white whitespace-nowrap transition-all hover:-translate-y-0.5"
          style={{ background: "#6C47FF", boxShadow: "0 4px 20px rgba(108,71,255,0.3)" }}
        >
          {t("ctaBtn")}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </Link>
      </div>
    </div>
  );
}
