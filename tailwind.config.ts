import type { Config } from "tailwindcss";

/**
 * Design tokens "gajiin" — disalin 1:1 dari konfigurasi Tailwind pada
 * HTML referensi (gajiin.html) dan Figma draft.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#2563EB",
        secondary: "#16A34A",
        background: "#F8FAFC",
        success: "#16A34A",
        warning: "#F59E0B",
        danger: "#DC2626",
        bg: "#F8FAFC",
        surface: "#FFFFFF",
        navy: "#2563EB",
        "navy-dark": "#1D4ED8",
        "navy-light": "#3B82F6",
        blue: "#2563EB",
        teal: "#16A34A",
        "teal-tint": "#DCFCE7",
        "primary-tint": "#BFDBFE",
        "mint-bg": "#DCFCE7",
        "mint-text": "#15803D",
        "warning-bg": "#FEF3C7",
        "warning-text": "#B45309",
        "red-bg": "#FEE2E2",
        "red-text": "#DC2626",
        text: "#0F172A",
        muted: "#64748B",
        track: "#E2E8F0",
        "light-primary": "#2563EB",
        "light-on-primary": "#FFFFFF",
        "light-surface": "#FFFFFF",
        "light-on-surface": "#0F172A",
        "light-surface-variant": "#F8FAFC",
        "light-on-surface-variant": "#475569",
      },
      borderRadius: {
        sm: "8px",
        bar: "10px",
        md: "12px",
        card: "20px",
        full: "9999px",
      },
      spacing: {
        "gutter-xs": "4px",
        "gutter-sm": "8px",
        "gutter-md": "16px",
        "gutter-lg": "24px",
        "gutter-xl": "32px",
        "card-pad": "24px",
      },
      fontFamily: {
        display: ['"Inter"', "sans-serif"],
        headline: ['"Inter"', "sans-serif"],
        title: ['"Inter"', "sans-serif"],
        label: ['"Inter"', "sans-serif"],
        body: ['"Inter"', "sans-serif"],
      },
      fontSize: {
        "display-lg": ["48px", { lineHeight: "54px", letterSpacing: "-0.02em", fontWeight: "600" }],
        "display-lg-mobile": ["32px", { lineHeight: "38px", letterSpacing: "-0.02em", fontWeight: "600" }],
        "display-md": ["40px", { lineHeight: "46px", letterSpacing: "-0.02em", fontWeight: "500" }],
        "display-md-mobile": ["28px", { lineHeight: "34px", letterSpacing: "-0.015em", fontWeight: "500" }],
        "headline-lg": ["36px", { lineHeight: "44px", letterSpacing: "-0.02em", fontWeight: "700" }],
        "headline-lg-mobile": ["26px", { lineHeight: "32px", letterSpacing: "-0.015em", fontWeight: "700" }],
        "headline-md": ["26px", { lineHeight: "32px", letterSpacing: "-0.02em", fontWeight: "700" }],
        "title-lg": ["20px", { lineHeight: "28px", letterSpacing: "-0.01em", fontWeight: "500" }],
        "label-lg": ["14px", { lineHeight: "20px", fontWeight: "500" }],
        "body-md": ["14px", { lineHeight: "20px", fontWeight: "400" }],
        "label-sm": ["12px", { lineHeight: "16px", fontWeight: "500" }],
      },
      transitionDuration: {
        "state-change": "180ms",
        "surface-enter": "300ms",
      },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};

export default config;
