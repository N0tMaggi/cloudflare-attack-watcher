import type { Config } from "tailwindcss";

export default {
  content: ["./src/renderer/**/*.{html,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: {
          900: "#0a0b0e",
          800: "#0f1117",
          700: "#161820",
          600: "#1c1f2a",
          500: "#252836",
        },
        border: {
          DEFAULT: "#1e2130",
          strong: "#2a2f45",
        },
        accent: {
          DEFAULT: "#f97316",
          dim: "#f9731620",
          hover: "#fb923c",
        },
        status: {
          green: "#22c55e",
          amber: "#f59e0b",
          red: "#ef4444",
          blue: "#3b82f6",
        },
        severity: {
          low: "#6b7280",
          medium: "#f59e0b",
          high: "#ef4444",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Cascadia Code", "Consolas", "monospace"],
      },
      animation: {
        "pulse-glow": "pulseGlow 0.8s ease-out",
        "slide-in": "slideIn 0.2s ease-out",
        "fade-in": "fadeIn 0.15s ease-out",
        "count-up": "countUp 0.4s ease-out",
      },
      keyframes: {
        pulseGlow: {
          "0%": { boxShadow: "0 0 0 0 rgba(239, 68, 68, 0.7)" },
          "70%": { boxShadow: "0 0 0 8px rgba(239, 68, 68, 0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(239, 68, 68, 0)" },
        },
        slideIn: {
          "0%": { opacity: "0", transform: "translateY(-8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [],
} satisfies Config;
