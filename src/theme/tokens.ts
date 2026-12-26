/**
 * OdivonDiet design tokens, taken from the app icon: a violet slanted "O" on navy. Navy carries the
 * hero panels, violet marks actions and progress, other hues only carry meaning (good, warning, error).
 */
export const palette = {
  navy: '#101828',
  brand: '#917AFF',
  indigo: '#6366F1',
  violet: '#7C3AED',
  violetDeep: '#5B21B6',
  emerald: '#10B981',
  emeraldDeep: '#047857',
  amber: '#F59E0B',
  rose: '#F43F5E',
  sky: '#0EA5E9',
} as const;

export interface ThemeColors {
  bg: string;
  bgElevated: string;
  card: string;
  cardMuted: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  positive: string;
  positiveSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  overlay: string;
  tabBar: string;
  shadow: string;
  gradient: readonly [string, string];
  heroGradient: readonly [string, string, string];
}

export const light: ThemeColors = {
  bg: '#F6F7FA',
  bgElevated: '#FFFFFF',
  card: '#FFFFFF',
  cardMuted: '#F1F3F8',
  border: '#E4E8F0',
  borderStrong: '#CFD6E3',
  text: '#101828',
  textMuted: '#526077',
  textSubtle: '#69758B',
  primary: '#6D4AFF',
  primaryText: '#5B32F0',
  primarySoft: '#EFEBFF',
  positive: '#059669',
  positiveSoft: '#E7F8F1',
  warning: '#B45309',
  warningSoft: '#FFF5E1',
  danger: '#E11D48',
  dangerSoft: '#FFECEF',
  info: '#0284C7',
  infoSoft: '#E8F5FD',
  overlay: 'rgba(15, 23, 42, 0.45)',
  tabBar: '#FFFFFF',
  shadow: '#101828',
  gradient: ['#7A5CFF', '#6D4AFF'],
  heroGradient: ['#101828', '#141E34', '#1B2444'],
};

export const dark: ThemeColors = {
  bg: '#0B1120',
  bgElevated: '#101828',
  card: '#141D30',
  cardMuted: '#1C2740',
  border: '#24314C',
  borderStrong: '#354566',
  text: '#F2F4FA',
  textMuted: '#A6B1C9',
  textSubtle: '#8794B0',
  primary: '#7C5CFF',
  primaryText: '#B3A2FF',
  primarySoft: '#262350',
  positive: '#34D399',
  positiveSoft: '#0F2E26',
  warning: '#FBBF24',
  warningSoft: '#33270C',
  danger: '#FB7185',
  dangerSoft: '#3A1520',
  info: '#38BDF8',
  infoSoft: '#0E2A3B',
  overlay: 'rgba(0, 0, 0, 0.6)',
  tabBar: '#101828',
  shadow: '#000000',
  gradient: ['#7C5CFF', '#6D4AFF'],
  heroGradient: ['#17213A', '#1A2544', '#232C56'],
};

export const radius = { sm: 8, md: 12, lg: 14, xl: 20, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export type Tone = 'primary' | 'positive' | 'warning' | 'danger' | 'info' | 'neutral';

export function toneColors(c: ThemeColors, tone: Tone): { fg: string; bg: string } {
  switch (tone) {
    case 'primary':
      return { fg: c.primaryText, bg: c.primarySoft };
    case 'positive':
      return { fg: c.positive, bg: c.positiveSoft };
    case 'warning':
      return { fg: c.warning, bg: c.warningSoft };
    case 'danger':
      return { fg: c.danger, bg: c.dangerSoft };
    case 'info':
      return { fg: c.info, bg: c.infoSoft };
    default:
      return { fg: c.textMuted, bg: c.cardMuted };
  }
}
