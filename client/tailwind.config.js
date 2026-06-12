/** @type {import('tailwindcss').Config} */
export default {
  // `class` strategy lets us toggle dark mode by adding/removing a class
  // on <html>, driven by our ThemeContext.
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Red accent — the brand colour. Used for primary actions/highlights.
        brand: {
          DEFAULT: '#e11d2a',
          50: '#fef2f2',
          100: '#fde3e4',
          200: '#fbccce',
          300: '#f7a3a7',
          400: '#f06b72',
          500: '#e11d2a',
          600: '#c4151f',
          700: '#a3121a',
          800: '#86131a',
          900: '#70151b',
        },
        // Theme-aware tokens backed by CSS variables (see index.css).
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'surface-alt': 'rgb(var(--surface-alt) / <alpha-value>)',
        content: 'rgb(var(--content) / <alpha-value>)',
        'content-muted': 'rgb(var(--content-muted) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
