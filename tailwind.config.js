/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // 'media' (the default) makes NativeWind throw "Cannot manually set color scheme" on web.
  // The app has no dark: styles, so class mode changes nothing visually.
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2563eb',
          soft: '#dbeafe',
          dark: '#1d4ed8',
        },
        background: '#f8fafc',
        surface: '#ffffff',
        border: '#e2e8f0',
        ink: {
          primary: '#0f172a',
          secondary: '#475569',
          muted: '#94a3b8',
        },
        success: {
          DEFAULT: '#15803d',
          soft: '#dcfce7',
        },
        warning: {
          DEFAULT: '#a45309',
          soft: '#fef3c7',
        },
        danger: {
          DEFAULT: '#b91c1c',
          soft: '#fee2e2',
        },
        toast: {
          bg: '#171c29',
          success: '#59d98c',
          warning: '#fbbf24',
          error: '#f87171',
        },
      },
      borderRadius: {
        control: '12px',
        card: '16px',
        sheet: '20px',
      },
      fontFamily: {
        sans: ['Inter_400Regular'],
        medium: ['Inter_500Medium'],
        semibold: ['Inter_600SemiBold'],
        bold: ['Inter_700Bold'],
      },
    },
  },
  plugins: [],
};
