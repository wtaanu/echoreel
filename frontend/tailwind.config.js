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
        // Light surface palette (replaces dark surface-*)
        surface: {
          900: '#ffffff',
          800: '#f8f9fc',
          700: '#f1f3f9',
          600: '#e8eaf2',
          500: '#d8daea',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow':  'glow 2s ease-in-out infinite alternate',
        'wave':  'wave 1.5s ease-in-out infinite',
      },
      keyframes: {
        glow: {
          'from': { boxShadow: '0 0 10px #4c78ff44, 0 0 20px #4c78ff22' },
          'to':   { boxShadow: '0 0 20px #8b5cf644, 0 0 40px #8b5cf622' },
        },
        wave: {
          '0%, 100%': { transform: 'scaleY(1)' },
          '50%':      { transform: 'scaleY(2)' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-gradient':   'linear-gradient(135deg, #f8f9fc 0%, #f0f4ff 50%, #f5f0ff 100%)',
      },
      boxShadow: {
        'card':    '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(76,120,255,0.06)',
        'card-lg': '0 4px 24px rgba(0,0,0,0.08), 0 8px 32px rgba(76,120,255,0.08)',
      },
    },
  },
  plugins: [],
}
