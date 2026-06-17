import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 18px 60px rgba(31, 41, 55, 0.12)',
        inset3d: 'inset 0 1px 0 rgba(255,255,255,.6), 0 10px 30px rgba(31,41,55,.12)',
      },
      borderRadius: {
        bubble: '1.35rem',
      },
      animation: {
        floaty: 'floaty 5s ease-in-out infinite',
      },
      keyframes: {
        floaty: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
