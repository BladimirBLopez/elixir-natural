/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: "#1f3d2b", dark: "#142a1d", light: "#2f5a41" },
        beige: { DEFAULT: "#f3ece0", dark: "#e6dcc9" },
        cream: "#fbf8f2",
        coffee: { DEFAULT: "#5a3e2b", dark: "#3b2819" },
        honey: { DEFAULT: "#d9a441", dark: "#b8862b", light: "#f0d28c" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
