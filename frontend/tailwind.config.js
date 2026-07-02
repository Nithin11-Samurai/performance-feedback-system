/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Deep teal primary — growth & stability, distinct from generic SaaS blue.
        primary: {
          50: '#eefaf7',
          100: '#d3f0e8',
          200: '#a7e1d1',
          300: '#72c9b5',
          400: '#42aa97',
          500: '#228a7a',
          600: '#166f63',
          700: '#145c54', // base
          800: '#0f4a44',
          900: '#0b3b36',
          950: '#062521',
        },
        // Warm amber — achievement / certification gold.
        accent: {
          50: '#fdf6e8',
          100: '#faeac2',
          200: '#f4d488',
          300: '#edba4d',
          400: '#e3a008',
          500: '#d98e04',
          600: '#b57303',
          700: '#8f5a03',
          800: '#6b4302',
          900: '#4a2e02',
        },
        paper: {
          light: '#f8f6f2',
          dark: '#0b1614',
        },
        surface: {
          light: '#ffffff',
          dark: '#12211f',
        },
        ink: {
          light: '#16231f',
          dark: '#e7ede9',
        },
        success: '#2f855a',
        warning: '#c9820a',
        danger: '#c1443b',
      },
      fontFamily: {
        display: ['"Fraunces"', 'ui-serif', 'Georgia', 'serif'],
        body: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        card: '10px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(11, 59, 54, 0.06), 0 4px 12px rgba(11, 59, 54, 0.05)',
      },
    },
  },
  plugins: [],
};
