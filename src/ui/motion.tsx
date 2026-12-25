import { Children, cloneElement, Fragment, isValidElement, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { Text, type AppTextProps } from './Text';

export const SPRING = { damping: 18, stiffness: 170, mass: 0.9 } as const;

/** Fades and springs its content up when it first appears. `index` staggers siblings. */
export function Rise({ index = 0, distance = 26, style, children }: { index?: number; distance?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const shown = useSharedValue(0);
  const offset = useSharedValue(1);
  useEffect(() => {
    const delay = Math.min(index, 9) * 55;
    shown.set(withDelay(delay, withTiming(1, { duration: 260 })));
    offset.set(withDelay(delay, withSpring(0, SPRING)));
    // Only the first position counts: a later reorder must not replay the entrance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const animated = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ translateY: offset.get() * distance }, { scale: 1 - offset.get() * 0.03 }] }));
  return <Animated.View style={[{ gap: 16 }, style, animated]}>{children}</Animated.View>;
}

function flatten(children: ReactNode, prefix = ''): ReactElement[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [];
    const key = `${prefix}${child.key}`;
    return child.type === Fragment ? flatten(child.props.children, `${key}/`) : [cloneElement(child, { key })];
  });
}

/** Wraps every child in a `Rise`, one after the other. */
export function Stagger({ children, from = 0 }: { children: ReactNode; from?: number }) {
  return flatten(children).map((child, i) => (
    <Rise key={child.key} index={from + i}>
      {child}
    </Rise>
  ));
}

/** The number on its way to `value`: from zero at first, then from wherever it stands. */
export function useCountUp(value: number, duration = 900): number {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  useEffect(() => {
    let frame = 0;
    let from: number | null = null;
    const start = Date.now();
    const tick = () => {
      const t = reduced ? 1 : Math.min(1, (Date.now() - start) / duration);
      setShown((current) => {
        from ??= current;
        return t === 1 ? value : from + (value - from) * (1 - (1 - t) ** 4);
      });
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reduced]);
  return shown;
}

/** Text that counts up to a number. Screen readers get the final value. */
export function CountUp({ value, format = (v) => String(Math.round(v)), ...rest }: { value: number; format?: (value: number) => string } & Omit<AppTextProps, 'children'>) {
  const shown = useCountUp(value);
  return (
    <Text accessibilityLabel={format(value)} {...rest} style={[{ fontVariant: ['tabular-nums'] }, rest.style]}>
      {format(shown)}
    </Text>
  );
}

/** Grows from zero with a small overshoot, for ticks and badges. Remount (change `key`) to replay. */
export function Pop({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const scale = useSharedValue(0);
  useEffect(() => {
    scale.set(withDelay(delay, withSpring(1, { damping: 16, stiffness: 240, mass: 1 })));
  }, [scale, delay]);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
