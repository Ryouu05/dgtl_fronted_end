import daisyui from "daisyui";

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        dark: {
          "primary": "#605DFF",
          "secondary": "#4a47cc",
          "accent": "#07C160",
          "neutral": "#1C2739",
          "base-100": "#15202e",
          "base-200": "#1C2739",
          "base-300": "#253146",
          "info": "#3ABFF8",
          "success": "#07C160",
          "warning": "#FACC15",
          "error": "#F87272",
        },
      },
      {
        light: {
          "primary": "#605DFF",
          "secondary": "#4a47cc",
          "accent": "#07C160",
          "neutral": "#2C3E50",
          "base-100": "#ffffff",
          "base-200": "#f5f5f5",
          "base-300": "#e5e5e5",
          "info": "#3ABFF8",
          "success": "#07C160",
          "warning": "#FACC15",
          "error": "#F87272",
        },
      },
    ],
    darkTheme: "dark",
  },
}
