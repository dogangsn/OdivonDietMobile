import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';
import { useAppTheme } from '@/theme/theme';
import { Icon, type IconName } from '@/ui/Icon';
import { ScalePressable } from '@/ui/Pressable';
import { Text } from '@/ui/Text';

export type TabMeta = Record<string, { label: string; icon: IconName; active: IconName }>;

/** Bar height without the safe area; screens that pin content above the bar use it. */
export const TAB_BAR_HEIGHT = 64;

/** Docked bottom bar shared by the staff and client apps, with an optional button in the middle. */
export function TabBarBase({ state, navigateToTab, insets, tabs, badges, center }: BottomTabBarProps & { tabs: TabMeta; badges: Record<string, number>; center?: ReactNode }) {
  const { colors } = useAppTheme();
  const routes = state.routes.filter((r) => tabs[r.name]);
  const middle = Math.floor(routes.length / 2);
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
        height: TAB_BAR_HEIGHT + insets.bottom,
        paddingBottom: insets.bottom,
        paddingHorizontal: 8,
        backgroundColor: colors.tabBar,
        borderTopWidth: 1,
        borderTopColor: colors.border,
      }}
    >
      {routes.map((route, i) => {
        const meta = tabs[route.name]!;
        const focused = state.routes[state.index]?.key === route.key;
        const badge = badges[route.name] ?? 0;
        return (
          <Fragment key={route.key}>
            {center && i === middle ? <View style={{ width: 68, alignItems: 'center' }}>{center}</View> : null}
            <ScalePressable
              onPress={() => navigateToTab(route.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={badge ? `${meta.label}, ${badge} yeni` : meta.label}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, height: TAB_BAR_HEIGHT }}
            >
              <View style={{ width: 48, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? colors.primarySoft : 'transparent' }}>
                <Icon name={focused ? meta.active : meta.icon} size={21} color={focused ? colors.primaryText : colors.textSubtle} />
                {badge > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -3,
                      right: 1,
                      minWidth: 18,
                      height: 18,
                      paddingHorizontal: 4,
                      borderRadius: 9,
                      backgroundColor: colors.danger,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 2,
                      borderColor: colors.tabBar,
                    }}
                  >
                    <Text color="#FFF" weight="bold" style={{ fontSize: 10, lineHeight: 12 }}>
                      {badge > 9 ? '9+' : badge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text variant="caption" weight={focused ? 'bold' : 'semibold'} color={focused ? colors.primaryText : colors.textSubtle} style={{ fontSize: 11, lineHeight: 14 }}>
                {meta.label}
              </Text>
            </ScalePressable>
          </Fragment>
        );
      })}
    </View>
  );
}
