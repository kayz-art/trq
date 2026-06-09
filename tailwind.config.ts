import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
      colors: {
        surface: {
          DEFAULT: "#0a0a0c",
          raised: "#12121a",
          border: "#1e1e2a",
        },
        accent: {
          DEFAULT: "#8b9dc3",
          dim: "#5a6a8a",
          glow: "#a8b8d8",
        },
      },
    },
  },
  plugins: [],
};

export default config;
