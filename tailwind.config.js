const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

const config = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: token("canvas"),
        surface: {
          DEFAULT: token("surface"),
          2: token("surface-2"),
          light: token("surface-2"),
          card: token("surface"),
        },
        fg: {
          DEFAULT: token("fg"),
          muted: token("fg-muted"),
          subtle: token("fg-subtle"),
          faint: token("fg-faint"),
        },
        ink: {
          brand: token("ink-brand"),
          success: token("ink-success"),
          warning: token("ink-warning"),
          danger: token("ink-danger"),
          info: token("ink-info"),
          violet: token("ink-violet"),
          orange: token("ink-orange"),
        },
        brand: {
          50: "#eef3ff",
          100: "#dde6ff",
          200: "#c2d1ff",
          300: "#9db4ff",
          400: "#6b8cff",
          500: "#3d5cf5",
          600: "#2f47db",
          700: "#2838b0",
          800: "#26328c",
          900: "#232d6c",
          950: "#151a3f",
        },
        accent: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#f97316",
          600: "#ea580c",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        reading: ["var(--font-reading)"],
      },
      boxShadow: {
        card: "var(--shadow-card)",
        lift: "var(--shadow-lift)",
        glow: "0 10px 30px -8px rgb(61 92 245 / 0.55)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      keyframes: {
        pageIn: {
          "0%": { transform: "translateY(6px)" },
          "100%": { transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        scaleIn: {
          "0%": { transform: "scale(0.96)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        slideInRight: {
          "0%": { transform: "translateX(16px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.7" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        blink: {
          "0%, 50%": { opacity: "1" },
          "51%, 100%": { opacity: "0" },
        },
      },
      animation: {
        "page-in": "pageIn 0.3s ease-out",
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-up": "slideUp 0.4s ease-out both",
        "scale-in": "scaleIn 0.18s ease-out",
        "slide-in-right": "slideInRight 0.25s ease-out",
        "pulse-soft": "pulseSoft 2s ease-in-out infinite",
        shimmer: "shimmer 1.6s infinite",
        blink: "blink 1s step-end infinite",
      },
    },
  },
  plugins: [],
};

export default config;
