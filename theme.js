// Dark theme (existing)
const darkTheme = {
  colors: {
    // Primary Colors
    primary: {
      50: '#f0f3fd',
      100: '#e3e9fc',
      200: '#ccd4f9',
      300: '#aeb9f3',
      400: '#8d94ec',
      500: '#7172e3',
      600: '#6056d5',
      700: '#5147bb',
      800: '#4840a3',
      900: '#3a3679',
      950: '#232046',
    },
    // Secondary Colors
    secondary: '#f9cd6a',
    tertiary: '#9CBBFC',
    quaternary: '#D8EFF7',
    // Semantic Colors
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    info: '#3b82f6',
    // Neutral Colors
    white: '#ffffff',
    black: '#000000',
    gray: {
      50: '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827',
    },
    // Text Colors
    text: {
      primary: '#ffffff',
      secondary: '#999999',
      muted: '#9ca3af',
      dark: '#111827',
    },
    // Background Colors
    background: {
      primary: '#000',
      secondary: '#1f2937',
      tertiary: '#374151',
    },
    // Border Colors
    border: {
      primary: '#374151',
      secondary: '#4b5563',
      focus: '#7172e3',
    },
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    '2xl': '48px',
    '3xl': '64px',
  },
  borderRadius: {
    none: '0px',
    sm: '4px',
    md: '8px',
    lg: '16px',
    xl: '24px',
    '2xl': '32px',
    full: '9999px',
  },
  fontSize: {
    xs: ['12px', '16px'],
    sm: ['14px', '20px'],
    base: ['16px', '24px'],
    lg: ['18px', '28px'],
    xl: ['20px', '28px'],
    '2xl': ['24px', '32px'],
    '3xl': ['30px', '36px'],
    '4xl': ['36px', '40px'],
    '5xl': ['48px', '1'],
    '6xl': ['60px', '1'],
  },
  fontWeight: {
    thin: '100',
    extralight: '200',
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900',
  },
  shadows: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    base: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
    '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  },
};
// Light theme (new)
const lightTheme = {
  colors: {
    primary: {
      50: '#f0f3fd',
      100: '#e3e9fc',
      200: '#ccd4f9',
      300: '#aeb9f3',
      400: '#8d94ec',
      500: '#7172e3',
      600: '#6056d5',
      700: '#5147bb',
      800: '#4840a3',
      900: '#3a3679',
      950: '#232046',
    },
    secondary: '#f9cd6a',
    tertiary: '#9CBBFC',
    quaternary: '#D8EFF7',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    info: '#3b82f6',
    white: '#ffffff',
    black: '#000000',
    gray: {
      50: '#f9fafb',
      100: '#f3f4f6',
      200: '#e5e7eb',
      300: '#d1d5db',
      400: '#9ca3af',
      500: '#6b7280',
      600: '#4b5563',
      700: '#374151',
      800: '#1f2937',
      900: '#111827',
    },
    text: {
      primary: '#000000',
      secondary: '#333333',
      muted: '#4b5563',
      dark: '#111827',
    },
    background: {
      primary: '#FFFFFF',
      secondary: '#f3f4f6',
      tertiary: '#e5e7eb',
    },
    border: {
      primary: '#e5e7eb',
      secondary: '#d1d5db',
      focus: '#7172e3',
    },
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    '2xl': '48px',
    '3xl': '64px',
  },
  borderRadius: {
    none: '0px',
    sm: '4px',
    md: '8px',
    lg: '16px',
    xl: '24px',
    '2xl': '32px',
    full: '9999px',
  },
  fontSize: {
    xs: ['12px', '16px'],
    sm: ['14px', '20px'],
    base: ['16px', '24px'],
    lg: ['18px', '28px'],
    xl: ['20px', '28px'],
    '2xl': ['24px', '32px'],
    '3xl': ['30px', '36px'],
    '4xl': ['36px', '40px'],
    '5xl': ['48px', '1'],
    '6xl': ['60px', '1'],
  },
  fontWeight: {
    thin: '100',
    extralight: '200',
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900',
  },
  shadows: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    base: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
    '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  },
};

// Resolve active theme at runtime using the Zustand store if available.
let activeThemeName = 'light'; // default initial theme
let getSelectedTheme = () => lightTheme;
try {
  // Lazy require to avoid breaking Node (tailwind) environments
  const { useStore } = require('./hooks/useStore');
  const initial = useStore.getState().theme;
  if (initial === 'light' || initial === 'dark') {
    activeThemeName = initial;
  }
  getSelectedTheme = () =>
    useStore.getState().theme === 'dark' ? darkTheme : lightTheme;
  // Keep module-level theme name in sync for non-hook consumers
  useStore.subscribe((state) => {
    activeThemeName = state.theme;
  });
} catch (_e) {
  // noop - default to dark theme in environments without the store
}

// Helper function to get theme colors (dynamic)
const getThemeColors = () => {
  return getSelectedTheme().colors;
};

// Optional: get full theme object (dynamic)
const getTheme = () => {
  return getSelectedTheme();
};

// Build five font size presets (2 smaller, 1 medium, 2 larger)
// Presets are derived from the light theme's default font sizes via scaling
const baseFontSizeMap = lightTheme.fontSize;

/**
 * @param {Record<string, [string,string]>} fontMap
 * @param {number} scale
 * @returns {Record<string, [string,string]>}
 */
const scaleFontSizeMap = (fontMap, scale) => {
  const result = {};
  for (const key of Object.keys(fontMap)) {
    const [size, lineHeight] = fontMap[key];
    const parsePx = (val) =>
      typeof val === 'string' && val.endsWith('px')
        ? Math.round(parseFloat(val) * scale) + 'px'
        : val;
    result[key] = [parsePx(size), parsePx(lineHeight)];
  }
  return result;
};

// Scales: two smaller (<1), one medium (=1), two larger (>1)
const FONT_PRESETS = [
  scaleFontSizeMap(baseFontSizeMap, 0.9),
  scaleFontSizeMap(baseFontSizeMap, 0.95),
  scaleFontSizeMap(baseFontSizeMap, 1.0),
  scaleFontSizeMap(baseFontSizeMap, 1.07),
  scaleFontSizeMap(baseFontSizeMap, 1.15),
];

let activeFontPresetIndex = 3; // 1..5, default to 3 (medium)
let getSelectedFontPreset = () => FONT_PRESETS[2];
try {
  const { useStore } = require('./hooks/useStore');
  const initialPreset = useStore.getState().fontSizePreset;
  if (typeof initialPreset === 'number' && initialPreset >= 1 && initialPreset <= 5) {
    activeFontPresetIndex = initialPreset;
  }
  getSelectedFontPreset = () => {
    const idx = useStore.getState().fontSizePreset ?? 3;
    return FONT_PRESETS[(idx - 1) % 5];
  };
  useStore.subscribe((state) => {
    if (typeof state.fontSizePreset === 'number') {
      activeFontPresetIndex = state.fontSizePreset;
    }
  });
} catch (_e) {
  // noop
}

// Helper function to create CSS custom properties for NativeWind
// Return only CSS variable keys used in tailwind.config.js to avoid excessive vars
const createCSSVariables = () => {
  const colors = getThemeColors();
  const fontMap = getSelectedFontPreset();
  const vars = {
    '--text-primary': colors.text.primary,
    '--text-secondary': colors.text.secondary,
    '--text-muted': colors.text.muted,
    '--text-dark': colors.text.dark,
    '--background-primary': colors.background.primary,
    '--background-secondary': colors.background.secondary,
    '--background-tertiary': colors.background.tertiary,
    '--border-primary': colors.border.primary,
    '--border-secondary': colors.border.secondary,
    '--border-focus': colors.border.focus,
  };
  // Inject font-size and line-height variables for Tailwind font keys
  const keys = ['xs','sm','base','lg','xl','2xl','3xl','4xl','5xl','6xl'];
  for (const k of keys) {
    const [fs, lh] = fontMap[k];
    vars[`--fs-${k}`] = fs;
    vars[`--lh-${k}`] = lh;
  }
  return vars;
};

module.exports = {
  // Keep backward compatibility for tailwind.config.js which imports { theme }
  theme: darkTheme,
  darkTheme,
  lightTheme,
  getThemeColors,
  getTheme,
  createCSSVariables,
};
