// ─── Sage App — Design System: Theme ─────────────────────────────────────────

import { colors, palette } from './colors'

export { colors, palette }

export const spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
  '3xl': 64,
} as const

export const radius = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   24,
  full: 9999,
} as const

export const typography = {
  fontFamily: {
    regular:  'Inter_400Regular',
    medium:   'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold:     'Inter_700Bold',
  },

  // Display — hero numbers (balance, totals)
  display: {
    xl: { fontSize: 56, lineHeight: 60, letterSpacing: -2 },
    lg: { fontSize: 40, lineHeight: 44, letterSpacing: -1.5 },
    md: { fontSize: 32, lineHeight: 36, letterSpacing: -1 },
    sm: { fontSize: 24, lineHeight: 28, letterSpacing: -0.5 },
  },

  // Heading
  heading: {
    xl: { fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
    lg: { fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
    md: { fontSize: 16, lineHeight: 22, letterSpacing: -0.1 },
    sm: { fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  },

  // Body
  body: {
    lg: { fontSize: 17, lineHeight: 24, letterSpacing: 0 },
    md: { fontSize: 15, lineHeight: 22, letterSpacing: 0 },
    sm: { fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  },

  // Label — caps, tracking
  label: {
    lg: { fontSize: 12, lineHeight: 16, letterSpacing: 1.2, textTransform: 'uppercase' as const },
    sm: { fontSize: 10, lineHeight: 14, letterSpacing: 1.5, textTransform: 'uppercase' as const },
  },

  // Caption
  caption: { fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
} as const

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 10,
  },
  brand: {
    shadowColor: '#4CAF7D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 12,
    elevation: 6,
  },
  gold: {
    shadowColor: '#F4B942',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
} as const

export const animation = {
  duration: {
    fast:   150,
    normal: 250,
    slow:   400,
    reveal: 600,
  },
  easing: {
    standard: [0.4, 0.0, 0.2, 1.0] as [number, number, number, number],
    decelerate:[0.0, 0.0, 0.2, 1.0] as [number, number, number, number],
    accelerate:[0.4, 0.0, 1.0, 1.0] as [number, number, number, number],
    spring: { damping: 18, stiffness: 200 },
  },
} as const

export const theme = {
  colors,
  palette,
  spacing,
  radius,
  typography,
  shadows,
  animation,
} as const

export type Theme = typeof theme
