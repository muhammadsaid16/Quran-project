import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        mushaf: {
          parchment: '#F6F2E9',
          surface: '#FFFCF6',
          border: '#DFD8C9',
          'border-ornate': '#C9A45C',
          gold: '#B88936',
          'gold-light': '#F5E7C1',
          emerald: '#195C4A',
          'emerald-light': '#E7F1EC',
          ink: '#18241F',
          'ink-muted': '#66736D',
          ruby: '#A34B3C',
        },
        darkMushaf: {
          bg: '#111916',
          surface: '#18221F',
          card: '#202B27',
          border: '#33423C',
          gold: '#E5B95D',
          emerald: '#69B89B',
          ink: '#F2F5F0',
          'ink-muted': '#AABAB2',
        },
        recall: {
          mastered: '#10B981',
          warning: '#F59E0B',
          danger: '#EF4444',
          neutral: '#64748B',
        },
      },
      fontFamily: {
        uthmani: [
          'Amiri Quran',
          'UthmanicHafs',
          'KFGQPC Uthman Taha Naskh',
          'KFGQPC Uthmanic Script HAFS',
          'Scheherazade New',
          'Traditional Arabic',
          'serif',
        ],
        arabic: ['IBM Plex Sans Arabic', 'Readex Pro', 'Cairo', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        page: '0 12px 30px -18px rgba(24, 36, 31, 0.32), 0 2px 8px rgba(24, 36, 31, 0.06)',
        mushaf: '0 18px 42px -22px rgba(25, 92, 74, 0.45), 0 4px 12px rgba(24, 36, 31, 0.08)',
        hud: '0 24px 50px -22px rgba(24, 36, 31, 0.42)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'wave-bar': 'wave 1.2s ease-in-out infinite',
      },
      keyframes: {
        wave: {
          '0%, 100%': { height: '20%' },
          '50%': { height: '100%' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
