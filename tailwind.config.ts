import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    fontFamily: {
      sans: ["Times New Roman", "Times", "serif"],
      serif: ["Times New Roman", "Times", "serif"],
    },
    extend: {
      keyframes: {
        "alert-in": {
          from: { opacity: "0", transform: "translateX(calc(100% + 2rem))" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "alert-out": {
          from: { opacity: "1", transform: "translateX(0)" },
          to: { opacity: "0", transform: "translateX(calc(100% + 2rem))" },
        },
      },
      animation: {
        "alert-in": "alert-in 300ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        "alert-out": "alert-out 300ms ease-in both",
      },
      colors: {
        ink: "#0f172a",
        slate: "#334155",
        brand: "#4f46e5",
      },
    },
  },
  plugins: [],
};

export default config;
