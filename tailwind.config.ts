import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#25221f",
        paper: "#f8f5ef",
        accent: "#9f3d2f",
        moss: "#42584a",
      },
      boxShadow: {
        card: "0 12px 35px rgba(55, 43, 34, 0.08)",
      },
    },
  },
  plugins: [],
} satisfies Config;
