/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0F9FF',
          500: '#06B6D4',
          600: '#0891B2',
          700: '#0E7490',
        }
      }
    },
  },
  plugins: [],
}
