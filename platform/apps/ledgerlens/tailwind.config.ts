import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: '#18211d',
        canvas: '#f5f6f2',
        brand: { 400: '#8ee35d', 500: '#6dcc3e', 600: '#53aa2c' },
      },
      boxShadow: { soft: '0 18px 50px rgba(26, 39, 31, .08)' },
    },
  },
  plugins: [],
} satisfies Config;
