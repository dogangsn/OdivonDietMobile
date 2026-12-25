import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Platform, Pressable as RNPressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(RNPressable);

export interface ScalePressableProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  scaleTo?: number;
  haptic?: boolean;
}

/** Pressable that shrinks while pressed, springs back and gives light haptic feedback. */
export function ScalePressable({ style, children, scaleTo = 0.95, haptic = true, onPress, ...rest }: ScalePressableProps) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      onPressIn={() => scale.set(withSpring(scaleTo, { damping: 24, stiffness: 500, mass: 1 }))}
      onPressOut={() => scale.set(withSpring(1, { damping: 13, stiffness: 260, mass: 1 }))}
      onPress={(event) => {
        if (haptic && Platform.OS !== 'web') Haptics.selectionAsync().catch(() => undefined);
        onPress?.(event);
      }}
      style={[style, animated]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
