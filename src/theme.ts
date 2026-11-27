export const Colors = {
  primary: '#6C5CE7',
  primaryDark: '#5546D6',
  primaryLight: '#8C7BFF',
  secondary: '#00B894',
  secondaryDark: '#078B70',
  secondarySoft: '#EAF8F4',
  ink: '#17202A',
  inkSoft: '#344054',
  muted: '#667085',
  mutedLight: '#98A2B3',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  line: '#E6EAF0',
  linePurple: '#E9E4FF',
  soft: '#F0EDFF',
  soft2: '#F5F9FF',
  darkBox: '#171C2A',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  success: '#059669',
  successSoft: '#D1FAE5',
};

export const CardThemeBg: Record<'warm' | 'mint' | 'lavender', string> = {
  warm: '#FFE8D6',
  mint: '#DFF7EE',
  lavender: '#F2E6FF',
};

export const Radii = {
  sm: 12,
  md: 16,
  lg: 24,
  xl: 30,
  pill: 999,
};

export const Shadows = {
  card: {
    shadowColor: '#17202A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 3,
  },
  album: {
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 28,
    elevation: 5,
  },
  primary: {
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 18,
    elevation: 4,
  },
};
