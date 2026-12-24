/**
 * OdivonDiet design tokens. Violet and the slanted "O" come from the app icon. Lime is the second
 * voice: it marks where you are and what to do next. Peach and sky colour the large tiles.
 */
export const palette = {
  ink: '#17122B',
  brand: '#917AFF',
  violet: '#6B46FF',
  lime: '#D2FF4D',
  peach: '#FFB38F',
  sky: '#9ADCFF',
} as const;

/** Solid tiles, the same in both themes: [background, text]. */
export const tiles = {
  violet: ['#6B46FF', '#FFFFFF'],
  lime: [palette.lime, palette.ink],
  peach: [palette.peach, palette.ink],
  sky: [palette.sky, palette.ink],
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
  /** `boxShadow` of a card. */
  shadow: string;
  gradient: readonly [string, string];
  heroGradient: readonly [string, string, string];
}

export const light: ThemeColors = {
  bg: '#F3F1F9',
  bgElevated: '#FFFFFF',
  card: '#FFFFFF',
  cardMuted: '#ECE8F6',
  border: '#E8E3F3',
  borderStrong: '#CFC7E4',
  text: '#17122B',
  textMuted: '#5A5473',
  textSubtle: '#6E6788',
  primary: '#6B46FF',
  primaryText: '#5A32EE',
  primarySoft: '#E8E1FF',
  positive: '#047857',
  positiveSoft: '#DDF7EA',
  warning: '#B04A12',
  warningSoft: '#FFE9DD',
  danger: '#D6174A',
  dangerSoft: '#FFE5EB',
  info: '#0B6FA8',
  infoSoft: '#DDF2FF',
  overlay: 'rgba(23, 18, 43, 0.55)',
  tabBar: palette.ink,
  shadow: '0px 10px 28px rgba(64, 42, 150, 0.08)',
  gradient: ['#8263FF', '#6B46FF'],
  heroGradient: ['#1B1040', '#2D1874', '#4B2AD6'],
};

export const dark: ThemeColors = {
  bg: '#0D0A19',
  bgElevated: '#171229',
  card: '#19142C',
  cardMuted: '#251E40',
  border: '#2B2447',
  borderStrong: '#463C6E',
  text: '#F6F3FF',
  textMuted: '#B3ABCF',
  textSubtle: '#968DB5',
  primary: '#7B5BFF',
  primaryText: '#BBA9FF',
  primarySoft: '#2D2358',
  positive: '#4ADE9F',
  positiveSoft: '#12362B',
  warning: '#FFB38F',
  warningSoft: '#40241A',
  danger: '#FF7A97',
  dangerSoft: '#431A29',
  info: '#8AD4FF',
  infoSoft: '#132F45',
  overlay: 'rgba(5, 3, 12, 0.7)',
  tabBar: '#251E40',
  shadow: '0px 0px 0px rgba(0, 0, 0, 0)',
  gradient: ['#8E72FF', '#6B46FF'],
  heroGradient: ['#170D38', '#28166A', '#4425C4'],
};

export const radius = { sm: 10, md: 16, lg: 20, xl: 28, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
  display: 'BricolageGrotesque_700Bold',
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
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
