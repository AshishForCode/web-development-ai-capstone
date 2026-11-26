import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#191b26",
        violet: "#7458e8",
        mint: "#bdf3d7",
        paper: "#f7f7fb"
      }
    }
  },
  plugins: []
};

export default config;
