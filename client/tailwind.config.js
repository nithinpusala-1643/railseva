/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // RailSeva palette: deep railway blue, white, subtle saffron orange
        navy: {
          50: '#eef3fb', 100: '#d8e3f5', 200: '#b3c7ea', 300: '#819fda',
          400: '#4f74c4', 500: '#2f52a6', 600: '#1f3d85', 700: '#16306b',
          800: '#102451', 900: '#0b1b3d', 950: '#07122a',
        },
        saffron: {
          50: '#fff6ed', 100: '#ffe9d5', 200: '#ffcfa9', 300: '#ffad72',
          400: '#ff8038', 500: '#fb6112', 600: '#ec4608', 700: '#c33409',
          800: '#9b2b10', 900: '#7d2610',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11,27,61,.06), 0 8px 24px -12px rgba(11,27,61,.18)',
        lift: '0 2px 4px rgba(11,27,61,.06), 0 18px 40px -18px rgba(11,27,61,.28)',
      },
      borderRadius: { xl2: '1.125rem' },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: { shimmer: 'shimmer 1.6s infinite' },
    },
  },
  plugins: [],
};
