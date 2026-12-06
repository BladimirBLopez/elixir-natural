/** @type {import('tailwindcss').Config} */
const c = (n) => "rgb(var(--c-" + n + ") / <alpha-value>)";

module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: c("forest"), dark: c("forest-dark"), light: c("forest-light") },
        beige: { DEFAULT: c("beige"), dark: c("beige-dark") },
        cream: c("cream"),
        coffee: { DEFAULT: c("coffee"), dark: c("coffee-dark") },
        honey: { DEFAULT: c("honey"), dark: c("honey-dark"), light: c("honey-light") },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
