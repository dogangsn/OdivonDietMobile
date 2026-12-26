import { View } from 'react-native';
import { useAppTheme } from '@/theme/theme';
import { Text } from './Text';

/** Quiet tints so names stay the loudest thing in a list: [light bg, light text, dark bg, dark text]. */
const TINTS: readonly (readonly [string, string, string, string])[] = [
  ['#E9E4FF', '#5030C8', '#2B2660', '#C3B6FF'],
  ['#DDF1FB', '#0A6A96', '#123449', '#8AD3F5'],
  ['#DDF4EA', '#0B6B4E', '#12382F', '#7FDDBB'],
  ['#FCEBD3', '#8A4A08', '#3E2C12', '#F5C27A'],
  ['#E3E8F4', '#33456B', '#25324F', '#B4C3E4'],
  ['#F6E3F3', '#8A2C78', '#3D1F3A', '#EFA9E1'],
];

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function initials(name: string): string {
  return name
    .replace(/^(Dyt|Dr|Uzm)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toLocaleUpperCase('tr-TR'))
    .join('');
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const { isDark } = useAppTheme();
  const tint = TINTS[hash(name) % TINTS.length]!;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: isDark ? tint[2] : tint[0], alignItems: 'center', justifyContent: 'center' }}>
      <Text color={isDark ? tint[3] : tint[1]} weight="bold" style={{ fontSize: size * 0.35, lineHeight: size * 0.44 }}>
        {initials(name)}
      </Text>
    </View>
  );
}
