import { useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { theme } from '../theme';

const { width } = Dimensions.get('window');
const SLIDE_WIDTH = width;

export type IntroPhase = 'splash' | 'slides';

type IntroExperienceProps = {
  initialPhase?: IntroPhase;
  onSplashFinished: () => void;
  onComplete: () => void;
};

type Slide = {
  id: string;
  icon: string;
  label: string;
  title: string;
  description: string;
  highlights: string[];
};

export function IntroExperience({ initialPhase = 'splash', onSplashFinished, onComplete }: IntroExperienceProps) {
  const [phase, setPhase] = useState<IntroPhase>(initialPhase);

  if (phase === 'splash') {
    return (
      <SplashLanding
        onContinue={() => {
          setPhase('slides');
          onSplashFinished();
        }}
      />
    );
  }

  return <OnboardingSlides onComplete={onComplete} />;
}

function SplashLanding({ onContinue }: { onContinue: () => void }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.splashContainer,
        {
          paddingTop: insets.top + 48,
          paddingBottom: insets.bottom + 40,
        },
      ]}
    >
      <View style={styles.splashGlow} />
      <Text style={styles.splashKicker}>Lil' Pea welcomes you</Text>
      <Text style={styles.splashTitle}>Paxton and Li'l Pea's Garden</Text>
      <Text style={styles.splashTagline}>Cultivate calm, nourish growth, and plan your garden with confidence.</Text>

      <View style={styles.splashPillsRow}>
        <View style={styles.splashPill}>
          <Text style={styles.splashPillText}>🌱 Smart Beds</Text>
        </View>
        <View style={styles.splashPill}>
          <Text style={styles.splashPillText}>☀️ Seasonal Cues</Text>
        </View>
        <View style={styles.splashPill}>
          <Text style={styles.splashPillText}>🧘 Mindful Prompts</Text>
        </View>
      </View>

      <Pressable style={styles.primaryButton} onPress={onContinue} accessibilityRole="button">
        <Text style={styles.primaryButtonText}>Begin</Text>
      </Pressable>
    </View>
  );
}

function OnboardingSlides({ onComplete }: { onComplete: () => void }) {
  const slides = useMemo<Slide[]>(
    () => [
      {
        id: 'slide-1',
        icon: '🌿',
        label: 'Intentional Layouts',
        title: 'Design raised beds with artistic structure',
        description:
          "Lay out grids, swap plants with tap gestures, and let Lil' Pea suggest perfect companions for every corner.",
        highlights: ['Tap-to-place plants', 'Smart spacing guides'],
      },
      {
        id: 'slide-2',
        icon: '☀️',
        label: 'Seasonal Intelligence',
        title: 'Know exactly what thrives right now',
        description:
          'Weather syncing and hardiness-aware alerts recommend sowing windows, frost warnings, and crop rotations.',
        highlights: ['Live climate cues', 'Frost + harvest alerts'],
      },
      {
        id: 'slide-3',
        icon: '🤖',
        label: 'AI Companion',
        title: 'Chat with Lil’ Pea for plant diagnostics',
        description:
          'Ask questions, get care checklists, and translate Perenual data into easy rituals tailored to your beds.',
        highlights: ['Care checklists', 'Perenual insights'],
      },
      {
        id: 'slide-4',
        icon: '🧘',
        label: 'Mindful Garden Routines',
        title: 'Blend breathwork with gardening motions',
        description:
          'Short grounding prompts pair stretching, watering, and journaling to keep both plants and people vibrant.',
        highlights: ['Mindful timers', 'Journaling sparks'],
      },
      {
        id: 'slide-5',
        icon: '📊',
        label: 'Harvest Storytelling',
        title: 'Track yields, taste notes, and family memories',
        description:
          'Capture harvest photos, note flavor profiles, and export journal entries to celebrate your progress.',
        highlights: ['Photo-friendly logs', 'Shareable reports'],
      },
    ],
    []
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList<Slide>>(null);

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / SLIDE_WIDTH);
    setCurrentIndex(index);
  };

  const goToIndex = (index: number) => {
    flatListRef.current?.scrollToIndex({ index, animated: true });
    setCurrentIndex(index);
  };

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      goToIndex(currentIndex + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const renderSlide: ListRenderItem<Slide> = ({ item }) => (
    <View style={[styles.slide, { width: SLIDE_WIDTH }]}>
      <Text style={styles.slideIcon}>{item.icon}</Text>
      <Text style={styles.slideLabel}>{item.label}</Text>
      <Text style={styles.slideTitle}>{item.title}</Text>
      <Text style={styles.slideDescription}>{item.description}</Text>

      <View style={styles.slideHighlightList}>
        {item.highlights.map((highlight) => (
          <View key={highlight} style={styles.highlightPill}>
            <Text style={styles.highlightText}>{highlight}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.onboardingContainer}>
      <Pressable style={styles.skipButton} onPress={handleSkip} accessibilityRole="button">
        <Text style={styles.skipText}>{currentIndex === slides.length - 1 ? 'Skip' : 'Skip tour'}</Text>
      </Pressable>

      <FlatList
        ref={flatListRef}
        data={slides}
        keyExtractor={(item) => item.id}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        bounces={false}
      />

      <View style={styles.progressRow}>
        {slides.map((slide, index) => (
          <View key={slide.id} style={[styles.progressDot, index === currentIndex && styles.progressDotActive]} />
        ))}
      </View>

      <Pressable
        style={[styles.primaryButton, styles.nextButton]}
        onPress={handleNext}
        accessibilityRole="button"
      >
        <Text style={styles.primaryButtonText}>
          {currentIndex === slides.length - 1 ? 'Launch the Garden' : 'Next'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#F6F0E8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  splashGlow: {
    position: 'absolute',
    width: 360,
    height: 360,
    backgroundColor: '#FFE1C7',
    borderRadius: 360,
    top: '28%',
    opacity: 0.5,
  },
  splashKicker: {
    fontFamily: theme.fonts.telemetry.family,
    fontSize: 16,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: theme.colors.Accent,
    marginBottom: 12,
    textAlign: 'center',
  },
  splashTitle: {
    fontFamily: theme.fonts.headings.family,
    fontSize: 32,
    textAlign: 'center',
    color: theme.colors.TextPrimary,
  },
  splashTagline: {
    fontFamily: theme.fonts.telemetry.family,
    fontSize: 15,
    color: '#4D4D4D',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 22,
  },
  splashPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 28,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  splashPill: {
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  splashPillText: {
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  primaryButton: {
    marginTop: 40,
    backgroundColor: theme.colors.Accent,
    borderRadius: 999,
    paddingHorizontal: 32,
    paddingVertical: 14,
    shadowColor: '#CC5833',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  primaryButtonText: {
    color: '#FFF7F0',
    fontFamily: theme.fonts.headings.family,
    fontSize: 16,
  },
  onboardingContainer: {
    flex: 1,
    paddingTop: 48,
    paddingBottom: 32,
    paddingHorizontal: 20,
    backgroundColor: '#F7F4ED',
  },
  skipButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  skipText: {
    fontFamily: theme.fonts.telemetry.family,
    color: '#6F6B5F',
  },
  slide: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  slideIcon: {
    fontSize: 42,
    marginBottom: 12,
  },
  slideLabel: {
    fontFamily: theme.fonts.telemetry.family,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: theme.colors.Accent,
    marginBottom: 10,
    textAlign: 'center',
  },
  slideTitle: {
    fontFamily: theme.fonts.headings.family,
    fontSize: 28,
    textAlign: 'center',
    color: theme.colors.TextPrimary,
    lineHeight: 34,
    marginBottom: 12,
  },
  slideDescription: {
    fontFamily: theme.fonts.telemetry.family,
    fontSize: 15,
    textAlign: 'center',
    color: '#4A473F',
    lineHeight: 22,
  },
  slideHighlightList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 20,
  },
  highlightPill: {
    borderRadius: 999,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E2DED6',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  highlightText: {
    fontFamily: theme.fonts.telemetry.family,
    fontSize: 13,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
  },
  progressDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#CFC8BC',
  },
  progressDotActive: {
    width: 26,
    backgroundColor: theme.colors.Accent,
  },
  nextButton: {
    marginTop: 24,
    alignSelf: 'center',
  },
});
