/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Single neutral-anchored palette. Navy is the primary brand colour;
        // gold is reserved for premium accents (badges, hover states only —
        // never primary surfaces or buttons).
        primary: {
          50:  '#f4f7fb',
          100: '#e4ecf5',
          200: '#c5d4e6',
          300: '#94b1d0',
          400: '#5f86b3',
          500: '#3d6494',
          600: '#264c78',
          700: '#1f3e62',
          800: '#1a3a5c',  // ← brand navy
          900: '#152d49',
          950: '#0c1c30',
        },
        accent: {
          DEFAULT: '#a88532',
          light:   '#c9a84c',
          dark:    '#7a601f',
        },
        // Backwards-compat aliases — used widely in the existing codebase.
        airport: {
          navy:      '#1a3a5c',
          navyLight: '#1f4775',
          gold:      '#a88532',
          goldLight: '#c9a84c',
        },
      },
      fontFamily: {
        sans:   ['Inter', 'system-ui', 'sans-serif'],
        arabic: ['"Noto Sans Arabic"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Tighter scale, more enterprise.
        'display': ['2.5rem', { lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: '600' }],
        'h1':      ['1.875rem', { lineHeight: '1.2',  letterSpacing: '-0.01em', fontWeight: '600' }],
        'h2':      ['1.5rem',   { lineHeight: '1.25', letterSpacing: '-0.005em', fontWeight: '600' }],
        'h3':      ['1.125rem', { lineHeight: '1.35', fontWeight: '600' }],
      },
      borderRadius: {
        // Standardised. 6px everywhere unless something needs to be a pill.
        DEFAULT: '6px',
      },
      animation: {
        'fade-in':   'fadeIn 0.2s ease-out',
        'slide-down': 'slideDown 0.15s ease-out',
        // Modern dropdown — fades + scales from origin (set with origin-* utility)
        'menu':      'menuOpen 0.14s cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        fadeIn:    { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideDown: { '0%': { transform: 'translateY(-4px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        menuOpen:  {
          '0%':   { transform: 'scale(0.96) translateY(-4px)', opacity: '0' },
          '100%': { transform: 'scale(1) translateY(0)',       opacity: '1' },
        },
      },
      boxShadow: {
        // Subtle shadows only. Borders carry most of the elevation.
        sm:  '0 1px 2px 0 rgba(15, 23, 42, .04)',
        DEFAULT: '0 1px 2px 0 rgba(15, 23, 42, .04), 0 1px 3px 0 rgba(15, 23, 42, .06)',
        md:  '0 4px 6px -1px rgba(15, 23, 42, .06), 0 2px 4px -1px rgba(15, 23, 42, .04)',
      },
      // Backwards-compat alias so legacy `airport.navy` / `airport.gold` keep working
      // during the rolling rewrite.
      backgroundColor: {},
    },
  },
  plugins: [],
};
