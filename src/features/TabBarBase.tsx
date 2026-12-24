import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/theme';
import { palette } from '@/theme/tokens';
import { Icon, type IconName } from '@/ui/Icon';
import { Pop } from '@/ui/motion';
import { ScalePressable } from '@/ui/Pressable';
import { Text } from '@/ui/Text';

export type TabMeta = Record<string, { label: string; icon: IconName; active: IconName }>;

const HEIGHT = 70;
const INSET = 8;
const CENTER = 58;

/** Space the floating bar takes above the safe area; screens that pin content above it use this. */
export const TAB_BAR_HEIGHT = HEIGHT + 12;

/** Floating bar shared by the staff and client apps. A lime pill slides to the open tab. */
export function TabBarBase({ state, navigateToTab, insets, tabs, badges, center }: BottomTabBarProps & { tabs: TabMeta; badges: Record<string, number>; center?: ReactNode }) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const routes = state.routes.filter((r) => tabs[r.name]);
  const middle = Math.floor(routes.length / 2);
  const active = Math.max(0, routes.findIndex((r) => r.key === state.routes[state.index]?.key));
  const step = (width - INSET * 2 - (center ? CENTER : 0)) / routes.length;
  const x = step * active + (center && active >= middle ? CENTER : 0);

  const left = useSharedValue(-1);
  useEffect(() => {
    // The first position is set without travel.
    if (step > 0) left.set(left.get() < 0 ? x : withSpring(x, { damping: 17, stiffness: 190 }));
  }, [left, x, step]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, left.get()) }] }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: insets.bottom + 12,
        flexDirection: 'row',
        alignItems: 'center',
        height: HEIGHT,
        paddingHorizontal: INSET,
        borderRadius: HEIGHT / 2,
        backgroundColor: colors.tabBar,
        boxShadow: '0px 14px 34px rgba(23, 18, 43, 0.32)',
      }}
    >
      {step > 0 ? <Animated.View style={[{ position: 'absolute', left: INSET, top: INSET, width: step, height: HEIGHT - INSET * 2, borderRadius: HEIGHT / 2, backgroundColor: palette.lime }, pill]} /> : null}
      {routes.map((route, i) => (
        <Fragment key={route.key}>
          {center && i === middle ? <View style={{ width: CENTER, alignItems: 'center' }}>{center}</View> : null}
          <Tab left={left} x={step * i + (center && i >= middle ? CENTER : 0)} step={step} meta={tabs[route.name]!} focused={i === active} badge={badges[route.name] ?? 0} onPress={() => navigateToTab(route.key)} />
        </Fragment>
      ))}
    </View>
  );
}

type TabProps = {
  meta: TabMeta[string];
  focused: boolean;
  badge: number;
  /** Where the lime pill is now, and where it sits when it is on this tab. */
  left: SharedValue<number>;
  x: number;
  step: number;
  onPress: () => void;
};

function Tab({ meta, focused, badge, left, x, step, onPress }: TabProps) {
  const jump = useSharedValue(0);
  useEffect(() => {
    if (focused) jump.set(withSequence(withTiming(-5, { duration: 130 }), withSpring(0, { damping: 8, stiffness: 260 })));
  }, [focused, jump]);
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: jump.get() }] }));
  // Colours follow the pill, so a label is never dark on the dark bar while the pill travels.
  const on = useAnimatedStyle(() => ({ opacity: step > 0 ? Math.max(0, 1 - Math.abs(left.get() - x) / (step * 0.6)) : 0 }));
  const off = useAnimatedStyle(() => ({ opacity: step > 0 ? Math.min(1, Math.abs(left.get() - x) / (step * 0.6)) : 1 }));
  return (
    <ScalePressable
      onPress={onPress}
      scaleTo={0.9}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={badge ? `${meta.label}, ${badge} yeni` : meta.label}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: HEIGHT }}
    >
      <Animated.View style={[{ alignItems: 'center' }, lift]}>
        <Animated.View style={off}>
          <Face icon={meta.icon} label={meta.label} color="rgba(255,255,255,0.8)" />
        </Animated.View>
        <Animated.View aria-hidden importantForAccessibility="no-hide-descendants" style={[{ position: 'absolute', left: 0, right: 0, top: 0 }, on]}>
          <Face icon={meta.active} label={meta.label} color={palette.ink} />
        </Animated.View>
        {badge > 0 ? (
          <Pop key={badge} style={{ position: 'absolute', top: -6, left: '50%', marginLeft: 3 }}>
            <View style={{ minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: focused ? palette.ink : palette.peach, alignItems: 'center', justifyContent: 'center' }}>
              <Text color={focused ? '#FFFFFF' : palette.ink} weight="bold" style={{ fontSize: 10, lineHeight: 13 }}>
                {badge > 9 ? '9+' : badge}
              </Text>
            </View>
          </Pop>
        ) : null}
      </Animated.View>
    </ScalePressable>
  );
}

function Face({ icon, label, color }: { icon: IconName; label: string; color: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Icon name={icon} size={22} color={color} />
      <Text variant="caption" weight="bold" color={color} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 10.5, lineHeight: 14 }}>
        {label}
      </Text>
    </View>
  );
}
