/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        primary: {
          50:  '#f0eeff',
          100: '#e0ddff',
          500: '#6c63ff',
          600: '#574fd6',
          700: '#4540b5',
        },
      },
    },
  },
  plugins: [],
};
