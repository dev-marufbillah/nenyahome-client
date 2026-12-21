import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#111111",
        mist: "#F3F4F6",
        skyframe: "#A9CBE5",
        wood: "#8A4F24",
        wooddark: "#6E3E1B",
      },
      fontFamily: {
        sans: ["var(--font-inter-tight)", "Inter Tight", "system-ui", "sans-serif"],
        tight: ["var(--font-inter-tight)", "Inter Tight", "system-ui", "sans-serif"],
      },
      borderRadius: {
        canvas: "36px",
        card: "24px",
      },
      boxShadow: {
        soft: "0 12px 40px -12px rgba(17,17,17,0.18)",
        lift: "0 24px 60px -16px rgba(17,17,17,0.28)",
        shelf: "0 14px 18px -8px rgba(17,17,17,0.35)",
      },
      keyframes: {
        "spin-slow": { to: { transform: "rotate(360deg)" } },
        "typing-dot": { "0%,60%,100%": { transform: "translateY(0)" }, "30%": { transform: "translateY(-4px)" } },
      },
      animation: {
        "spin-slow": "spin-slow 14s linear infinite",
        "typing-dot": "typing-dot 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
