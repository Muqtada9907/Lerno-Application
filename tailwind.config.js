const { theme } = require('./theme');

/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: 'class', // Enable class-based dark mode
  theme: {
    extend: {
      fontFamily: {
        fsalbert: ["FSAlbertArabicRegular"],
        sans: ["FSAlbertArabicRegular"],
        "fsalbert-bold": ["FSAlbertArabicBold"],
        "fsalbert-light": ["FSAlbertArabicLight"],
        "fsalbert-extrabold": ["FSAlbertArabicExtraBold"],
        "fsalbert-thin": ["FSAlbertArabicThin"],
      },
      colors: {
        // Primary colors
        primary: theme.colors.primary,
        secondary: theme.colors.secondary,
        tertiary: theme.colors.tertiary,
        quaternary: theme.colors.quaternary,
        
        // Semantic colors
        success: theme.colors.success,
        warning: theme.colors.warning,
        error: theme.colors.error,
        info: theme.colors.info,
        
        // Neutral colors
        white: theme.colors.white,
        black: theme.colors.black,
        gray: theme.colors.gray,
        
        // Text colors (dynamic via CSS variables set at runtime)
        text: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
          dark: 'var(--text-dark)'
        },
        
        // Background colors (dynamic via CSS variables)
        background: {
          primary: 'var(--background-primary)',
          secondary: 'var(--background-secondary)',
          tertiary: 'var(--background-tertiary)'
        },
        
        // Border colors (dynamic via CSS variables)
        border: {
          primary: 'var(--border-primary)',
          secondary: 'var(--border-secondary)',
          focus: 'var(--border-focus)'
        },
      },
      spacing: theme.spacing,
      borderRadius: theme.borderRadius,
      // Drive font sizes via CSS variables set at runtime from theme.js
      fontSize: {
        xs: ['var(--fs-xs)', { lineHeight: 'var(--lh-xs)' }],
        sm: ['var(--fs-sm)', { lineHeight: 'var(--lh-sm)' }],
        base: ['var(--fs-base)', { lineHeight: 'var(--lh-base)' }],
        lg: ['var(--fs-lg)', { lineHeight: 'var(--lh-lg)' }],
        xl: ['var(--fs-xl)', { lineHeight: 'var(--lh-xl)' }],
        '2xl': ['var(--fs-2xl)', { lineHeight: 'var(--lh-2xl)' }],
        '3xl': ['var(--fs-3xl)', { lineHeight: 'var(--lh-3xl)' }],
        '4xl': ['var(--fs-4xl)', { lineHeight: 'var(--lh-4xl)' }],
        '5xl': ['var(--fs-5xl)', { lineHeight: 'var(--lh-5xl)' }],
        '6xl': ['var(--fs-6xl)', { lineHeight: 'var(--lh-6xl)' }],
      },
      fontWeight: theme.fontWeight,
      boxShadow: theme.shadows,
    },
  },
  plugins: [],
}