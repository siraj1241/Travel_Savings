import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef6ff",
          100: "#d9ebff",
          200: "#bcdaff",
          300: "#8ec2ff",
          400: "#59a0ff",
          500: "#3380fb",
          600: "#1d63f1",
          700: "#1550dc",
          800: "#1843b2",
          900: "#1a3c8d",
          950: "#152554",
        },
        accent: {
          50: "#fff9eb",
          100: "#fff1c6",
          200: "#ffe588",
          300: "#ffd34d",
          400: "#ffbc1f",
          500: "#ff9f0a",
          600: "#f97c07",
          700: "#db5805",
          800: "#b74109",
          900: "#94360d",
          950: "#5a1a06",
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(16 24 40 / 0.04), 0 1px 3px 0 rgb(16 24 40 / 0.06)",
        lifted: "0 8px 24px -6px rgb(16 24 40 / 0.12), 0 2px 6px -2px rgb(16 24 40 / 0.06)",
        pop: "0 12px 32px -8px rgb(21 80 220 / 0.28)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
        typing: {
          "0%, 60%, 100%": { transform: "translateY(0)", opacity: "0.4" },
          "30%": { transform: "translateY(-4px)", opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.45s ease-out both",
        "fade-in": "fade-in 0.3s ease-out both",
        "pulse-dot": "pulse-dot 1.2s ease-in-out infinite",
        typing: "typing 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
