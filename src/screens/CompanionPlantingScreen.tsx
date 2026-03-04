import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CompanionPlantingTip,
  generateCompanionPlantingLayout,
  getAllCompanionPlantingTips,
  getCompanionPlantingTips,
  searchCompanionPlants,
} from '../services/companionPlantingService';
import { theme } from '../theme';

interface CompanionPlantingScreenProps {
  onBack: () => void;
}

export function CompanionPlantingScreen({ onBack }: CompanionPlantingScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlant, setSelectedPlant] = useState<CompanionPlantingTip | null>(null);
  const [gardenPlants, setGardenPlants] = useState('');
  const [layoutAnalysis, setLayoutAnalysis] = useState<{ compatible: string[][]; warnings: string[] } | null>(null);

  const allTips = getAllCompanionPlantingTips();
  const displayedTips = searchQuery.trim() 
    ? searchCompanionPlants(searchQuery) 
    : allTips;

  const handlePlantPress = (tip: CompanionPlantingTip) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPlant(tip);
  };

  const handleBackToList = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPlant(null);
  };

  const handleAnalyzeLayout = () => {
    if (!gardenPlants.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const plants = gardenPlants.split(',').map(p => p.trim()).filter(p => p);
    const analysis = generateCompanionPlantingLayout(plants);
    setLayoutAnalysis(analysis);
  };

  const getCategoryIcon = (category: string): string => {
    const icons: { [key: string]: string } = {
      vegetable: '🥬',
      herb: '🌿',
      flower: '🌸',
      fruit: '🍓',
    };
    return icons[category] || '🌱';
  };

  if (selectedPlant) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBackToList}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <Text style={styles.categoryIcon}>{getCategoryIcon(selectedPlant.category)}</Text>
              <Text style={styles.detailTitle}>{selectedPlant.plantName}</Text>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryBadgeText}>{selectedPlant.category}</Text>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>✅ Best Companion Plants</Text>
              {selectedPlant.companions.map((companion, index) => (
                <View key={index} style={styles.companionCard}>
                  <Text style={styles.companionName}>{companion.plant}</Text>
                  <Text style={styles.companionReason}>{companion.reason}</Text>
                  <View style={styles.benefitTag}>
                    <Text style={styles.benefitText}>💡 {companion.benefit}</Text>
                  </View>
                </View>
              ))}
            </View>

            {selectedPlant.antagonists.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>⚠️ Avoid Planting With</Text>
                {selectedPlant.antagonists.map((antagonist, index) => (
                  <View key={index} style={[styles.companionCard, styles.antagonistCard]}>
                    <Text style={styles.antagonistName}>{antagonist.plant}</Text>
                    <Text style={styles.companionReason}>{antagonist.reason}</Text>
                    <View style={[styles.benefitTag, styles.warningTag]}>
                      <Text style={styles.warningText}>⚠️ {antagonist.benefit}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🌟 Benefits</Text>
              {selectedPlant.benefits.map((benefit, index) => (
                <View key={index} style={styles.benefitItem}>
                  <Text style={styles.benefitBullet}>•</Text>
                  <Text style={styles.benefitItemText}>{benefit}</Text>
                </View>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>💡 Planting Tips</Text>
              {selectedPlant.tips.map((tip, index) => (
                <View key={index} style={styles.tipItem}>
                  <Text style={styles.tipNumber}>{index + 1}.</Text>
                  <Text style={styles.tipItemText}>{tip}</Text>
                </View>
              ))}
            </View>
          </View>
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
        <Text style={styles.largeTitle}>Companion Planting</Text>
        <Text style={styles.subtitle}>Maximize space and natural pest control</Text>

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search plants..."
            placeholderTextColor="rgba(0,0,0,0.3)"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🌱 Garden Layout Analyzer</Text>
          <View style={styles.analyzerCard}>
            <Text style={styles.analyzerLabel}>Enter your planned plants (comma-separated)</Text>
            <TextInput
              style={styles.analyzerInput}
              placeholder="e.g., Tomatoes, Basil, Carrots, Onions"
              placeholderTextColor="rgba(0,0,0,0.3)"
              value={gardenPlants}
              onChangeText={setGardenPlants}
              multiline
            />
            <Pressable
              style={[styles.analyzeButton, !gardenPlants.trim() && styles.analyzeButtonDisabled]}
              onPress={handleAnalyzeLayout}
              disabled={!gardenPlants.trim()}
            >
              <Text style={styles.analyzeButtonText}>Analyze Compatibility</Text>
            </Pressable>

            {layoutAnalysis && (
              <View style={styles.analysisResults}>
                {layoutAnalysis.compatible.length > 0 && (
                  <View style={styles.resultSection}>
                    <Text style={styles.resultTitle}>✅ Good Combinations</Text>
                    {layoutAnalysis.compatible.map((pair, index) => (
                      <View key={index} style={styles.pairCard}>
                        <Text style={styles.pairText}>{pair[0]} + {pair[1]}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {layoutAnalysis.warnings.length > 0 && (
                  <View style={styles.resultSection}>
                    <Text style={styles.resultTitle}>⚠️ Warnings</Text>
                    {layoutAnalysis.warnings.map((warning, index) => (
                      <View key={index} style={styles.warningCard}>
                        <Text style={styles.warningCardText}>{warning}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {layoutAnalysis.compatible.length === 0 && layoutAnalysis.warnings.length === 0 && (
                  <View style={styles.noResultsCard}>
                    <Text style={styles.noResultsText}>
                      No specific companion relationships found. Check individual plant guides below.
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {searchQuery.trim() ? `Search Results (${displayedTips.length})` : 'All Plants'}
          </Text>
          {displayedTips.map((tip, index) => (
            <Pressable
              key={index}
              style={styles.plantCard}
              onPress={() => handlePlantPress(tip)}
            >
              <Text style={styles.plantIcon}>{getCategoryIcon(tip.category)}</Text>
              <View style={styles.plantCardContent}>
                <Text style={styles.plantName}>{tip.plantName}</Text>
                <Text style={styles.plantCategory}>{tip.category}</Text>
                <Text style={styles.plantPreview}>
                  {tip.companions.length} companions • {tip.antagonists.length} to avoid
                </Text>
              </View>
              <Text style={styles.cardArrow}>→</Text>
            </Pressable>
          ))}

          {displayedTips.length === 0 && (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyText}>No plants found</Text>
              <Text style={styles.emptySubtext}>Try a different search term</Text>
            </View>
          )}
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
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 16,
  },
  searchContainer: {
    marginBottom: 8,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  plantCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  plantIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  plantCardContent: {
    flex: 1,
  },
  plantName: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 2,
  },
  plantCategory: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    textTransform: 'capitalize',
    marginBottom: 4,
  },
  plantPreview: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  cardArrow: {
    fontSize: 20,
    color: theme.colors.Accent,
    marginLeft: 8,
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  detailHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  categoryIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  detailTitle: {
    fontSize: 28,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  categoryBadge: {
    backgroundColor: theme.colors.Accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  companionCard: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  antagonistCard: {
    borderLeftColor: '#F44336',
  },
  companionName: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 4,
  },
  antagonistName: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#F44336',
    marginBottom: 4,
  },
  companionReason: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    marginBottom: 8,
  },
  benefitTag: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  benefitText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#4CAF50',
  },
  warningTag: {
    backgroundColor: '#FFEBEE',
  },
  warningText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#F44336',
  },
  benefitItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  benefitBullet: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    marginRight: 8,
  },
  benefitItemText: {
    flex: 1,
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
  },
  tipItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  tipNumber: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
    marginRight: 8,
  },
  tipItemText: {
    flex: 1,
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
  },
  analyzerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  analyzerLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  analyzerInput: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    minHeight: 80,
    marginBottom: 12,
    textAlignVertical: 'top',
  },
  analyzeButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  analyzeButtonDisabled: {
    opacity: 0.5,
  },
  analyzeButtonText: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  analysisResults: {
    marginTop: 16,
  },
  resultSection: {
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  pairCard: {
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  pairText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: '#4CAF50',
  },
  warningCard: {
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  warningCardText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: '#F44336',
  },
  noResultsCard: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
  },
  noResultsText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
  },
});
