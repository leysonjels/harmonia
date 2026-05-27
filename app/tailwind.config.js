/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dbe6ff',
          200: '#bccfff',
          300: '#8eafff',
          400: '#5d83ff',
          500: '#3a5cff',
          600: '#2740f5',
          700: '#1f2fd9',
          800: '#1f2bb0',
          900: '#1f2a8c',
        },
        accent: {
          400: '#ff7d6b',
          500: '#ff5c46',
          600: '#e34a36',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
