/**
 * Shared design tokens — one palette + one type scale for every screen.
 * Screens must use these values instead of ad-hoc hex codes / text sizes.
 */

export const palette = {
  navy: '#1E3A8A',
  navyDeep: '#152C68',
  amber: '#FBBF24',
  amberSoft: '#FEF3C7',
  amberInk: '#92400E',
  bg: '#FAFAF8',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  divider: '#F1F5F9',
  ink: '#111827',
  body: '#374151',
  muted: '#64748B',
  subtle: '#9CA3AF',
  chevron: '#CBD5E1',
  green: '#10B981',
  red: '#EF4444',
} as const;

/** Single type scale (px). Nothing outside this scale should be used. */
export const fontSize = {
  hero: 26,
  title: 18,
  section: 16,
  body: 14,
  small: 11,
  tiny: 10,
  micro: 9,
} as const;

export const radius = {
  screen: 32,
  card: 24,
  tile: 18,
  icon: 15,
} as const;

export const cardShadow = {
  shadowColor: '#0F172A',
  shadowOpacity: 0.05,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;
