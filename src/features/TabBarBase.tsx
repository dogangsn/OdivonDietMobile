import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/theme';
import { palette } from '@/theme/tokens';
import { Icon, type IconName } from '@/ui/Icon';
import { Pop } from '@/ui/motion';
import { ScalePressable } from '@/ui/Pressable';
import { Text } from '@/ui/Text';

export type TabMeta = Record<string, { label: string; icon: IconName; active: IconName }>;

const HEIGHT = 68;
const INSET = 8;
const ITEM = HEIGHT - INSET * 2;
const CENTER = 64;
/** The open tab: room for an icon and the longest label. */
const OPEN = 140;
const MOVE = { damping: 20, stiffness: 210, mass: 0.9 } as const;

/** Space the floating bar takes above the safe area; screens that pin content above it use this. */
export const TAB_BAR_HEIGHT = HEIGHT + 12;

/**
 * Floating bar shared by the staff and client apps. Closed tabs are plain icons. The open tab
 * widens into a violet capsule with its name, which glides to the next tab.
 */
export function TabBarBase({ state, navigateToTab, insets, tabs, badges, center }: BottomTabBarProps & { tabs: TabMeta; badges: Record<string, number>; center?: ReactNode }) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const routes = state.routes.filter((r) => tabs[r.name]);
  const middle = Math.floor(routes.length / 2);
  const active = Math.max(0, routes.findIndex((r) => r.key === state.routes[state.index]?.key));
  const closed = Math.max(0, (width - INSET * 2 - (center ? CENTER : 0) - OPEN) / (routes.length - 1));
  const last = routes.length - 1;
  const gap = center ? CENTER : 0;

  // One moving position drives the capsule and every tab, so the widths always add up to the bar.
  const at = useSharedValue(active);
  useEffect(() => {
    at.set(withSpring(active, MOVE));
  }, [at, active]);
  const capsule = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(last, at.get()));
    return { transform: [{ translateX: closed * p + gap * Math.max(0, Math.min(1, p - middle + 1)) }] };
  });

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        position: 'absolute',
        left: 14,
        right: 14,
        bottom: insets.bottom + 12,
        flexDirection: 'row',
        alignItems: 'center',
        height: HEIGHT,
        paddingHorizontal: INSET,
        borderRadius: HEIGHT / 2,
        backgroundColor: colors.tabBar,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
        boxShadow: '0px 12px 32px rgba(40, 24, 110, 0.18)',
      }}
    >
      {closed > 0 ? (
        <Animated.View style={[{ position: 'absolute', left: INSET, top: INSET, width: OPEN, height: ITEM, borderRadius: ITEM / 2, boxShadow: '0px 6px 16px rgba(107, 70, 255, 0.35)' }, capsule]}>
          <LinearGradient colors={['#8263FF', palette.violet]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: ITEM / 2 }} />
        </Animated.View>
      ) : null}
      {closed > 0
        ? routes.map((route, i) => (
            <Fragment key={route.key}>
              {center && i === middle ? <View style={{ width: CENTER, alignItems: 'center' }}>{center}</View> : null}
              <Tab meta={tabs[route.name]!} focused={i === active} at={at} index={i} last={last} closed={closed} badge={badges[route.name] ?? 0} onPress={() => navigateToTab(route.key)} />
            </Fragment>
          ))
        : null}
    </View>
  );
}

type TabProps = {
  meta: TabMeta[string];
  focused: boolean;
  at: SharedValue<number>;
  index: number;
  last: number;
  closed: number;
  badge: number;
  onPress: () => void;
};

function Tab({ meta, focused, at, index, last, closed, badge, onPress }: TabProps) {
  const { colors } = useAppTheme();
  const [labelWidth, setLabelWidth] = useState(0);
  /** 1 when this tab is open, 0 when the capsule is a tab or more away. */
  const open = useDerivedValue(() => Math.max(0, 1 - Math.abs(index - Math.max(0, Math.min(last, at.get())))));
  const box = useAnimatedStyle(() => ({ width: closed + (OPEN - closed) * open.get() }));
  const label = useAnimatedStyle(() => ({ width: Math.max(0, (labelWidth + 14) * open.get()), opacity: Math.max(0, open.get() * 2 - 1) }));
  const on = useAnimatedStyle(() => ({ opacity: open.get() }));
  const off = useAnimatedStyle(() => ({ opacity: 1 - open.get() }));
  return (
    <Animated.View style={box}>
      <ScalePressable
        onPress={onPress}
        scaleTo={0.9}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={badge ? `${meta.label}, ${badge} yeni` : meta.label}
        style={{ height: HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}
      >
        <View style={{ width: 24, height: 24 }}>
          <Animated.View style={[StyleSheet.absoluteFill, off]}>
            <Icon name={meta.icon} size={24} color={colors.textMuted} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, on]}>
            <Icon name={meta.active} size={24} color="#FFFFFF" />
          </Animated.View>
          {badge > 0 ? (
            <Pop key={badge} style={{ position: 'absolute', top: -7, left: 12 }}>
              <View style={{ minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: palette.lime, alignItems: 'center', justifyContent: 'center' }}>
                <Text color={palette.ink} weight="bold" maxFontSizeMultiplier={1} style={{ fontSize: 10.5, lineHeight: 14 }}>
                  {badge > 9 ? '9+' : badge}
                </Text>
              </View>
            </Pop>
          ) : null}
        </View>
        <Animated.View style={[{ height: 20, overflow: 'hidden' }, label]}>
          {/* A fixed width, because the clipping parent would squeeze the text it is meant to reveal. */}
          <View style={{ position: 'absolute', left: 12, top: 0, width: OPEN, alignItems: 'flex-start' }}>
            <Text onLayout={(e) => setLabelWidth(e.nativeEvent.layout.width)} weight="bold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontSize: 14, lineHeight: 20, letterSpacing: -0.2 }}>
              {meta.label}
            </Text>
          </View>
        </Animated.View>
      </ScalePressable>
    </Animated.View>
  );
}
