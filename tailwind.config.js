/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        lab: {
          bg: '#0B1018',
          panel: '#131B28',
          panelLight: '#182233',
          border: '#243247',
          cyan: '#22D3EE',
          emerald: '#10B981',
          amber: '#F59E0B',
          coral: '#F43F5E',
        },
      },
    },
  },
  plugins: [],
};
