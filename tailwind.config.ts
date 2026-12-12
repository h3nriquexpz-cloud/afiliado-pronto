import type { Config } from "tailwindcss";

// Design system do protótipo (Item 4)
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primaria: { DEFAULT: "#0F766E", escura: "#115E59", clara: "#CCFBF1", suave: "#F0FDFA" },
        fundo: "#F8FAFC",
        superficie: "#FFFFFF",
        borda: "#E2E8F0",
        texto: { DEFAULT: "#0F172A", sec: "#64748B" },
        acao: { DEFAULT: "#F97316", escura: "#EA580C", suave: "#FFF7ED" },
        alerta: { DEFAULT: "#F59E0B", suave: "#FFFBEB" },
        erro: { DEFAULT: "#DC2626", suave: "#FEF2F2" },
        sucesso: { DEFAULT: "#16A34A", suave: "#F0FDF4" },
      },
      fontFamily: { sans: ["var(--font-inter)", "system-ui", "sans-serif"] },
      fontSize: {
        h1: ["28px", { lineHeight: "34px", fontWeight: "700" }],
        h2: ["20px", { lineHeight: "28px", fontWeight: "600" }],
        corpo: ["16px", { lineHeight: "24px", fontWeight: "400" }],
        label: ["13px", { lineHeight: "18px", fontWeight: "500" }],
      },
      borderRadius: { card: "16px" },
      boxShadow: {
        suave: "0 1px 2px rgba(15,23,42,.04), 0 4px 12px rgba(15,23,42,.05)",
        flutuante: "0 8px 24px rgba(15,23,42,.14)",
      },
    },
  },
  plugins: [],
};
export default config;
