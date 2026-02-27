import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  GardeningTutorial,
  gardeningTutorials,
  getTutorialById,
} from '../data/gardeningTutorials';
import { theme } from '../theme';

interface TutorialScreenProps {
  onBack: () => void;
}

export function TutorialScreen({ onBack }: TutorialScreenProps) {
  const [selectedTutorial, setSelectedTutorial] = useState<GardeningTutorial | null>(null);
  const [filter, setFilter] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');

  const filteredTutorials =
    filter === 'all'
      ? gardeningTutorials
      : gardeningTutorials.filter((t) => t.difficulty === filter);

  const handleTutorialPress = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const tutorial = getTutorialById(id);
    setSelectedTutorial(tutorial || null);
  };

  const handleBackToList = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTutorial(null);
  };

  if (selectedTutorial) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBackToList}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
          <Text style={styles.largeTitle}>{selectedTutorial.title}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>⏱️ {selectedTutorial.duration}</Text>
            <Text style={styles.metaText}>
              📊 {selectedTutorial.difficulty.charAt(0).toUpperCase() + selectedTutorial.difficulty.slice(1)}
            </Text>
          </View>
          <Text style={styles.description}>{selectedTutorial.description}</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {selectedTutorial.steps.map((step, index) => (
            <View key={index} style={styles.stepCard}>
              <View style={styles.stepHeader}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.stepTitle}>{step.title}</Text>
              </View>
              <Text style={styles.stepDescription}>{step.description}</Text>
              {step.tips && step.tips.length > 0 && (
                <View style={styles.tipsContainer}>
                  <Text style={styles.tipsLabel}>💡 Tips:</Text>
                  {step.tips.map((tip, tipIndex) => (
                    <Text key={tipIndex} style={styles.tipText}>
                      • {tip}
                    </Text>
                  ))}
                </View>
              )}
            </View>
          ))}

          {selectedTutorial.relatedPlants && selectedTutorial.relatedPlants.length > 0 && (
            <View style={styles.relatedSection}>
              <Text style={styles.relatedLabel}>🌱 Works well with:</Text>
              <View style={styles.relatedTags}>
                {selectedTutorial.relatedPlants.map((plant, index) => (
                  <View key={index} style={styles.relatedTag}>
                    <Text style={styles.relatedTagText}>{plant}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.largeTitle}>Gardening Tutorials</Text>
        <Text style={styles.subtitle}>Step-by-step guides for common tasks</Text>
      </View>

      <View style={styles.filterRow}>
        {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((level) => (
          <Pressable
            key={level}
            style={[styles.filterButton, filter === level && styles.filterButtonActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setFilter(level);
            }}
          >
            <Text style={[styles.filterText, filter === level && styles.filterTextActive]}>
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredTutorials.map((tutorial) => (
          <Pressable
            key={tutorial.id}
            style={styles.tutorialCard}
            onPress={() => handleTutorialPress(tutorial.id)}
          >
            <View style={styles.tutorialHeader}>
              <Text style={styles.tutorialTitle}>{tutorial.title}</Text>
              <Text style={styles.tutorialArrow}>→</Text>
            </View>
            <Text style={styles.tutorialDescription}>{tutorial.description}</Text>
            <View style={styles.tutorialMeta}>
              <Text style={styles.tutorialMetaText}>⏱️ {tutorial.duration}</Text>
              <Text style={styles.tutorialMetaText}>
                📊 {tutorial.difficulty.charAt(0).toUpperCase() + tutorial.difficulty.slice(1)}
              </Text>
              <Text style={styles.tutorialMetaText}>{tutorial.steps.length} steps</Text>
            </View>
          </Pressable>
        ))}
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
  backText: {
    fontSize: 17,
    fontFamily: theme.fonts.telemetry.family,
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
  description: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    lineHeight: 22,
    marginTop: 8,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  metaText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 16,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  filterButtonActive: {
    backgroundColor: theme.colors.Accent,
    borderColor: theme.colors.Accent,
  },
  filterText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  tutorialCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  tutorialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tutorialTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    flex: 1,
  },
  tutorialArrow: {
    fontSize: 20,
    color: theme.colors.Accent,
    marginLeft: 8,
  },
  tutorialDescription: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    lineHeight: 20,
    marginBottom: 12,
  },
  tutorialMeta: {
    flexDirection: 'row',
    gap: 12,
  },
  tutorialMetaText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  stepCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.Accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  stepTitle: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    flex: 1,
  },
  stepDescription: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
    marginBottom: 12,
  },
  tipsContainer: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
  },
  tipsLabel: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  tipText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    lineHeight: 20,
    marginBottom: 4,
  },
  relatedSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  relatedLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  relatedTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  relatedTag: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  relatedTagText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
});
