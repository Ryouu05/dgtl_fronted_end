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
        amber: {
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
    ],
    darkTheme: "amber",
  },
}
