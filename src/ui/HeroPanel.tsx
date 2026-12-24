import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { radius } from '@/theme/tokens';
import { Aurora, OnHero } from './Aurora';

/** Rounded aurora panel inside a page. For the top of a page use `Screen`'s `hero`. */
export function HeroPanel({ children, style, ring = 210 }: { children: ReactNode; style?: StyleProp<ViewStyle>; ring?: number }) {
  return (
    <View style={[{ borderRadius: radius.xl, padding: 20, gap: 14, overflow: 'hidden' }, style]}>
      <Aurora ring={ring} />
      <OnHero.Provider value>{children}</OnHero.Provider>
    </View>
  );
}

/** Frosted panel for content on the aurora. */
export function Glass({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: 'rgba(255,255,255,0.13)', borderColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderRadius: 24, padding: 16 }, style]}>{children}</View>
  );
}
