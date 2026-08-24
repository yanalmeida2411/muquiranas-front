import type { Config } from "tailwindcss";

/**
 * Cor lida do token CSS, com suporte a modificador de opacidade.
 *
 * `rgb(var(--x) / <alpha-value>)` e o que faz `bg-danger/10` e `ring-accent/60`
 * continuarem funcionando depois que a paleta virou variavel: o Tailwind troca
 * `<alpha-value>` pelo numero do modificador (ou por 1, quando nao ha). Guardar
 * hexadecimal na variavel quebraria exatamente esses utilitarios — e o sistema
 * usa uns 120 deles.
 */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        /*
         * Espelho de src/app/globals.css. Os dois arquivos precisam concordar:
         * o CSS e a fonte dos VALORES (e de qual tema esta ativo), o Tailwind
         * gera as CLASSES. Token novo aqui sem token novo la vira `rgb()` vazio.
         */
        background: token("background"),
        surface: {
          DEFAULT: token("surface"),
          hover: token("surface-hover"),
        },
        border: {
          DEFAULT: token("border"),
          /* Borda de controle — 3:1, o minimo da WCAG 1.4.11. Ver globals.css. */
          strong: token("border-strong"),
        },
        text: {
          primary: token("text-primary"),
          secondary: token("text-secondary"),
          muted: token("text-muted"),
        },
        accent: {
          DEFAULT: token("accent"),
          hover: token("accent-hover"),
          subtle: token("accent-subtle"),
          /* Tinta por cima do accent preenchido: branca no claro, escura no escuro. */
          fg: token("accent-fg"),
        },
        /* Os 30% da regra: apoio visual, nunca acao. */
        secondary: {
          DEFAULT: token("secondary"),
          strong: token("secondary-strong"),
          subtle: token("secondary-subtle"),
        },
        success: {
          DEFAULT: token("success"),
          subtle: token("success-subtle"),
          fg: token("success-fg"),
        },
        warning: {
          DEFAULT: token("warning"),
          subtle: token("warning-subtle"),
        },
        danger: {
          DEFAULT: token("danger"),
          subtle: token("danger-subtle"),
        },
        info: {
          DEFAULT: token("info"),
          subtle: token("info-subtle"),
        },
        pdv: {
          bg: token("pdv-bg"),
          item: token("pdv-item"),
          "item-hover": token("pdv-item-hover"),
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
      fontSize: {
        xs: ["0.6875rem", { lineHeight: "1rem" }], // 11px
        sm: ["0.8125rem", { lineHeight: "1.25rem" }], // 13px
        base: ["0.9375rem", { lineHeight: "1.5rem" }], // 15px
        lg: ["1.125rem", { lineHeight: "1.75rem" }], // 18px
        xl: ["1.25rem", { lineHeight: "1.75rem" }], // 20px
        "2xl": ["1.5rem", { lineHeight: "2rem" }], // 24px
        "3xl": ["1.75rem", { lineHeight: "2.25rem" }], // 28px
        "4xl": ["2.25rem", { lineHeight: "2.5rem" }], // 36px
        "5xl": ["3rem", { lineHeight: "1" }], // 48px
      },
      borderRadius: {
        DEFAULT: "0.375rem", // 6px — botões
        md: "0.375rem",
        lg: "0.5rem", // 8px — cards
        xl: "0.75rem",
      },
      maxWidth: {
        container: "1440px",
      },
      spacing: {
        sidebar: "240px",
        "sidebar-collapsed": "64px",
        // 52px, nao 56: sem o nome do bar o header nao carrega mais texto
        // proprio, so controles de 36px. Os 4px que sobravam viraram area de
        // conteudo em todas as telas do sistema.
        header: "52px",
      },
      keyframes: {
        "slide-in-right": {
          from: { opacity: "0", transform: "translateX(12px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "fade-in-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "zoom-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "flash-success": {
          "0%": { backgroundColor: "rgba(102,187,106,0.32)" },
          "100%": { backgroundColor: "transparent" },
        },
      },
      animation: {
        "slide-in-right": "slide-in-right 180ms cubic-bezier(0.16,1,0.3,1)",
        "fade-in": "fade-in 150ms ease-out",
        "fade-in-up": "fade-in-up 180ms cubic-bezier(0.16,1,0.3,1)",
        "zoom-in": "zoom-in 140ms cubic-bezier(0.16,1,0.3,1)",
        shimmer: "shimmer 1.6s infinite",
        "flash-success": "flash-success 700ms ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
