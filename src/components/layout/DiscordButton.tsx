"use client";
import { useState } from "react";

const DISCORD_URL = process.env.NEXT_PUBLIC_DISCORD_URL;

export default function DiscordButton() {
  const [hovered, setHovered] = useState(false);

  if (!DISCORD_URL) return null;

  return (
    <a
      href={DISCORD_URL}
      target="_blank"
      rel="noopener noreferrer"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="Discord serverinə qoşul"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl transition-all duration-300 shadow-lg cursor-pointer"
      style={{
        background: hovered ? "#4752C4" : "#5865F2",
        boxShadow: hovered
          ? "0 8px 32px rgba(88,101,242,0.55)"
          : "0 4px 16px rgba(88,101,242,0.35)",
        transform: hovered ? "translateY(-2px)" : "translateY(0)",
        padding: hovered ? "10px 18px 10px 14px" : "12px",
      }}
    >
      <DiscordIcon />
      <span
        className="text-sm font-semibold text-white whitespace-nowrap overflow-hidden transition-all duration-300"
        style={{ maxWidth: hovered ? "160px" : "0", opacity: hovered ? 1 : 0 }}
      >
        Discord-a Qoşul
      </span>
    </a>
  );
}

function DiscordIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
    </svg>
  );
}
