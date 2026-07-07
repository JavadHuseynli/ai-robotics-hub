"use client";
import { useTranslations } from "next-intl";
import { useState, useEffect } from "react";

interface StatsData {
  researcherCount: number;
  countryCount: number;
  areaCount: number;
}

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (to === 0) return;
    const duration = 1200;
    const steps = 40;
    const step = to / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += step;
      if (current >= to) { setVal(to); clearInterval(timer); }
      else setVal(Math.floor(current));
    }, duration / steps);
    return () => clearInterval(timer);
  }, [to]);

  if (to === 0) return <span>—</span>;
  return <span>{val}{suffix}</span>;
}

export default function StatsBar() {
  const t = useTranslations("stats");
  const [data, setData] = useState<StatsData | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((d: StatsData) => setData(d))
      .catch(() => {});
  }, []);

  const stats = [
    { value: data?.researcherCount ?? 0, suffix: "+", label: t("researchers") },
    { value: data?.countryCount ?? 0, suffix: "+", label: t("countries") },
    { value: data?.areaCount ?? 0, suffix: "+", label: t("fields") },
    { value: data ? Math.max(1, Math.floor((data.researcherCount || 0) / 2)) : 0, suffix: "+", label: t("projects") },
  ];

  return (
    <section className="relative py-6">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div
          className="reveal grid grid-cols-2 lg:grid-cols-4 gap-0 rounded-2xl overflow-hidden"
          style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)", backdropFilter: "blur(16px)" }}
        >
          {stats.map((s, i) => (
            <div key={s.label} className="flex flex-col items-center justify-center py-7 px-6 relative"
              style={i < stats.length - 1 ? { borderRight: "1px solid var(--divider)" } : undefined}>
              <span className="text-3xl lg:text-4xl font-extrabold"
                style={{ fontFamily: "'Space Grotesk', sans-serif", color: "#6C47FF" }}>
                {data ? <CountUp to={s.value} suffix={s.suffix} /> : "—"}
              </span>
              <span className="text-xs font-medium mt-1.5 text-center" style={{ color: "var(--fg-muted)" }}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
