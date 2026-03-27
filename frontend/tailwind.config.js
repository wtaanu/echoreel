/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f4ff',
          100: '#dce8ff',
          200: '#b4caff',
          300: '#7da4ff',
          400: '#4c78ff',
          500: '#2952ff',
          600: '#1434f5',
          700: '#0f25e1',
          800: '#131fb6',
          900: '#151e8f',
          950: '#0d1159',
        },
        accent: {
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
        },
        surface: {
          900: '#0a0b14',
          800: '#111224',
          700: '#1a1b2e',
          600: '#242540',
          500: '#2f3058',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'wave': 'wave 1.5s ease-in-out infinite',
      },
      keyframes: {
        glow: {
          'from': { boxShadow: '0 0 10px #4c78ff, 0 0 20px #4c78ff' },
          'to': { boxShadow: '0 0 20px #8b5cf6, 0 0 40px #8b5cf6' },
        },
        wave: {
          '0%, 100%': { transform: 'scaleY(1)' },
          '50%': { transform: 'scaleY(2)' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-gradient': 'linear-gradient(135deg, #0a0b14 0%, #111224 50%, #1a0a2e 100%)',
      },
    },
  },
  plugins: [],
}
