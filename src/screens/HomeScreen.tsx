import * as Haptics from 'expo-haptics';
import { memo, useEffect, useState } from 'react';
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../theme';

const dailyTips = [
  '🌱 Water your plants in the morning for best absorption!',
  '☀️ Most vegetables need 6-8 hours of sunlight daily.',
  '🌿 Companion planting can naturally repel pests.',
  '💧 Check for wilting leaves or yellow edges with dry soil - these signal your plant needs water.',
  '🍂 Mulch helps retain moisture and suppress weeds.',
  '🐛 Ladybugs are your garden\'s best friends - they eat aphids!',
  '🌸 Clipping off dead flowers help the plant produce more blooms.',
  '⚖️ Lift potted plants to check weight - lighter pots mean it\'s time to water.',
  '🌾 Stunted growth or fewer blooms can indicate your plant needs more water.',
];

const features = [
  {
    id: 'f1',
    icon: '🌱',
    title: 'Smart Garden Planning',
    description: 'Design your perfect garden with AI-powered plant recommendations.',
    tab: 'garden', // Navigate to garden tab
  },
  {
    id: 'f2',
    icon: '🧘',
    title: 'Mindful Routines',
    description: 'Daily mindfulness practices connected to your garden care.',
    tab: 'mindful', // Navigate to mindful tab
  },
  {
    id: 'f3',
    icon: '📊',
    title: 'Growth Tracking',
    description: 'Monitor soil health, moisture levels, and plant progress.',
    tab: 'garden', // Navigate to garden tab (future feature)
  },
  {
    id: 'f4',
    icon: '🌿',
    title: 'Nutrient Management',
    description: 'Optimize your garden ecosystem with precision scheduling.',
    tab: 'garden', // Navigate to garden tab (future feature)
  },
];

const FeatureCard = memo(function FeatureCard({
  icon,
  title,
  description,
  onPress,
}: {
  icon: string;
  title: string;
  description: string;
  onPress: () => void;
}) {
  const scaleAnim = new Animated.Value(1);

  const handlePressIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable
        style={styles.cardContent}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{icon}</Text>
        </View>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardDescription}>{description}</Text>
        </View>
        <Text style={styles.cardArrow}>→</Text>
      </Pressable>
    </Animated.View>
  );
});

interface HomeScreenProps {
  onNavigate?: (tab: string) => void;
}

export function HomeScreen({ onNavigate }: HomeScreenProps) {
  const [dailyTip] = useState(() => dailyTips[Math.floor(Math.random() * dailyTips.length)]);
  const fadeAnim = new Animated.Value(0);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleFeaturePress = (tab: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (onNavigate) {
      onNavigate(tab);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.largeTitle}>Paxton and Li'l Pea's Garden</Text>
          <Text style={styles.subtitle}>Your mindful gardening companion</Text>
        </View>

        <View style={styles.heroContainer}>
          <Image
            source={require('../../assets/hero-pea.jpg')}
            style={styles.heroImage}
            resizeMode="contain"
          />
        </View>

        <Animated.View style={[styles.tipCard, { opacity: fadeAnim }]}>
          <Text style={styles.tipLabel}>💡 Daily Tip</Text>
          <Text style={styles.tipText}>{dailyTip}</Text>
        </Animated.View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Features</Text>
          <View style={styles.cardList}>
            {features.map((feature) => (
              <FeatureCard
                key={feature.id}
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
                onPress={() => handleFeaturePress(feature.tab)}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 17,
    fontFamily: theme.fonts.editorialAccent.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  heroContainer: {
    width: '100%',
    height: 180,
    marginBottom: 24,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  section: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  cardList: {
    gap: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  cardContent: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  icon: {
    fontSize: 24,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  cardDescription: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    lineHeight: 18,
  },
  cardArrow: {
    fontSize: 20,
    color: theme.colors.Accent,
    marginLeft: 8,
  },
  tipCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 16,
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tipLabel: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.2,
    marginBottom: 4,
    opacity: 0.9,
  },
  tipText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: '#FFFFFF',
    lineHeight: 20,
  },
});
