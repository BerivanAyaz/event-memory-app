/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    
    "./lib/**/*.{js,ts,jsx,tsx,mdx}", 
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)"],
        playfair: ["var(--font-playfair)"],
        lato: ["var(--font-lato)"],
        cinzel: ["var(--font-cinzel)"],
        montserrat: ["var(--font-montserrat)"],
        orbitron: ["var(--font-orbitron)"],
        exo2: ["var(--font-exo2)"],
        dancing: ["var(--font-dancing)"],
        quicksand: ["var(--font-quicksand)"],
        abhaya: ["var(--font-abhaya)"],
        source: ["var(--font-source)"],
        mono: ["var(--font-fira)"],
      },
    },
  },
  plugins: [],
};