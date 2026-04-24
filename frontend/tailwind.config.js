/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        duneDark: "#1c1612",
        terracotta: "#C96A4B",
        sand: "#E6C18A",
        glowBrown: "#5A3A2E",
        techGreen: "#7CFFB2",
      },
      boxShadow: {
        glow: "0 0 40px rgba(201,106,75,0.35)",
        greenGlow: "0 0 40px rgba(124,255,178,0.35)",
      },
      backdropBlur: {
        xl: "20px",
      },
    },
  },
  plugins: [],
};
