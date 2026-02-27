import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  clamp,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { theme } from '../theme';

type Blueprint = {
  id: string;
  title: string;
  detail: string;
};

const CARD_HEIGHT = 140;
const STACK_SPACING = 16;
const VISIBLE_CARDS = 3;

function wrapIndex(index: number, length: number) {
  'worklet';
  const m = index % length;
  return m < 0 ? m + length : m;
}

const BlueprintCard = memo(function BlueprintCard({
  blueprint,
}: {
  blueprint: Blueprint;
}) {
  return (
    <View style={styles.cardInner}>
      <Text style={styles.cardTitle}>{blueprint.title}</Text>
      <Text style={styles.cardDetail}>{blueprint.detail}</Text>
    </View>
  );
});

export function DiagnosticShuffler() {
  const data = useMemo<Blueprint[]>(
    () =>
      Array.from({ length: 10 }).map((_, idx) => ({
        id: `bp-${idx}`,
        title: `Blueprint ${idx + 1}`,
        detail: idx % 2 === 0 ? 'Soil Protocol: Balanced.' : 'Light Map: Partial shade.',
      })),
    []
  );

  const length = data.length;
  const activeIndex = useSharedValue(0);
  const dragY = useSharedValue(0);

  const pan = useMemo(() => {
    return Gesture.Pan()
      .onChange((e) => {
        'worklet';
        dragY.value = e.translationY;
      })
      .onEnd(() => {
        'worklet';
        const threshold = 36;
        const dy = dragY.value;
        dragY.value = withSpring(0, { stiffness: 260, damping: 30 });

        if (dy < -threshold) {
          activeIndex.value = withSpring(activeIndex.value + 1, {
            stiffness: 220,
            damping: 26,
            mass: 0.8,
          });
        } else if (dy > threshold) {
          activeIndex.value = withSpring(activeIndex.value - 1, {
            stiffness: 220,
            damping: 26,
            mass: 0.8,
          });
        }
      });
  }, [activeIndex, dragY]);

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.container}>
        {data.map((bp, i) => (
          <StackedCard
            key={bp.id}
            blueprint={bp}
            i={i}
            length={length}
            activeIndex={activeIndex}
            dragY={dragY}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

function StackedCard({
  blueprint,
  i,
  length,
  activeIndex,
  dragY,
}: {
  blueprint: Blueprint;
  i: number;
  length: number;
  activeIndex: SharedValue<number>;
  dragY: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const ai = activeIndex.value;

    const rawDelta = i - ai;
    const delta = rawDelta - Math.round(rawDelta / length) * length;

    const offsetCards = clamp(delta, -1, VISIBLE_CARDS);

    const y = offsetCards * STACK_SPACING + dragY.value * 0.12;
    const scale = interpolate(
      offsetCards,
      [-1, 0, 1, 2, 3],
      [0.88, 1, 0.96, 0.92, 0.88],
      Extrapolation.CLAMP
    );

    const opacity = interpolate(
      offsetCards,
      [-1, 0, 1, 2, 3],
      [0, 1, 0.7, 0.4, 0.2],
      Extrapolation.CLAMP
    );

    const zIndex = 100 - Math.floor(offsetCards);

    return {
      transform: [{ translateY: y }, { scale }],
      opacity,
      zIndex,
    };
  }, [i, length]);

  return (
    <Animated.View style={[styles.card, style]}>
      <BlueprintCard blueprint={blueprint} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: CARD_HEIGHT + STACK_SPACING * (VISIBLE_CARDS - 1),
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  card: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    marginHorizontal: 24,
    height: CARD_HEIGHT,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardInner: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 18,
    justifyContent: 'space-between',
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.Accent,
  },
  cardTitle: {
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
    fontSize: 18,
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  cardDetail: {
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
    fontSize: 12,
    opacity: 0.65,
    letterSpacing: 0.2,
  },
});
