import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { useAppTheme } from '@/theme/theme';
import { palette, radius } from '@/theme/tokens';

/** Navy panel with the logo's slanted "O" cropped in its corner. Used once per screen, for what matters most. */
export function HeroPanel({ children, style, ring = 210 }: { children: ReactNode; style?: StyleProp<ViewStyle>; ring?: number }) {
  const { colors } = useAppTheme();
  return (
    <LinearGradient colors={colors.heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: radius.xl, padding: 18, gap: 14, overflow: 'hidden' }, style]}>
      <View pointerEvents="none" style={{ position: 'absolute', right: -ring * 0.36, top: -ring * 0.36 }}>
        <Svg width={ring} height={ring} style={{ transform: [{ rotate: '-54.8deg' }] }}>
          <Ellipse cx={ring / 2} cy={ring / 2} rx={ring * 0.4} ry={ring * 0.315} stroke={palette.brand} strokeOpacity={0.2} strokeWidth={ring * 0.19} fill="none" />
        </Svg>
      </View>
      {children}
    </LinearGradient>
  );
}
