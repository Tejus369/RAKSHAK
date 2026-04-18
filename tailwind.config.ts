import type { Config } from "tailwindcss";

export default {
  content: ["./client/src/**/*.{ts,tsx}", "./client/index.html"],
  theme: {
    extend: {
      colors: {
        midnight: "#0B0E14",
        "midnight-light": "#111827",
        cyan: "#00E5FF",
        crimson: "#FF003C",
        card: "#111827",
        muted: "#6B7280",
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', "monospace"],
      },
      animation: {
        heartbeat: "heartbeat 1.5s ease-in-out infinite",
        "pulse-fast": "pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "countdown-flash": "countdown-flash 1s ease-in-out infinite",
        glow: "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        heartbeat: {
          "0%, 100%": {
            transform: "scale(1)",
            boxShadow: "0 0 50px rgba(255,0,60,0.4)",
          },
          "14%": { transform: "scale(1.05)" },
          "28%": { transform: "scale(1)" },
          "42%": {
            transform: "scale(1.08)",
            boxShadow: "0 0 80px rgba(255,0,60,0.7)",
          },
          "70%": { transform: "scale(1)" },
        },
        "countdown-flash": {
          "0%, 100%": { opacity: "0.6" },
          "50%": { opacity: "1" },
        },
        glow: {
          "0%": { boxShadow: "0 0 20px rgba(0,229,255,0.3)" },
          "100%": { boxShadow: "0 0 40px rgba(0,229,255,0.6)" },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
