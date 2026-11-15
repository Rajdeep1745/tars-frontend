import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    fontFamily: {
      sans: ["Times New Roman", "Times", "serif"],
      serif: ["Times New Roman", "Times", "serif"],
    },
    extend: {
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
