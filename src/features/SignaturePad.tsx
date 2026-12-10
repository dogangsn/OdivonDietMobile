import { useMemo, useRef, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Point } from '@/lib/signaturePng';
import { useAppTheme } from '@/theme/theme';
import { Text } from '@/ui';

function toPath(stroke: Point[]): string {
  if (!stroke.length) return '';
  const [first, ...rest] = stroke;
  if (!rest.length) return `M${first.x} ${first.y} l0.1 0.1`;
  return `M${first.x} ${first.y} ` + rest.map((p) => `L${p.x} ${p.y}`).join(' ');
}

/** Finger signature area. Strokes are in pad coordinates; `onChange` gets them with the pad size. */
export function SignaturePad({
  strokes,
  onChange,
  onDrawing,
  height = 180,
}: {
  strokes: Point[][];
  onChange: (strokes: Point[][], size: { width: number; height: number }) => void;
  /** True while a finger is down, so the parent can pause its scrolling. */
  onDrawing?: (drawing: boolean) => void;
  height?: number;
}) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const current = useRef<Point[] | null>(null);
  const [, redraw] = useState(0);
  const latest = useRef({ strokes, width, height, onChange, onDrawing });
  latest.current = { strokes, width, height, onChange, onDrawing };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (e) => {
          latest.current.onDrawing?.(true);
          current.current = [{ x: e.nativeEvent.locationX, y: e.nativeEvent.locationY }];
          redraw((n) => n + 1);
        },
        onPanResponderMove: (e) => {
          const { locationX: x, locationY: y } = e.nativeEvent;
          const { width: w, height: h } = latest.current;
          current.current?.push({ x: Math.max(0, Math.min(w, x)), y: Math.max(0, Math.min(h, y)) });
          redraw((n) => n + 1);
        },
        onPanResponderRelease: () => finish(),
        onPanResponderTerminate: () => finish(),
      }),
    [],
  );

  function finish() {
    const stroke = current.current;
    current.current = null;
    const { strokes: prev, width: w, height: h, onChange: change, onDrawing: drawing } = latest.current;
    drawing?.(false);
    if (stroke?.length) change([...prev, stroke], { width: w, height: h });
  }

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{ height, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, backgroundColor: '#FFFFFF', overflow: 'hidden' }}
      accessibilityLabel="İmza alanı"
      accessibilityHint="Parmağınızla imzanızı çizin"
      {...responder.panHandlers}
    >
      {!strokes.length && !current.current ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Text tone="subtle">Buraya parmağınızla imzalayın</Text>
        </View>
      ) : null}
      <View pointerEvents="none" style={{ position: 'absolute', left: 24, right: 24, bottom: 36, height: 1, backgroundColor: '#E2E8F0' }} />
      <Svg width="100%" height={height} pointerEvents="none">
        {[...strokes, ...(current.current ? [current.current] : [])].map((s, i) => (
          <Path key={i} d={toPath(s)} stroke="#0F172A" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        ))}
      </Svg>
    </View>
  );
}
