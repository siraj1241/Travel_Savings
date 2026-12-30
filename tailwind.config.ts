import type { Config } from "tailwindcss";

/**
 * Meel design system — reconstructed from the provided reference UI
 * (Genspark "Meel Travel App").
 *
 * Typography: Barlow Semi Condensed (UI + display) / JetBrains Mono (numbers,
 * times, fares, booking refs). Both loaded from Google Fonts in layout.
 *
 * Palette: warm stone paper, cool ink, honey-amber primary (the meel banana
 * mark), violet for the Ask Meel assistant, emerald for success/verified.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: "#f5f3ec", // warm stone page background
          deep: "#edeae0", // recessed panels / section alt
          card: "#fffdf7", // card surface
        },
        ink: {
          DEFAULT: "#22262d", // primary text — cool near-black
          soft: "#4a5160", // secondary text
          mute: "#6b7280", // muted oklch(0.55 0.01 210)-ish
          faint: "#98a0ad", // placeholder / hints oklch(0.76 0.01 210)
        },
        stone: {
          line: "#e3ded2", // warm hairline borders
          chip: "#ece8db", // stone chips / steppers
          dark: "#b7b1a2", // stronger stone detail
        },
        honey: {
          50: "#fdf6e3",
          100: "#fbecc0",
          200: "#f7dc8c",
          300: "#f9d75a",
          400: "#f5c518", // primary brand yellow — reference Search button
          500: "#e39c0c",
          600: "#c77f06",
          700: "#a36509",
          800: "#86500e",
          900: "#714312",
        },
        meel: {
          violet: "#8b5cf6", // Ask Meel assistant
          violetSoft: "#f1ecfd",
          emerald: "#10b981", // success / verified
          emeraldSoft: "#e7f8f1",
          rose: "#e05252",
          roseSoft: "#fdeaea",
          sky: "#3b82f6",
          skySoft: "#e8f1fd",
        },
        // Mode stones — the semicircle hero tabs (reference screenshot)
        mode: {
          bus: "#2f9e50",
          train: "#4a8cf0",
          flight: "#e2604b",
          car: "#f5c518",
        },
      },
      fontFamily: {
        sans: ['"Barlow Semi Condensed"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      fontSize: {
        // Barlow Semi Condensed scale — tight editorial sizes
        h0: ["44px", { lineHeight: "1.04", letterSpacing: "-0.02em", fontWeight: "800" }],
        h1: ["34px", { lineHeight: "1.08", letterSpacing: "-0.015em", fontWeight: "800" }],
        h2: ["26px", { lineHeight: "1.15", letterSpacing: "-0.01em", fontWeight: "700" }],
        h3: ["19px", { lineHeight: "1.25", fontWeight: "700" }],
        h4: ["15px", { lineHeight: "1.35", fontWeight: "600" }],
        body: ["14px", { lineHeight: "1.55" }],
        small: ["12.5px", { lineHeight: "1.5" }],
        tiny: ["11px", { lineHeight: "1.45" }],
      },
      borderRadius: {
        card: "14px",
        field: "10px",
        pill: "999px",
      },
      boxShadow: {
        card: "0 1px 2px rgb(34 38 45 / 0.05)",
        lift: "0 6px 22px -6px rgb(34 38 45 / 0.14)",
        pop: "0 10px 30px -8px rgb(34 38 45 / 0.18)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        "pulse-dot": { "0%, 100%": { opacity: "1" }, "50%": { opacity: "0.35" } },
        typing: {
          "0%, 60%, 100%": { transform: "translateY(0)", opacity: "0.4" },
          "30%": { transform: "translateY(-4px)", opacity: "1" },
        },
        caret: { "0%, 100%": { opacity: "1" }, "50%": { opacity: "0" } },
      },
      animation: {
        "fade-up": "fade-up 0.45s ease-out both",
        "fade-in": "fade-in 0.3s ease-out both",
        "pulse-dot": "pulse-dot 1.2s ease-in-out infinite",
        typing: "typing 1.2s ease-in-out infinite",
        caret: "caret 1.1s step-end infinite",
      },
    },
  },
  plugins: [],
};

export default config;
