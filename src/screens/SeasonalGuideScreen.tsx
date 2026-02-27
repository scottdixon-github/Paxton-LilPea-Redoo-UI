import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getCurrentSeasonRecommendations,
  getPlantingGuideForZone,
  getPlantingWindowDescription,
  SeasonalGuide,
  ZonePlantRecommendation,
} from '../data/seasonalPlantingGuide';
import { getCurrentLocation } from '../services/locationService';
import { getGardens } from '../services/gardenPlannerStorage';
import { theme } from '../theme';

interface SeasonalGuideScreenProps {
  onBack: () => void;
}

export function SeasonalGuideScreen({ onBack }: SeasonalGuideScreenProps) {
  const [zone, setZone] = useState<string | null>(null);
  const [guide, setGuide] = useState<SeasonalGuide | null>(null);
  const [currentRecommendations, setCurrentRecommendations] = useState<ZonePlantRecommendation[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<ZonePlantRecommendation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLocationAndGuide();
  }, []);

  const loadLocationAndGuide = async () => {
    try {
      let hardinessZone: string | null = null;

      // First, try to get hardiness zone from user's garden
      const gardens = await getGardens();
      if (gardens.length > 0 && gardens[0].hardinessZone) {
        hardinessZone = gardens[0].hardinessZone;
        console.log('Using hardiness zone from garden:', hardinessZone);
      } else {
        // Fallback to device location
        const location = await getCurrentLocation();
        if (location?.hardinessZone) {
          hardinessZone = location.hardinessZone;
          console.log('Using hardiness zone from device location:', hardinessZone);
        }
      }

      if (hardinessZone) {
        setZone(hardinessZone);
        const guideData = getPlantingGuideForZone(hardinessZone);
        setGuide(guideData);
        
        if (guideData) {
          const current = getCurrentSeasonRecommendations(hardinessZone);
          setCurrentRecommendations(current);
        }
      }
    } catch (error) {
      console.warn('Failed to load location for seasonal guide:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlantPress = (plant: ZonePlantRecommendation) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPlant(plant);
  };

  const handleBackToList = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPlant(null);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return '#4CAF50';
      case 'moderate':
        return '#FF9800';
      case 'challenging':
        return '#F44336';
      default:
        return theme.colors.TextPrimary;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'vegetable':
        return '🥬';
      case 'herb':
        return '🌿';
      case 'flower':
        return '🌸';
      case 'fruit':
        return '🍓';
      default:
        return '🌱';
    }
  };

  if (selectedPlant && zone) {
    const windowDescription = getPlantingWindowDescription(zone, selectedPlant.plantName);
    
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBackToList}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
          <View style={styles.plantHeader}>
            <Text style={styles.plantIcon}>{getCategoryIcon(selectedPlant.category)}</Text>
            <Text style={styles.largeTitle}>{selectedPlant.commonName}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>📊 {selectedPlant.difficulty}</Text>
            <Text style={styles.metaText}>⏱️ {selectedPlant.daysToMaturity} days</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {windowDescription && (
            <View style={styles.descriptionCard}>
              <Text style={styles.descriptionText}>{windowDescription}</Text>
            </View>
          )}

          {selectedPlant.springPlanting && (
            <View style={styles.seasonCard}>
              <Text style={styles.seasonLabel}>🌱 Spring Planting</Text>
              <Text style={styles.seasonText}>{selectedPlant.springPlanting.description}</Text>
              <Text style={styles.seasonMonths}>
                Months: {new Date(0, selectedPlant.springPlanting.startMonth).toLocaleString('en-US', { month: 'long' })} - {new Date(0, selectedPlant.springPlanting.endMonth).toLocaleString('en-US', { month: 'long' })}
              </Text>
            </View>
          )}

          {selectedPlant.fallPlanting && (
            <View style={styles.seasonCard}>
              <Text style={styles.seasonLabel}>🍂 Fall Planting</Text>
              <Text style={styles.seasonText}>{selectedPlant.fallPlanting.description}</Text>
              <Text style={styles.seasonMonths}>
                Months: {new Date(0, selectedPlant.fallPlanting.startMonth).toLocaleString('en-US', { month: 'long' })} - {new Date(0, selectedPlant.fallPlanting.endMonth).toLocaleString('en-US', { month: 'long' })}
              </Text>
            </View>
          )}

          {selectedPlant.harvestWindow && (
            <View style={styles.seasonCard}>
              <Text style={styles.seasonLabel}>🌾 Harvest Window</Text>
              <Text style={styles.seasonText}>{selectedPlant.harvestWindow.description}</Text>
              <Text style={styles.seasonMonths}>
                Months: {new Date(0, selectedPlant.harvestWindow.startMonth).toLocaleString('en-US', { month: 'long' })} - {new Date(0, selectedPlant.harvestWindow.endMonth).toLocaleString('en-US', { month: 'long' })}
              </Text>
            </View>
          )}

          <View style={styles.notesCard}>
            <Text style={styles.notesLabel}>📝 Growing Notes</Text>
            <Text style={styles.notesText}>{selectedPlant.notes}</Text>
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
        <Text style={styles.largeTitle}>Seasonal Planting Guide</Text>
        {zone && guide && (
          <View style={styles.zoneInfo}>
            <Text style={styles.zoneText}>📍 Zone {zone}</Text>
            <Text style={styles.zoneDetail}>Last frost: {guide.lastFrostDate}</Text>
            <Text style={styles.zoneDetail}>First frost: {guide.firstFrostDate}</Text>
            <Text style={styles.zoneDetail}>{guide.growingSeasonDays} day growing season</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading your zone information...</Text>
        </View>
      ) : !zone || !guide ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📍</Text>
          <Text style={styles.emptyText}>Unable to determine your hardiness zone</Text>
          <Text style={styles.emptySubtext}>Please enable location services to see personalized planting recommendations</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {currentRecommendations.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🌟 Plant Now</Text>
              <Text style={styles.sectionSubtitle}>Perfect timing for these plants in your zone</Text>
              {currentRecommendations.map((plant, index) => (
                <Pressable
                  key={index}
                  style={styles.plantCard}
                  onPress={() => handlePlantPress(plant)}
                >
                  <View style={styles.plantCardHeader}>
                    <Text style={styles.plantCardIcon}>{getCategoryIcon(plant.category)}</Text>
                    <View style={styles.plantCardText}>
                      <Text style={styles.plantCardTitle}>{plant.commonName}</Text>
                      <Text style={styles.plantCardCategory}>{plant.category}</Text>
                    </View>
                    <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(plant.difficulty) }]}>
                      <Text style={styles.difficultyText}>{plant.difficulty}</Text>
                    </View>
                  </View>
                  <Text style={styles.plantCardDays}>⏱️ {plant.daysToMaturity} days to harvest</Text>
                </Pressable>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📅 All Recommendations</Text>
            <Text style={styles.sectionSubtitle}>Complete planting guide for zone {zone}</Text>
            {guide.recommendations.map((plant, index) => (
              <Pressable
                key={index}
                style={styles.plantCard}
                onPress={() => handlePlantPress(plant)}
              >
                <View style={styles.plantCardHeader}>
                  <Text style={styles.plantCardIcon}>{getCategoryIcon(plant.category)}</Text>
                  <View style={styles.plantCardText}>
                    <Text style={styles.plantCardTitle}>{plant.commonName}</Text>
                    <Text style={styles.plantCardCategory}>{plant.category}</Text>
                  </View>
                  <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(plant.difficulty) }]}>
                    <Text style={styles.difficultyText}>{plant.difficulty}</Text>
                  </View>
                </View>
                <Text style={styles.plantCardDays}>⏱️ {plant.daysToMaturity} days to harvest</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      )}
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
    marginBottom: 8,
  },
  plantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  plantIcon: {
    fontSize: 40,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 16,
  },
  metaText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  zoneInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  zoneText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  zoneDetail: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 4,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  emptyContainer: {
    flex: 1,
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 12,
  },
  plantCard: {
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
  plantCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  plantCardIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  plantCardText: {
    flex: 1,
  },
  plantCardTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
  },
  plantCardCategory: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    textTransform: 'capitalize',
  },
  plantCardDays: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  difficultyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    fontSize: 11,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  descriptionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  descriptionText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
  },
  seasonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  seasonLabel: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  seasonText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
    marginBottom: 8,
  },
  seasonMonths: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  notesCard: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: theme.colors.Accent,
  },
  notesLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  notesText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
  },
});
