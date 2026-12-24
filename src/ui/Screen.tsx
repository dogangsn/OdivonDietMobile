import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, View, type ScrollViewProps } from 'react-native';
import Animated, { interpolate, runOnJS, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme/theme';
import { Aurora, OnHero } from './Aurora';
import { IconButton } from './Button';
import { Rise, Stagger } from './motion';
import { Text } from './Text';

export interface ScreenProps extends Omit<ScrollViewProps, 'refreshControl'> {
  title?: string;
  eyebrow?: string;
  subtitle?: string;
  right?: ReactNode;
  back?: boolean;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Extra bottom space for the floating tab bar. */
  tabBar?: boolean;
  /** Puts the header on the aurora, edge to edge, with this content below the title. */
  hero?: ReactNode;
  children?: ReactNode;
}

const HERO_CORNER = 36;

export function Screen({ title, eyebrow, subtitle, right, back, scroll = true, refreshing, onRefresh, tabBar, hero, children, contentContainerStyle, ...rest }: ScreenProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [heroHeight, setHeroHeight] = useState(0);
  const [pastHero, setPastHero] = useState(false);
  const y = useSharedValue(0);
  const onHero = hero !== undefined;

  const onScroll = useAnimatedScrollHandler((e) => {
    y.set(e.contentOffset.y);
  });
  const edge = heroHeight - insets.top - 12;
  useAnimatedReaction(
    () => onHero && edge > 0 && y.get() > edge,
    (past, before) => {
      if (before !== null && past !== before) runOnJS(setPastHero)(past);
    },
  );
  // The hero lags behind the page and stretches when pulled down.
  const heroStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() < 0 ? y.get() : y.get() * 0.35 }],
    height: heroHeight + Math.max(0, -y.get()),
  }));
  const heroContent = useAnimatedStyle(() => ({ opacity: heroHeight ? interpolate(y.get(), [0, heroHeight * 0.8], [1, 0.2], 'clamp') : 1 }));

  const fg = onHero ? '#FFFFFF' : undefined;
  const header =
    title || back || right ? (
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 20, paddingBottom: onHero ? 0 : 10 }}>
        {back || right ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 46 }}>
            {back ? <IconButton icon="chevron-back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : <View />}
            <View style={{ flexDirection: 'row', gap: 10 }}>{right}</View>
          </View>
        ) : null}
        <Rise distance={16} style={{ gap: 4, marginTop: back || right ? 14 : 8 }}>
          {eyebrow ? (
            <Text variant="bodyStrong" color={onHero ? 'rgba(255,255,255,0.8)' : colors.primaryText}>
              {eyebrow}
            </Text>
          ) : null}
          {title ? (
            <Text variant="display" color={fg} accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {subtitle ? <Text color={onHero ? 'rgba(255,255,255,0.8)' : colors.textMuted}>{subtitle}</Text> : null}
        </Rise>
      </View>
    ) : (
      <View style={{ height: insets.top }} />
    );
  const bottom = insets.bottom + (tabBar ? 116 : 36);
  if (!scroll)
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={[{ flex: 1 }, contentContainerStyle]}>{children}</View>
      </View>
    );
  const refreshControl = onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={onHero ? '#FFFFFF' : colors.primary} progressViewOffset={insets.top} /> : undefined;
  if (!onHero)
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={[{ paddingBottom: bottom }, contentContainerStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
        {...rest}
      >
        {header}
        <View style={{ paddingHorizontal: 20, gap: 16, paddingTop: 10 }}>
          <Stagger from={1}>{children}</Stagger>
        </View>
      </ScrollView>
    );
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {focused ? <StatusBar style={pastHero && !isDark ? 'dark' : 'light'} /> : null}
      <Animated.ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[{ paddingBottom: bottom }, contentContainerStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
        scrollEventThrottle={16}
        onScroll={onScroll}
      >
        <View onLayout={(e) => setHeroHeight(e.nativeEvent.layout.height)}>
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden', minHeight: '100%' }, heroStyle]}>
            <Aurora ring={300} />
          </Animated.View>
          <OnHero.Provider value>
            <Animated.View style={heroContent}>
              {header}
              <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: HERO_CORNER + 22 }}>
                <Rise index={1}>{hero}</Rise>
              </View>
            </Animated.View>
          </OnHero.Provider>
        </View>
        {/* The page slides over the hero as a sheet. */}
        <View style={{ marginTop: -HERO_CORNER, borderTopLeftRadius: HERO_CORNER, borderTopRightRadius: HERO_CORNER, backgroundColor: colors.bg, paddingHorizontal: 20, paddingTop: 22, gap: 16 }}>
          <Stagger from={2}>{children}</Stagger>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {action ? (
        <Text
          variant="caption"
          weight="bold"
          color={colors.primaryText}
          onPress={onAction}
          accessibilityRole="link"
          style={{ backgroundColor: colors.primarySoft, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, overflow: 'hidden' }}
        >
          {action}
        </Text>
      ) : null}
    </View>
  );
}
