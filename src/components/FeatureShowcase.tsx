import { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  clamp,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { theme } from '../theme';

type Feature = {
  id: string;
  icon: string;
  title: string;
  description: string;
};

const CARD_HEIGHT = 200;
const CARD_SPACING = 20;

const FeatureCard = memo(function FeatureCard({ feature }: { feature: Feature }) {
  return (
    <View style={styles.cardInner}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{feature.icon}</Text>
      </View>
      <Text style={styles.cardTitle}>{feature.title}</Text>
      <Text style={styles.cardDescription}>{feature.description}</Text>
    </View>
  );
});

export function FeatureShowcase() {
  const features = useMemo<Feature[]>(
    () => [
      {
        id: 'f1',
        icon: '🌱',
        title: 'Smart Garden Planning',
        description: 'Design your perfect garden with AI-powered plant recommendations and seasonal guidance.',
      },
      {
        id: 'f2',
        icon: '🧘',
        title: 'Mindful Routines',
        description: 'Daily mindfulness practices connected to your garden care for holistic wellness.',
      },
      {
        id: 'f3',
        icon: '📊',
        title: 'Growth Tracking',
        description: 'Monitor soil health, moisture levels, and plant progress with real-time telemetry.',
      },
      {
        id: 'f4',
        icon: '🌿',
        title: 'Nutrient Management',
        description: 'Optimize your garden ecosystem with precision nutrient and water scheduling.',
      },
    ],
    []
  );

  const activeIndex = useSharedValue(0);
  const dragX = useSharedValue(0);

  const pan = useMemo(() => {
    return Gesture.Pan()
      .onChange((e) => {
        'worklet';
        dragX.value = e.translationX;
      })
      .onEnd(() => {
        'worklet';
        const threshold = 60;
        const dx = dragX.value;
        dragX.value = withSpring(0, { stiffness: 300, damping: 30 });

        if (dx < -threshold && activeIndex.value < features.length - 1) {
          activeIndex.value = withSpring(activeIndex.value + 1, {
            stiffness: 260,
            damping: 28,
            mass: 0.8,
          });
        } else if (dx > threshold && activeIndex.value > 0) {
          activeIndex.value = withSpring(activeIndex.value - 1, {
            stiffness: 260,
            damping: 28,
            mass: 0.8,
          });
        }
      });
  }, [activeIndex, dragX, features.length]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Welcome to Paxton and Li'l Pea's Garden</Text>
        <Text style={styles.subheading}>Your mindful gardening companion</Text>
      </View>

      <GestureDetector gesture={pan}>
        <View style={styles.carouselContainer}>
          {features.map((feature, i) => (
            <AnimatedCard
              key={feature.id}
              feature={feature}
              index={i}
              activeIndex={activeIndex}
              dragX={dragX}
              totalCards={features.length}
            />
          ))}
        </View>
      </GestureDetector>

      <ProgressDots activeIndex={activeIndex} total={features.length} />
    </View>
  );
}

function AnimatedCard({
  feature,
  index,
  activeIndex,
  dragX,
  totalCards,
}: {
  feature: Feature;
  index: number;
  activeIndex: SharedValue<number>;
  dragX: SharedValue<number>;
  totalCards: number;
}) {
  const style = useAnimatedStyle(() => {
    const ai = activeIndex.value;
    const offset = index - ai;

    const x = offset * 320 + dragX.value * 0.8;
    const scale = interpolate(
      Math.abs(offset),
      [0, 1, 2],
      [1, 0.9, 0.8],
      Extrapolation.CLAMP
    );

    const opacity = interpolate(
      Math.abs(offset),
      [0, 1, 2],
      [1, 0.5, 0.2],
      Extrapolation.CLAMP
    );

    return {
      transform: [{ translateX: x }, { scale }],
      opacity,
    };
  }, [index]);

  return (
    <Animated.View style={[styles.card, style]}>
      <FeatureCard feature={feature} />
    </Animated.View>
  );
}

function ProgressDots({
  activeIndex,
  total,
}: {
  activeIndex: SharedValue<number>;
  total: number;
}) {
  return (
    <View style={styles.dotsContainer}>
      {Array.from({ length: total }).map((_, i) => (
        <Dot key={i} index={i} activeIndex={activeIndex} />
      ))}
    </View>
  );
}

function Dot({ index, activeIndex }: { index: number; activeIndex: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const isActive = Math.round(activeIndex.value) === index;
    const scale = withSpring(isActive ? 1 : 0.6, { stiffness: 300, damping: 20 });
    const opacity = withSpring(isActive ? 1 : 0.3, { stiffness: 300, damping: 20 });

    return {
      transform: [{ scale }],
      opacity,
    };
  }, [index]);

  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 24,
  },
  header: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  heading: {
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
    fontSize: 24,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subheading: {
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.editorialAccent.family,
    fontSize: 16,
    opacity: 0.7,
  },
  carouselContainer: {
    height: CARD_HEIGHT + 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    position: 'absolute',
    width: 300,
    height: CARD_HEIGHT,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
  cardInner: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  icon: {
    fontSize: 32,
  },
  cardTitle: {
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
    fontSize: 20,
    letterSpacing: -0.4,
    marginBottom: 8,
    textAlign: 'center',
  },
  cardDescription: {
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.7,
    textAlign: 'center',
    letterSpacing: 0.1,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.Accent,
  },
});
