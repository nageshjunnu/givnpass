export const palette = {
  indigo: '#4F46E5',
  indigoLight: '#6366F1',
  indigoSoft: 'rgba(99, 102, 241, 0.14)',
  violet: '#7C3AED',
  cyan: '#0891B2',
  cyanBright: '#06B6D4',
  emerald: '#059669',
  emeraldBright: '#10B981',
  amber: '#D97706',
  amberBright: '#F59E0B',
  rose: '#E11D48',
  roseBright: '#F43F5E',
  white: '#FFFFFF',
  slate950: '#070B14',
  slate900: '#0F172A',
  slate800: '#1E293B',
  slate600: '#475569',
  slate500: '#64748B',
  slate300: '#CBD5E1',
  slate100: '#F1F5F9',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 28,
  full: 9999,
} as const;

export const typography = {
  display: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.5 },
  h1: { fontSize: 21, fontWeight: '800' as const, letterSpacing: -0.3 },
  h2: { fontSize: 16, fontWeight: '700' as const, letterSpacing: -0.2 },
  body: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  bodyBold: { fontSize: 14, fontWeight: '600' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  micro: { fontSize: 10.5, fontWeight: '700' as const, letterSpacing: 0.4 },
} as const;
