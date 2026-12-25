import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { interpolate, interpolateColor, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Ellipse } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { useSession } from '@/auth/session';
import { useWelcome } from '@/features/welcome';
import { palette } from '@/theme/tokens';
import { CountUp, Icon, Pop, ProgressRing, Rise, ScalePressable, Text, Water } from '@/ui';

const PAGES = [
  { back: palette.violet, ink: '#FFFFFF', title: 'Planınız hep cebinizde', body: 'Bugün ne yiyeceğinizi, saatini ve porsiyonunu tek bakışta görün.' },
  { back: palette.lime, ink: palette.ink, title: 'Her adımınız sayılır', body: 'Suyunuzu, öğünlerinizi ve kilonuzu birkaç dokunuşla kaydedin.' },
  { back: palette.peach, ink: palette.ink, title: 'Diyetisyeniniz yanınızda', body: 'Mesaj yazın, tabağınızı gönderin, görüntülü görüşün.' },
] as const;
const STEPS = PAGES.map((_, i) => i);
const LAST = PAGES.length - 1;
const CARD = '0px 18px 40px rgba(23, 18, 43, 0.20)';

/** Introduction for the first start. The scene, colours and the big "O" all follow the finger. */
export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const mode = useSession((s) => s.mode);
  const revealed = useWelcome((s) => s.revealed);
  const markSeen = useWelcome((s) => s.markSeen);
  const list = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(0);
  const [page, setPage] = useState(0);
  // A page builds its scene when it is first reached, and keeps it afterwards.
  const [reached, setReached] = useState(0);
  const reach = (at: number) => setReached((r) => Math.max(r, at));
  const onScroll = useAnimatedScrollHandler((e) => {
    x.set(e.contentOffset.x / width);
  });

  useAnimatedReaction(
    () => Math.max(0, Math.min(LAST, Math.round(x.get()))),
    (at, before) => {
      if (at !== before) scheduleOnRN(setPage, at);
    },
  );
  useAnimatedReaction(
    () => Math.max(0, Math.min(LAST, Math.floor(x.get() + 0.65))),
    (at, before) => {
      if (at !== before) scheduleOnRN(reach, at);
    },
  );

  const back = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(x.get(), STEPS, PAGES.map((p) => p.back)) }));
  const ring = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(x.get(), STEPS, [width * 0.3, -width * 0.32, width * 0.12]) }, { translateY: interpolate(x.get(), STEPS, [-30, 40, -10]) }, { rotate: `${-54.8 + x.get() * 150}deg` }, { scale: interpolate(x.get(), STEPS, [1, 1.25, 1.05]) }],
  }));

  if (mode) return <Redirect href="/" />;

  const finish = () => {
    markSeen();
    router.replace('/login');
  };
  const next = () => (page === LAST ? finish() : list.current?.scrollTo({ x: (page + 1) * width, animated: true }));
  const ringSize = width * 1.25;
  const footer = insets.bottom + 116;
  const sceneHeight = Math.min(430, height - insets.top - footer - 260);
  // Short phones get a smaller scene instead of one that runs into the title.
  const fit = Math.min(1, sceneHeight / 335);
  const scenes = [<PlanScene key="plan" />, <TrackScene key="track" />, <TalkScene key="talk" />];
  const dark = page === 0;

  return (
    <Animated.View style={[{ flex: 1, overflow: 'hidden' }, back]}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Animated.View style={[{ position: 'absolute', left: (width - ringSize) / 2, top: insets.top + 60 + sceneHeight / 2 - ringSize / 2, pointerEvents: 'none' }, ring]}>
        <Svg width={ringSize} height={ringSize}>
          <Ellipse cx={ringSize / 2} cy={ringSize / 2} rx={ringSize * 0.4} ry={ringSize * 0.315} stroke="#FFFFFF" strokeOpacity={0.2} strokeWidth={ringSize * 0.17} fill="none" />
        </Svg>
      </Animated.View>

      <Animated.ScrollView
        ref={list}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
      >
        {PAGES.map((p, i) => (
          <View key={p.title} style={{ width, paddingTop: insets.top + 60, paddingBottom: footer }}>
            <View style={{ height: sceneHeight, justifyContent: 'center' }}>
              <Drift x={x} index={i} distance={width * 0.35} style={{ width: Math.min(width, 420), alignSelf: 'center' }}>
                <View style={{ transform: [{ scale: fit }] }}>{revealed && reached >= i ? scenes[i] : null}</View>
              </Drift>
            </View>
            <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 28 }}>
              {revealed ? (
                <Drift x={x} index={i} distance={-width * 0.25}>
                  <Rise index={i === 0 ? 3 : 0} style={{ gap: 12 }}>
                    <Text variant="display" color={p.ink} accessibilityRole="header" maxFontSizeMultiplier={1.1} style={{ fontSize: 44, lineHeight: 48, letterSpacing: -1.4 }}>
                      {p.title}
                    </Text>
                    <Text color={p.ink} maxFontSizeMultiplier={1.2} style={{ fontSize: 17, lineHeight: 25, opacity: 0.86 }}>
                      {p.body}
                    </Text>
                  </Rise>
                </Drift>
              ) : null}
            </View>
          </View>
        ))}
      </Animated.ScrollView>

      {revealed && page < LAST ? (
        <View style={{ position: 'absolute', top: insets.top + 12, right: 16 }}>
          <ScalePressable onPress={finish} accessibilityLabel="Tanıtımı geç" hitSlop={8} style={{ paddingHorizontal: 18, height: 44, justifyContent: 'center' }}>
            <Text variant="bodyStrong" weight="bold" color={PAGES[page]!.ink}>
              Geç
            </Text>
          </ScalePressable>
        </View>
      ) : null}

      <View style={{ position: 'absolute', left: 28, right: 28, bottom: insets.bottom + 28, height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', gap: 7 }} accessible accessibilityLabel={`${page + 1}. sayfa, toplam ${PAGES.length}`}>
          {PAGES.map((p, i) => (
            <Dot key={p.title} x={x} index={i} />
          ))}
        </View>
        {revealed ? (
          <Pop delay={420}>
            <NextButton x={x} last={page === LAST} onPress={next} />
          </Pop>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** Moves its content against the page, for depth, and fades it on the way out. */
function Drift({ x, index, distance, style, children }: { x: SharedValue<number>; index: number; distance: number; style?: object; children: ReactNode }) {
  const animated = useAnimatedStyle(() => {
    const away = index - x.get();
    return { opacity: 1 - Math.min(1, Math.abs(away) * 1.25), transform: [{ translateX: away * distance }, { scale: 1 - Math.min(1, Math.abs(away)) * 0.12 }, { rotate: `${away * 7}deg` }] };
  });
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

function Dot({ x, index }: { x: SharedValue<number>; index: number }) {
  const animated = useAnimatedStyle(() => {
    const on = 1 - Math.min(1, Math.abs(index - x.get()));
    return { width: 9 + on * 25, opacity: 0.35 + on * 0.65, backgroundColor: interpolateColor(x.get(), [0, 0.6, 1], ['#FFFFFF', palette.ink, palette.ink]) };
  });
  return <Animated.View style={[{ height: 9, borderRadius: 5 }, animated]} />;
}

/** Round arrow that stretches into "Başlayalım" on the last page. */
function NextButton({ x, last, onPress }: { x: SharedValue<number>; last: boolean; onPress: () => void }) {
  const shell = useAnimatedStyle(() => ({
    width: interpolate(x.get(), [LAST - 1, LAST], [68, 188], 'clamp'),
    backgroundColor: interpolateColor(x.get(), [0, 0.6, 1], [palette.lime, palette.ink, palette.ink]),
  }));
  const label = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [LAST - 0.4, LAST], [0, 1], 'clamp') }));
  const arrow = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(x.get(), [LAST - 1, LAST], [0, 60], 'clamp') }] }));
  return (
    <ScalePressable onPress={onPress} accessibilityLabel={last ? 'Başlayalım' : 'Sonraki'}>
      <Animated.View style={[{ height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, shell]}>
        <Animated.View style={[{ position: 'absolute', left: 28, width: 110 }, label]}>
          <Text variant="heading" weight="bold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1}>
            Başlayalım
          </Text>
        </Animated.View>
        <Animated.View style={arrow}>
          <ArrowIcon x={x} />
        </Animated.View>
      </Animated.View>
    </ScalePressable>
  );
}

function ArrowIcon({ x }: { x: SharedValue<number> }) {
  const onLime = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [0, 0.5], [1, 0], 'clamp') }));
  const onInk = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [0.3, 0.8], [0, 1], 'clamp') }));
  return (
    <View style={{ width: 26, height: 26 }}>
      <Animated.View style={[StyleSheet.absoluteFill, onLime]}>
        <Icon name="arrow-forward" size={26} color={palette.ink} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, onInk]}>
        <Icon name="arrow-forward" size={26} color={palette.lime} />
      </Animated.View>
    </View>
  );
}

/* The scenes show made-up example data and are hidden from screen readers. */

function Scene({ children }: { children: ReactNode }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ pointerEvents: 'none', paddingHorizontal: 28 }}>
      {children}
    </View>
  );
}

function Panel({ tilt = 0, style, children }: { tilt?: number; style?: object; children: ReactNode }) {
  return <View style={[{ backgroundColor: '#FFFFFF', borderRadius: 28, padding: 18, boxShadow: CARD, transform: [{ rotate: `${tilt}deg` }] }, style]}>{children}</View>;
}

function MealLine({ icon, color, name, detail, index }: { icon: 'cafe' | 'restaurant' | 'moon'; color: string; name: string; detail: string; index: number }) {
  return (
    <Rise index={index} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={21} color={palette.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="heading" color={palette.ink} maxFontSizeMultiplier={1}>
          {name}
        </Text>
        <Text variant="caption" color="#5A5473" numberOfLines={1} maxFontSizeMultiplier={1}>
          {detail}
        </Text>
      </View>
      <Pop delay={500 + index * 160}>
        <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: index < 4 ? palette.violet : '#ECE8F6' }}>
          <Icon name="checkmark" size={17} color={index < 4 ? '#FFFFFF' : '#8E86A8'} />
        </View>
      </Pop>
    </Rise>
  );
}

function PlanScene() {
  return (
    <Scene>
      <Rise index={1} distance={90} style={{ zIndex: 1, alignSelf: 'flex-end', marginBottom: -34, marginRight: -6 }}>
        <View style={{ width: 124, height: 124, borderRadius: 40, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center', boxShadow: CARD, transform: [{ rotate: '8deg' }] }}>
          <ProgressRing value={67} size={92} onNavy />
        </View>
      </Rise>
      <Rise index={0} distance={120}>
        <Panel tilt={-4} style={{ gap: 14, marginRight: 14 }}>
          <Text variant="title" color={palette.ink} maxFontSizeMultiplier={1}>
            Bugün
          </Text>
          <MealLine index={2} icon="cafe" color={palette.peach} name="Kahvaltı" detail="08:00, yumurta ve peynir" />
          <MealLine index={3} icon="restaurant" color={palette.lime} name="Öğle" detail="12:30, ızgara tavuk" />
          <MealLine index={4} icon="moon" color={palette.sky} name="Akşam" detail="19:00, sebze çorbası" />
        </Panel>
      </Rise>
    </Scene>
  );
}

function TrackScene() {
  return (
    <Scene>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <Rise index={0} distance={120} style={{ flex: 1 }}>
          <View style={{ borderRadius: 34, boxShadow: CARD, transform: [{ rotate: '-4deg' }] }}>
            <Water level={0.62} height={270} background="#FFFFFF" style={{ borderRadius: 34 }}>
              <View style={{ padding: 20 }}>
                <Text variant="bodyStrong" color={palette.ink} maxFontSizeMultiplier={1}>
                  Su
                </Text>
                <CountUp value={1.5} format={(v) => `${v.toFixed(1).replace('.', ',')} L`} variant="metric" color={palette.ink} maxFontSizeMultiplier={1} />
              </View>
            </Water>
          </View>
        </Rise>
        <View style={{ flex: 1, gap: 14 }}>
          <Rise index={2} distance={120}>
            <View style={{ borderRadius: 30, backgroundColor: palette.violet, padding: 18, boxShadow: CARD, transform: [{ rotate: '4deg' }] }}>
              <Text variant="bodyStrong" color="#FFFFFF" maxFontSizeMultiplier={1}>
                Kilo
              </Text>
              <CountUp value={4.2} format={(v) => `-${v.toFixed(1).replace('.', ',')}`} variant="metric" color={palette.lime} maxFontSizeMultiplier={1} />
              <Text variant="caption" color="#FFFFFF" maxFontSizeMultiplier={1}>
                8 haftada, kg
              </Text>
            </View>
          </Rise>
          <Rise index={4} distance={120}>
            <Panel tilt={-3} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Pop delay={620}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="checkmark" size={24} color={palette.lime} />
                </View>
              </Pop>
              <Text variant="bodyStrong" color={palette.ink} maxFontSizeMultiplier={1} style={{ flex: 1 }}>
                Öğün tamam
              </Text>
            </Panel>
          </Rise>
        </View>
      </View>
    </Scene>
  );
}

function TalkScene() {
  return (
    <Scene>
      <View style={{ gap: 14 }}>
        <Rise index={0} distance={90}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: palette.ink, borderRadius: 32, padding: 18, boxShadow: CARD, transform: [{ rotate: '-3deg' }] }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: palette.brand, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="person" size={28} color={palette.ink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="heading" color="#FFFFFF" maxFontSizeMultiplier={1}>
                Diyetisyeniniz
              </Text>
              <Text variant="caption" color="rgba(255,255,255,0.78)" maxFontSizeMultiplier={1}>
                Görüşme 5 dakika sonra
              </Text>
            </View>
            <Pop delay={450}>
              <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: palette.lime, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="videocam" size={24} color={palette.ink} />
              </View>
            </Pop>
          </View>
        </Rise>
        <Rise index={5} distance={50} style={{ alignSelf: 'flex-end' }}>
          <View style={{ backgroundColor: palette.violet, borderRadius: 26, borderBottomRightRadius: 8, paddingHorizontal: 18, paddingVertical: 14, boxShadow: CARD }}>
            <Text variant="bodyStrong" color="#FFFFFF" maxFontSizeMultiplier={1}>
              Akşam yoğurt yerine kefir olur mu?
            </Text>
          </View>
        </Rise>
        <Rise index={9} distance={50} style={{ alignSelf: 'flex-start' }}>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 26, borderBottomLeftRadius: 8, paddingHorizontal: 18, paddingVertical: 14, boxShadow: CARD }}>
            <Text variant="bodyStrong" color={palette.ink} maxFontSizeMultiplier={1}>
              Tabii, bir su bardağı yeterli.
            </Text>
          </View>
        </Rise>
      </View>
    </Scene>
  );
}
