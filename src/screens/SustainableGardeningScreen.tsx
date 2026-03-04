import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme';

interface SustainableGardeningScreenProps {
  onBack: () => void;
}

interface SustainableTopic {
  id: string;
  title: string;
  icon: string;
  description: string;
  tips: string[];
  impact: string;
}

const sustainableTopics: SustainableTopic[] = [
  {
    id: '1',
    title: 'Composting',
    icon: '♻️',
    description: 'Turn kitchen scraps and yard waste into nutrient-rich soil amendment.',
    tips: [
      'Start with a 50/50 mix of green (nitrogen) and brown (carbon) materials',
      'Keep compost moist but not waterlogged',
      'Turn pile weekly for faster decomposition',
      'Avoid meat, dairy, and diseased plants',
      'Finished compost should smell earthy and look dark'
    ],
    impact: 'Reduces landfill waste by 30% and eliminates need for chemical fertilizers'
  },
  {
    id: '2',
    title: 'Water Conservation',
    icon: '💧',
    description: 'Reduce water usage while maintaining a thriving garden.',
    tips: [
      'Install drip irrigation or soaker hoses',
      'Water early morning to reduce evaporation',
      'Use mulch to retain soil moisture',
      'Collect rainwater in barrels',
      'Choose drought-tolerant native plants',
      'Group plants by water needs'
    ],
    impact: 'Can reduce water usage by up to 50% compared to traditional watering'
  },
  {
    id: '3',
    title: 'Organic Pest Control',
    icon: '🐞',
    description: 'Manage pests naturally without harmful chemicals.',
    tips: [
      'Encourage beneficial insects like ladybugs and lacewings',
      'Use companion planting to deter pests',
      'Apply neem oil or insecticidal soap for infestations',
      'Hand-pick larger pests like caterpillars',
      'Create habitat for pest predators (birds, frogs)',
      'Rotate crops to break pest cycles'
    ],
    impact: 'Protects pollinators and maintains healthy soil ecosystem'
  },
  {
    id: '4',
    title: 'Native Plants',
    icon: '🌺',
    description: 'Support local ecosystems with indigenous plant species.',
    tips: [
      'Research plants native to your region',
      'Native plants require less water and maintenance',
      'Provide food and habitat for local wildlife',
      'Better adapted to local climate and soil',
      'Resist local pests and diseases naturally',
      'Visit native plant nurseries for guidance'
    ],
    impact: 'Supports 4x more wildlife than non-native species'
  },
  {
    id: '5',
    title: 'Pollinator Gardens',
    icon: '🦋',
    description: 'Create habitats that support bees, butterflies, and other pollinators.',
    tips: [
      'Plant diverse flowering species',
      'Ensure blooms throughout growing season',
      'Avoid pesticides and herbicides',
      'Provide water sources with landing spots',
      'Leave some areas "wild" for nesting',
      'Include host plants for butterfly larvae'
    ],
    impact: 'One pollinator garden can support hundreds of beneficial insects'
  },
  {
    id: '6',
    title: 'Soil Health',
    icon: '🏔️',
    description: 'Build living soil that sequesters carbon and supports plant life.',
    tips: [
      'Add organic matter regularly (compost, mulch)',
      'Minimize tilling to preserve soil structure',
      'Use cover crops in off-season',
      'Test soil pH and adjust naturally',
      'Encourage earthworms and soil microbes',
      'Avoid synthetic fertilizers'
    ],
    impact: 'Healthy soil can sequester 1 ton of CO2 per acre annually'
  },
  {
    id: '7',
    title: 'Seed Saving',
    icon: '🌱',
    description: 'Preserve heirloom varieties and reduce dependence on seed companies.',
    tips: [
      'Choose open-pollinated, non-hybrid varieties',
      'Allow plants to fully mature before harvesting seeds',
      'Dry seeds thoroughly before storage',
      'Store in cool, dark, dry location',
      'Label with variety and date',
      'Share seeds with community'
    ],
    impact: 'Preserves genetic diversity and saves money on seeds'
  },
  {
    id: '8',
    title: 'Eco-Friendly Products',
    icon: '🌿',
    description: 'Choose sustainable gardening tools and materials.',
    tips: [
      'Use biodegradable pots and containers',
      'Choose FSC-certified wood products',
      'Opt for manual tools over gas-powered',
      'Repurpose household items as planters',
      'Buy organic, peat-free potting soil',
      'Support local, sustainable nurseries'
    ],
    impact: 'Reduces plastic waste and carbon footprint of gardening'
  }
];

export function SustainableGardeningScreen({ onBack }: SustainableGardeningScreenProps) {
  const [selectedTopic, setSelectedTopic] = useState<SustainableTopic | null>(null);

  const handleTopicPress = (topic: SustainableTopic) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTopic(topic);
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (selectedTopic) {
      setSelectedTopic(null);
    } else {
      onBack();
    }
  };

  if (selectedTopic) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </Pressable>
          <Text style={styles.largeTitle}>{selectedTopic.title}</Text>
        </View>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.detailCard}>
            <Text style={styles.detailIcon}>{selectedTopic.icon}</Text>
            <Text style={styles.detailDescription}>{selectedTopic.description}</Text>

            <View style={styles.impactBox}>
              <Text style={styles.impactTitle}>🌍 Environmental Impact</Text>
              <Text style={styles.impactText}>{selectedTopic.impact}</Text>
            </View>

            <View style={styles.tipsSection}>
              <Text style={styles.tipsTitle}>Practical Tips</Text>
              {selectedTopic.tips.map((tip, index) => (
                <View key={index} style={styles.tipItem}>
                  <Text style={styles.tipNumber}>{index + 1}</Text>
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              ))}
            </View>

            <View style={styles.actionBox}>
              <Text style={styles.actionTitle}>✨ Start Today</Text>
              <Text style={styles.actionText}>
                Every small action counts! Pick one tip to implement this week and build from there.
              </Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>
        <Text style={styles.largeTitle}>Sustainable Gardening</Text>
        <Text style={styles.subtitle}>Eco-friendly practices for a healthier planet</Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.introCard}>
          <Text style={styles.introIcon}>🌍</Text>
          <Text style={styles.introTitle}>Garden with Purpose</Text>
          <Text style={styles.introText}>
            Sustainable gardening practices help protect our environment, support local ecosystems, 
            and create healthier gardens. Explore these eco-friendly approaches to make a positive impact.
          </Text>
        </View>

        <View style={styles.topicsGrid}>
          {sustainableTopics.map((topic) => (
            <Pressable
              key={topic.id}
              style={styles.topicCard}
              onPress={() => handleTopicPress(topic)}
            >
              <Text style={styles.topicIcon}>{topic.icon}</Text>
              <Text style={styles.topicTitle}>{topic.title}</Text>
              <Text style={styles.topicDescription} numberOfLines={2}>
                {topic.description}
              </Text>
              <Text style={styles.learnMore}>Learn more →</Text>
            </Pressable>
          ))}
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  backButton: {
    marginBottom: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
  },
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: theme.fonts.editorialAccent.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 140,
  },
  introCard: {
    backgroundColor: theme.colors.Accent + '15',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.Accent,
  },
  introIcon: {
    fontSize: 48,
    textAlign: 'center',
    marginBottom: 12,
  },
  introTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  introText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    lineHeight: 22,
    opacity: 0.8,
  },
  topicsGrid: {
    gap: 12,
  },
  topicCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  topicIcon: {
    fontSize: 36,
    marginBottom: 12,
  },
  topicTitle: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  topicDescription: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    lineHeight: 20,
    marginBottom: 12,
  },
  learnMore: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  detailIcon: {
    fontSize: 60,
    textAlign: 'center',
    marginBottom: 16,
  },
  detailDescription: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  impactBox: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  impactTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  impactText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
    opacity: 0.8,
  },
  tipsSection: {
    marginBottom: 24,
  },
  tipsTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 16,
  },
  tipItem: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  tipNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.Accent,
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    textAlign: 'center',
    lineHeight: 28,
    marginRight: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
  },
  actionBox: {
    backgroundColor: theme.colors.Accent + '10',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.Accent,
  },
  actionTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
    opacity: 0.8,
  },
});
