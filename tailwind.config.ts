import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg:      "#0c0c12",
        "bg-2":  "#12121a",
        "bg-3":  "#18182200",
        purple:  "#6C47FF",
        "purple-2": "#8B6FFF",
        "purple-dim": "rgba(108,71,255,0.15)",
      },
      fontFamily: {
        sans:    ["'Inter'", "system-ui", "sans-serif"],
        display: ["'Space Grotesk'", "system-ui", "sans-serif"],
      },
      animation: {
        float:        "float 6s ease-in-out infinite",
        "float-2":    "float 8s ease-in-out infinite 1.5s",
        "float-3":    "float 10s ease-in-out infinite 3s",
        "spin-slow":  "spin 25s linear infinite",
        "pulse-glow": "pulseGlow 3s ease-in-out infinite",
        "orb-1":      "orb1 12s linear infinite",
        "orb-2":      "orb2 18s linear infinite",
        "orb-3":      "orb3 22s linear infinite",
      },
      keyframes: {
        float: {
          "0%,100%": { transform: "translateY(0px)" },
          "50%":     { transform: "translateY(-16px)" },
        },
        pulseGlow: {
          "0%,100%": { opacity: "0.5" },
          "50%":     { opacity: "1" },
        },
        orb1: {
          "0%":   { transform: "translate(0px, 0px)" },
          "25%":  { transform: "translate(40px, -30px)" },
          "50%":  { transform: "translate(20px, -60px)" },
          "75%":  { transform: "translate(-20px, -30px)" },
          "100%": { transform: "translate(0px, 0px)" },
        },
        orb2: {
          "0%":   { transform: "translate(0px, 0px) scale(1)" },
          "33%":  { transform: "translate(-50px, 30px) scale(1.1)" },
          "66%":  { transform: "translate(30px, 50px) scale(0.9)" },
          "100%": { transform: "translate(0px, 0px) scale(1)" },
        },
        orb3: {
          "0%":   { transform: "translate(0,0)" },
          "50%":  { transform: "translate(60px, -40px)" },
          "100%": { transform: "translate(0,0)" },
        },
      },
      boxShadow: {
        "glow-purple":    "0 0 40px rgba(108,71,255,0.6), 0 0 100px rgba(108,71,255,0.2)",
        "glow-purple-sm": "0 0 16px rgba(108,71,255,0.7)",
        "card":           "0 2px 24px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
