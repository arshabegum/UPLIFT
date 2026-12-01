/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        uplift: {
          navy: '#0F1E36',
          'navy-light': '#182F54',
          blue: '#3B82F6',
          'blue-soft': '#EBF3FE',
          teal: '#0D9488',
          'teal-light': '#14B8A6',
          'teal-soft': '#E6F7F5',
          bg: '#F5F7FA',
          card: '#FFFFFF',
          text: '#1E293B',
          muted: '#64748B',
          border: '#E2E8F0',
          cream: '#FAF8F5',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 30, 54, 0.06), 0 1px 2px rgba(15, 30, 54, 0.04)',
        'card-hover': '0 10px 25px -5px rgba(15, 30, 54, 0.08), 0 4px 10px -2px rgba(15, 30, 54, 0.04)',
      },
    },
  },
  plugins: [],
};
