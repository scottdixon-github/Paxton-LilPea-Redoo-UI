import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '../theme';

interface PlantCareGuidesScreenProps {
  onBack: () => void;
}

interface CareGuide {
  id: string;
  category: string;
  title: string;
  icon: string;
  description: string;
}

const careGuides: CareGuide[] = [
  {
    id: '1',
    category: 'Watering',
    title: 'Watering Best Practices',
    icon: '💧',
    description: 'Learn optimal watering schedules, techniques, and how to identify over/under-watering.'
  },
  {
    id: '2',
    category: 'Fertilizing',
    title: 'Fertilization Guide',
    icon: '🌱',
    description: 'Understand NPK ratios, organic vs synthetic fertilizers, and feeding schedules.'
  },
  {
    id: '3',
    category: 'Pest Control',
    title: 'Pest Management',
    icon: '🐛',
    description: 'Identify common pests, organic control methods, and integrated pest management.'
  },
  {
    id: '4',
    category: 'Disease',
    title: 'Disease Prevention & Treatment',
    icon: '🦠',
    description: 'Recognize plant diseases, fungal infections, and effective treatment strategies.'
  },
  {
    id: '5',
    category: 'Pruning',
    title: 'Pruning Techniques',
    icon: '✂️',
    description: 'Master pruning methods for different plants, timing, and proper tool usage.'
  },
  {
    id: '6',
    category: 'Soil',
    title: 'Soil Health & Amendments',
    icon: '🏔️',
    description: 'Test soil pH, improve soil structure, and choose the right amendments.'
  },
  {
    id: '7',
    category: 'Propagation',
    title: 'Plant Propagation',
    icon: '🌿',
    description: 'Learn seed starting, cuttings, division, and layering techniques.'
  },
  {
    id: '8',
    category: 'Seasonal',
    title: 'Seasonal Care Calendar',
    icon: '📅',
    description: 'Month-by-month gardening tasks for your hardiness zone.'
  }
];

export function PlantCareGuidesScreen({ onBack }: PlantCareGuidesScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGuide, setSelectedGuide] = useState<CareGuide | null>(null);

  const filteredGuides = careGuides.filter(guide =>
    guide.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    guide.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    guide.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleGuidePress = (guide: CareGuide) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedGuide(guide);
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (selectedGuide) {
      setSelectedGuide(null);
    } else {
      onBack();
    }
  };

  if (selectedGuide) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </Pressable>
          <Text style={styles.largeTitle}>{selectedGuide.title}</Text>
        </View>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.guideDetailCard}>
            <Text style={styles.guideIcon}>{selectedGuide.icon}</Text>
            <Text style={styles.guideCategory}>{selectedGuide.category}</Text>
            <Text style={styles.guideDescription}>{selectedGuide.description}</Text>
            
            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>Overview</Text>
              <Text style={styles.sectionText}>
                This comprehensive guide covers everything you need to know about {selectedGuide.category.toLowerCase()}. 
                Follow these expert recommendations to ensure your plants thrive.
              </Text>
            </View>

            <View style={styles.contentSection}>
              <Text style={styles.sectionTitle}>Key Points</Text>
              <View style={styles.bulletPoint}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.bulletText}>Understand the fundamentals and best practices</Text>
              </View>
              <View style={styles.bulletPoint}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.bulletText}>Learn to identify problems early</Text>
              </View>
              <View style={styles.bulletPoint}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.bulletText}>Apply solutions effectively and safely</Text>
              </View>
              <View style={styles.bulletPoint}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.bulletText}>Maintain healthy plants year-round</Text>
              </View>
            </View>

            <View style={styles.tipBox}>
              <Text style={styles.tipTitle}>💡 Pro Tip</Text>
              <Text style={styles.tipText}>
                Always observe your plants regularly. Early detection of issues leads to easier solutions and healthier plants.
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
        <Text style={styles.largeTitle}>Plant Care Guides</Text>
        <Text style={styles.subtitle}>Expert advice for healthy plants</Text>
      </View>

      <View style={styles.searchContainer}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search guides..."
          placeholderTextColor={theme.colors.TextPrimary + '80'}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.guidesGrid}>
          {filteredGuides.map((guide) => (
            <Pressable
              key={guide.id}
              style={styles.guideCard}
              onPress={() => handleGuidePress(guide)}
            >
              <Text style={styles.cardIcon}>{guide.icon}</Text>
              <Text style={styles.cardTitle}>{guide.title}</Text>
              <Text style={styles.cardCategory}>{guide.category}</Text>
              <Text style={styles.cardDescription} numberOfLines={2}>
                {guide.description}
              </Text>
            </Pressable>
          ))}
        </View>

        {filteredGuides.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyText}>No guides found</Text>
            <Text style={styles.emptySubtext}>Try a different search term</Text>
          </View>
        )}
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 140,
  },
  guidesGrid: {
    gap: 12,
  },
  guideCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  cardCategory: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardDescription: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    lineHeight: 20,
  },
  guideDetailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  guideIcon: {
    fontSize: 60,
    textAlign: 'center',
    marginBottom: 16,
  },
  guideCategory: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    textAlign: 'center',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  guideDescription: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  contentSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  sectionText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
    opacity: 0.8,
  },
  bulletPoint: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  bullet: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    marginRight: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
  },
  tipBox: {
    backgroundColor: theme.colors.Accent + '10',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.Accent,
  },
  tipTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  tipText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
    opacity: 0.8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
});
