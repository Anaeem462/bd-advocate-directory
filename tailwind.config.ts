import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-noto-bengali)",
          "var(--font-inter)",
          "Noto Sans Bengali",
          "SolaimanLipi",
          "system-ui",
          "sans-serif",
        ],
      },
      colors: {
        civic: {
          50: "#f0f7f4",
          100: "#daece4",
          200: "#b8d9cb",
          300: "#89beaa",
          400: "#589f86",
          500: "#39836b",
          600: "#286854",
          700: "#215344",
          800: "#1d4237",
          900: "#18372e",
          950: "#0d1f1a",
        },
        brass: {
          50: "#fbf8f1",
          100: "#f5eddc",
          500: "#b08943",
          600: "#946f32",
          700: "#785728",
        },
      },
    },
  },
  plugins: [],
};

export default config;
