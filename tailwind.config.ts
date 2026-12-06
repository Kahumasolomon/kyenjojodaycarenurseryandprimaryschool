import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#1E40AF", // Deep Professional Blue
          dark: "#1E3A8A",    // Darker Blue
          light: "#3B82F6",   // Lighter Blue
        },
        accent: {
          DEFAULT: "#D946EF", // Vibrant Magenta
          light: "#F0ABFC",   // Soft Magenta
          dark: "#A21CAF",    // Deep Magenta
        },
        background: "#F8FAFC",  // Off-White/Cream
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
      },
      keyframes: {
        scroll: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "scroll-slow": "scroll 40s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;