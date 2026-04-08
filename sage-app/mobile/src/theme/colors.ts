// ─── Sage App — Design System: Colors ────────────────────────────────────────
// Dark-first palette. Navy base with sage green accents and warm gold highlights.

export const palette = {
  // Base
  navy: {
    950: '#060810',
    900: '#0D1117',
    800: '#161B22',
    700: '#1C2333',
    600: '#21262D',
    500: '#2D333B',
    400: '#3D444D',
    300: '#545D68',
  },

  // Sage Green — primary brand color
  sage: {
    600: '#2E7D55',
    500: '#3DAB73',
    400: '#4CAF7D',
    300: '#6DC496',
    200: '#A8DBC0',
    100: '#D4EFE3',
    50:  '#EBF7F1',
  },

  // Gold — accent for premium moments
  gold: {
    600: '#C8910A',
    500: '#E5A812',
    400: '#F4B942',
    300: '#F7CB72',
    200: '#FBDFA3',
    100: '#FEF3D9',
  },

  // Slate — text hierarchy
  slate: {
    900: '#0F172A',
    700: '#334155',
    500: '#64748B',
    400: '#94A3B8',
    300: '#CBD5E1',
    200: '#E2E8F0',
    100: '#F1F5F9',
    50:  '#F8FAFC',
  },

  // Semantic
  red:    { 500: '#EF4444', 100: '#FEE2E2' },
  orange: { 500: '#F97316', 100: '#FFEDD5' },
  blue:   { 500: '#3B82F6', 100: '#DBEAFE' },
  purple: { 500: '#8B5CF6', 100: '#EDE9FE' },

  // Neutral
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
} as const

export const colors = {
  // Backgrounds
  background: {
    primary:   palette.navy[900],
    secondary: palette.navy[800],
    tertiary:  palette.navy[700],
    card:      palette.navy[800],
    glass:     'rgba(22, 27, 34, 0.75)',
    overlay:   'rgba(6, 8, 16, 0.85)',
  },

  // Text
  text: {
    primary:   palette.slate[50],
    secondary: palette.slate[400],
    tertiary:  palette.slate[500],
    inverse:   palette.navy[900],
    brand:     palette.sage[400],
    accent:    palette.gold[400],
  },

  // Brand
  brand: {
    primary:   palette.sage[400],
    secondary: palette.sage[300],
    dim:       palette.sage[600],
    surface:   'rgba(76, 175, 125, 0.12)',
  },

  // Accent
  accent: {
    gold:      palette.gold[400],
    goldDim:   palette.gold[600],
    goldSurface: 'rgba(244, 185, 66, 0.12)',
  },

  // State
  success: { default: palette.sage[400],  surface: 'rgba(76, 175, 125, 0.12)' },
  warning: { default: palette.gold[400],  surface: 'rgba(244, 185, 66, 0.12)' },
  danger:  { default: palette.red[500],   surface: 'rgba(239, 68, 68, 0.12)'  },
  info:    { default: palette.blue[500],  surface: 'rgba(59, 130, 246, 0.12)' },

  // Borders
  border: {
    default: 'rgba(255, 255, 255, 0.08)',
    subtle:  'rgba(255, 255, 255, 0.04)',
    brand:   'rgba(76, 175, 125, 0.30)',
    glass:   'rgba(255, 255, 255, 0.10)',
  },

  // Category colors (for budget rings, icons)
  category: {
    food:          '#F97316',
    transport:     '#3B82F6',
    housing:       '#8B5CF6',
    health:        '#EF4444',
    entertainment: '#EC4899',
    shopping:      '#F4B942',
    education:     '#06B6D4',
    travel:        '#10B981',
    utilities:     '#6B7280',
    savings:       '#4CAF7D',
    investment:    '#2E7D55',
    income:        '#4CAF7D',
    subscriptions: '#7C3AED',
    other:         '#9CA3AF',
  },
} as const

export type ColorToken = typeof colors
