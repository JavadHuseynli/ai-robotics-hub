"use client";
import Link from "next/link";
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";

export default function HeroSection() {
  const t = useTranslations("hero");
  const locale = useLocale();

  return (
    <section className="relative min-h-screen flex items-center pt-16 overflow-hidden">
      {/* Background blobs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-[500px] h-[500px] rounded-full opacity-20 blur-[120px]"
          style={{ background: "radial-gradient(circle, #6C47FF 0%, transparent 70%)" }} />
        <div className="absolute bottom-1/4 left-1/3 w-[300px] h-[300px] rounded-full opacity-10 blur-[100px]"
          style={{ background: "radial-gradient(circle, #8B6FFF 0%, transparent 70%)" }} />
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-10 w-full grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center py-20 lg:py-0">
        {/* Left: Text */}
        <div className="relative z-10">
          <div className="section-line mb-8 anim-init anim-label">
            {t("label")}
          </div>

          <h1
            className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[0.92] tracking-tight"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            <span className="block overflow-hidden">
              <span className="block anim-init anim-line-1" style={{ color: "var(--fg)" }}>{t("line1")}</span>
            </span>
            <span className="block overflow-hidden">
              <span className="block anim-init anim-line-2" style={{ color: "var(--fg)" }}>{t("line2")}</span>
            </span>
            <span className="block overflow-hidden">
              <span className="block anim-init anim-line-3" style={{ color: "#6C47FF" }}>{t("line3")}</span>
            </span>
          </h1>

          <p className="mt-7 text-sm lg:text-base leading-relaxed max-w-lg anim-init anim-subtitle"
            style={{ color: "var(--fg-muted)" }}
            dangerouslySetInnerHTML={{ __html: t.raw("description") as string }}
          />

          <div className="flex flex-wrap gap-3 mt-9 anim-init anim-cta">
            <Link href={`/${locale}/contact`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm text-white transition-all hover:-translate-y-0.5"
              style={{ background: "#6C47FF", boxShadow: "0 4px 20px rgba(108,71,255,0.3)" }}>
              {t("joinBtn")}
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
            <Link href={`/${locale}/about`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all"
              style={{ color: "var(--fg-muted)", border: "1px solid var(--card-border)" }}>
              {t("missionBtn")}
            </Link>
            <Link href={`/${locale}/research`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all"
              style={{ color: "var(--fg-muted)", border: "1px solid var(--card-border)" }}>
              {t("researchBtn")}
            </Link>
          </div>
        </div>

        {/* Right: hero visual */}
        <div className="relative flex items-center justify-center h-[400px] lg:h-[540px]">
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}

function HeroVisual() {
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* Purple ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] rounded-full blur-[90px] opacity-35 pointer-events-none"
        style={{ background: "radial-gradient(circle, #6C47FF 0%, transparent 70%)" }} />

      {/* Floating orbs */}
      <div className="absolute w-11 h-11 rounded-full animate-orb-1 pointer-events-none" style={{
        background: "radial-gradient(circle at 35% 35%, #c4b5fd, #6C47FF, #3b1fa0)",
        top: "10%", right: "13%", boxShadow: "0 0 24px rgba(108,71,255,0.6)",
      }} />
      <div className="absolute w-7 h-7 rounded-full animate-orb-2 pointer-events-none" style={{
        background: "radial-gradient(circle at 35% 35%, #e9d5ff, #a855f7, #6C47FF)",
        bottom: "15%", left: "9%", boxShadow: "0 0 16px rgba(168,85,247,0.5)",
      }} />
      <div className="absolute w-5 h-5 rounded-full animate-orb-3 pointer-events-none" style={{
        background: "radial-gradient(circle at 35% 35%, #f5f3ff, #8B6FFF, #4C27EF)",
        top: "30%", left: "7%", boxShadow: "0 0 12px rgba(108,71,255,0.7)",
      }} />
      <div className="absolute w-4 h-4 rounded-full animate-orb-1 pointer-events-none" style={{
        background: "radial-gradient(circle at 35% 35%, #ddd6fe, #7C3AED)",
        bottom: "26%", right: "8%", animationDelay: "3s", boxShadow: "0 0 10px rgba(108,71,255,0.6)",
      }} />

      {/* Image */}
      <div className="relative z-10 animate-float w-[320px] h-[320px] lg:w-[410px] lg:h-[410px]" style={{ animationDuration: "7s" }}>
        <Image src="/hero-light.png" alt="IHRG 3D vizual" fill sizes="(max-width: 1024px) 320px, 410px" className="object-contain" priority />
      </div>

      {/* Orbiting ring */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full animate-spin-slow pointer-events-none"
        style={{ border: "1px dashed rgba(108,71,255,0.3)" }} />

      {/* Dark violet cone glow */}
      <div className="absolute pointer-events-none" style={{ bottom: "9%", left: "50%", transform: "translateX(-50%)", width: "120px", height: "20px", background: "radial-gradient(ellipse at center, rgba(220,200,255,1) 0%, rgba(167,139,250,0.95) 40%, transparent 75%)", filter: "blur(5px)", borderRadius: "50%", animation: "pulseGlow 2.5s ease-in-out infinite" }} />
      <div className="absolute pointer-events-none" style={{ bottom: "7%", left: "50%", transform: "translateX(-50%)", width: "240px", height: "40px", background: "radial-gradient(ellipse at center, rgba(139,92,246,0.95) 0%, rgba(109,40,217,0.7) 45%, transparent 75%)", filter: "blur(10px)", borderRadius: "50%", animation: "pulseGlow 2.5s ease-in-out infinite 0.3s" }} />
      <div className="absolute pointer-events-none" style={{ bottom: "5%", left: "50%", transform: "translateX(-50%)", width: "360px", height: "52px", background: "radial-gradient(ellipse at center, rgba(88,28,135,0.85) 0%, rgba(67,20,110,0.55) 45%, transparent 72%)", filter: "blur(16px)", borderRadius: "50%", animation: "pulseGlow 3s ease-in-out infinite 0.6s" }} />
      <div className="absolute pointer-events-none" style={{ bottom: "2%", left: "50%", transform: "translateX(-50%)", width: "500px", height: "48px", background: "radial-gradient(ellipse at center, rgba(59,7,100,0.65) 0%, rgba(46,16,101,0.3) 50%, transparent 72%)", filter: "blur(22px)", borderRadius: "50%", animation: "pulseGlow 3s ease-in-out infinite 1s" }} />
      <div className="absolute pointer-events-none" style={{ bottom: "-2%", left: "50%", transform: "translateX(-50%)", width: "660px", height: "40px", background: "radial-gradient(ellipse at center, rgba(46,16,101,0.35) 0%, rgba(30,10,70,0.12) 55%, transparent 75%)", filter: "blur(30px)", borderRadius: "50%", animation: "pulseGlow 4s ease-in-out infinite 1.5s" }} />
    </div>
  );
}
