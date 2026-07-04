/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  theme: {
    extend: {
      colors: {
        blood: {
          50:  '#fff0f0',
          100: '#ffd6d6',
          200: '#ffadad',
          400: '#f05050',
          500: '#e83a56',
          600: '#c0253d',
          700: '#8c1a2a',
          800: '#5e1020',
          900: '#3b0816',
        },
        dark: {
          50:  '#f0ede8',
          100: '#9e9a92',
          200: '#5c5852',
          300: '#3b3b3b',
          400: '#232330',
          500: '#1c1c25',
          600: '#14141a',
          700: '#0d0d0f',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        display: ['Syne', 'sans-serif'],
      },
      animation: {
        pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        fadeIn: 'fadeIn 0.3s ease',
        slideUp: 'slideUp 0.4s ease',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideUp: { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
};
