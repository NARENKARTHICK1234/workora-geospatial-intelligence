/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#040914',
          900: '#071022',
          800: '#0b1936',
          700: '#13284f',
        },
        cyanGlow: '#22d3ee',
        violetGlow: '#a78bfa',
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(2, 8, 23, 0.55), inset 0 1px 0 rgba(255,255,255,0.08)',
        cyanGlow: '0 0 24px rgba(34, 211, 238, 0.25)',
        violetGlow: '0 0 24px rgba(139, 92, 246, 0.28)',
      },
    },
  },
  plugins: [],
};
