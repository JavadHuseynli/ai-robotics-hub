import HeroSection from "@/components/home/HeroSection";
import StatsBar from "@/components/home/StatsBar";
import WhatWeDo from "@/components/home/WhatWeDo";
import ProcessSection from "@/components/home/ProcessSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <StatsBar />
      <WhatWeDo />
      <ProcessSection />
    </>
  );
}
