import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#132b27", mint: "#d9f5e9", paper: "#f7f8f4" } } },
  plugins: [],
};
export default config;