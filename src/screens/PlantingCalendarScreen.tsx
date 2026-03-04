import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  formatPlantingDate,
  generateCropRotationPlan,
  generateZoneBasedCalendar,
  getCropFamily,
  getCropRotationAdvice,
  getPlantingCalendar,
  getUpcomingPlantings,
  PlantingCalendarEntry,
  savePlantingCalendarEntry,
  updatePlantingCalendarEntry,
} from '../services/plantingCalendarService';
import { theme } from '../theme';

interface PlantingCalendarScreenProps {
  onBack: () => void;
}

export function PlantingCalendarScreen({ onBack }: PlantingCalendarScreenProps) {
  const [calendar, setCalendar] = useState<PlantingCalendarEntry[]>([]);
  const [upcomingPlantings, setUpcomingPlantings] = useState<PlantingCalendarEntry[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<PlantingCalendarEntry | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPlantName, setNewPlantName] = useState('');
  const [bedName, setBedName] = useState('');
  const [previousCrops, setPreviousCrops] = useState('');
  const [rotationSuggestions, setRotationSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCalendar();
  }, []);

  const loadCalendar = async () => {
    setLoading(true);
    const allEntries = await getPlantingCalendar();
    const upcoming = await getUpcomingPlantings(30);
    setCalendar(allEntries);
    setUpcomingPlantings(upcoming);
    setLoading(false);
  };

  const handleAddPlanting = async () => {
    if (!newPlantName.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const entry = await generateZoneBasedCalendar(newPlantName.trim());
    
    if (entry) {
      await savePlantingCalendarEntry(entry);
      setNewPlantName('');
      setShowAddForm(false);
      await loadCalendar();
    }
  };

  const handleGetRotationSuggestions = async () => {
    if (!bedName.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const crops = previousCrops.split(',').map(c => c.trim()).filter(c => c);
    const suggestions = await generateCropRotationPlan(bedName.trim(), crops);
    setRotationSuggestions(suggestions);
  };

  const handleEntryPress = (entry: PlantingCalendarEntry) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedEntry(entry);
  };

  const handleBackToList = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedEntry(null);
  };

  const handleUpdateStatus = async (id: string, status: PlantingCalendarEntry['status']) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await updatePlantingCalendarEntry(id, { status });
    await loadCalendar();
    if (selectedEntry?.id === id) {
      setSelectedEntry({ ...selectedEntry, status });
    }
  };

  const getFamilyColor = (family: string): string => {
    const colors: { [key: string]: string } = {
      nightshade: '#E91E63',
      brassica: '#4CAF50',
      legume: '#2196F3',
      cucurbit: '#FF9800',
      allium: '#9C27B0',
      root: '#795548',
      leafy: '#8BC34A',
      other: '#9E9E9E',
    };
    return colors[family] || colors.other;
  };

  const getStatusColor = (status: string): string => {
    const colors: { [key: string]: string } = {
      planned: '#2196F3',
      planted: '#FF9800',
      growing: '#4CAF50',
      harvested: '#9E9E9E',
    };
    return colors[status] || colors.planned;
  };

  if (selectedEntry) {
    const familyColor = getFamilyColor(selectedEntry.cropFamily);
    const rotationAdvice = getCropRotationAdvice(selectedEntry.plantName, []);
    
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
              <Text style={styles.detailTitle}>{selectedEntry.plantName}</Text>
              {selectedEntry.variety && (
                <Text style={styles.detailVariety}>{selectedEntry.variety}</Text>
              )}
              <View style={styles.badges}>
                <View style={[styles.familyBadge, { backgroundColor: familyColor }]}>
                  <Text style={styles.badgeText}>{selectedEntry.cropFamily} family</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedEntry.status) }]}>
                  <Text style={styles.badgeText}>{selectedEntry.status}</Text>
                </View>
              </View>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.sectionLabel}>📅 Planting Window</Text>
              <Text style={styles.sectionText}>
                {formatPlantingDate(selectedEntry.plantingWindow.start)} - {formatPlantingDate(selectedEntry.plantingWindow.end)}
              </Text>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.sectionLabel}>🌾 Harvest Window</Text>
              <Text style={styles.sectionText}>
                {formatPlantingDate(selectedEntry.harvestWindow.start)} - {formatPlantingDate(selectedEntry.harvestWindow.end)}
              </Text>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.sectionLabel}>🌱 Companion Plants</Text>
              <View style={styles.companionList}>
                {selectedEntry.companionPlants.map((plant, index) => (
                  <View key={index} style={styles.companionTag}>
                    <Text style={styles.companionText}>✓ {plant}</Text>
                  </View>
                ))}
              </View>
            </View>

            {selectedEntry.avoidPlanting.length > 0 && (
              <View style={styles.detailSection}>
                <Text style={styles.sectionLabel}>⚠️ Avoid Planting With</Text>
                <View style={styles.companionList}>
                  {selectedEntry.avoidPlanting.map((plant, index) => (
                    <View key={index} style={[styles.companionTag, styles.avoidTag]}>
                      <Text style={styles.avoidText}>✕ {plant}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.detailSection}>
              <Text style={styles.sectionLabel}>🌍 Soil Preparation</Text>
              <Text style={styles.sectionText}>{selectedEntry.soilPreparation}</Text>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.sectionLabel}>💧 Watering Schedule</Text>
              <Text style={styles.sectionText}>{selectedEntry.wateringSchedule}</Text>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.sectionLabel}>🌿 Fertilizing Schedule</Text>
              <Text style={styles.sectionText}>{selectedEntry.fertilizingSchedule}</Text>
            </View>

            <View style={[styles.rotationAdviceCard, { borderColor: familyColor }]}>
              <Text style={styles.rotationAdviceTitle}>🔄 Crop Rotation Advice</Text>
              <Text style={styles.rotationAdviceText}>{rotationAdvice}</Text>
            </View>

            <View style={styles.statusButtons}>
              <Pressable
                style={[styles.statusButton, selectedEntry.status === 'planned' && styles.statusButtonActive]}
                onPress={() => handleUpdateStatus(selectedEntry.id, 'planned')}
              >
                <Text style={styles.statusButtonText}>Planned</Text>
              </Pressable>
              <Pressable
                style={[styles.statusButton, selectedEntry.status === 'planted' && styles.statusButtonActive]}
                onPress={() => handleUpdateStatus(selectedEntry.id, 'planted')}
              >
                <Text style={styles.statusButtonText}>Planted</Text>
              </Pressable>
              <Pressable
                style={[styles.statusButton, selectedEntry.status === 'growing' && styles.statusButtonActive]}
                onPress={() => handleUpdateStatus(selectedEntry.id, 'growing')}
              >
                <Text style={styles.statusButtonText}>Growing</Text>
              </Pressable>
              <Pressable
                style={[styles.statusButton, selectedEntry.status === 'harvested' && styles.statusButtonActive]}
                onPress={() => handleUpdateStatus(selectedEntry.id, 'harvested')}
              >
                <Text style={styles.statusButtonText}>Harvested</Text>
              </Pressable>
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
        <Text style={styles.largeTitle}>Planting Calendar</Text>
        <Text style={styles.subtitle}>Personalized calendar with crop rotation</Text>

        <Pressable
          style={styles.addButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowAddForm(!showAddForm);
          }}
        >
          <Text style={styles.addButtonText}>
            {showAddForm ? '✕ Cancel' : '+ Add to Calendar'}
          </Text>
        </Pressable>

        {showAddForm && (
          <View style={styles.addForm}>
            <Text style={styles.formLabel}>Plant Name</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., Tomatoes, Lettuce, Carrots"
              placeholderTextColor="rgba(0,0,0,0.3)"
              value={newPlantName}
              onChangeText={setNewPlantName}
            />
            <Pressable
              style={[styles.submitButton, !newPlantName.trim() && styles.submitButtonDisabled]}
              onPress={handleAddPlanting}
              disabled={!newPlantName.trim()}
            >
              <Text style={styles.submitButtonText}>Add to Calendar</Text>
            </Pressable>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading calendar...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {upcomingPlantings.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📅 Upcoming Plantings (Next 30 Days)</Text>
              {upcomingPlantings.map((entry) => {
                const familyColor = getFamilyColor(entry.cropFamily);
                return (
                  <Pressable
                    key={entry.id}
                    style={styles.calendarCard}
                    onPress={() => handleEntryPress(entry)}
                  >
                    <View style={[styles.familyIndicator, { backgroundColor: familyColor }]} />
                    <View style={styles.cardContent}>
                      <Text style={styles.cardTitle}>{entry.plantName}</Text>
                      {entry.variety && <Text style={styles.cardVariety}>{entry.variety}</Text>}
                      <Text style={styles.cardDate}>
                        Plant: {formatPlantingDate(entry.plantingWindow.start)}
                      </Text>
                      <View style={styles.cardFooter}>
                        <Text style={styles.cardFamily}>{entry.cropFamily} family</Text>
                        <View style={[styles.miniStatusBadge, { backgroundColor: getStatusColor(entry.status) }]}>
                          <Text style={styles.miniStatusText}>{entry.status}</Text>
                        </View>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🔄 Crop Rotation Planner</Text>
            <View style={styles.rotationForm}>
              <Text style={styles.formLabel}>Garden Bed Name</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g., Bed A, North Garden"
                placeholderTextColor="rgba(0,0,0,0.3)"
                value={bedName}
                onChangeText={setBedName}
              />
              <Text style={styles.formLabel}>Previous Crops (comma-separated)</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g., Tomatoes, Peppers"
                placeholderTextColor="rgba(0,0,0,0.3)"
                value={previousCrops}
                onChangeText={setPreviousCrops}
              />
              <Pressable
                style={[styles.submitButton, !bedName.trim() && styles.submitButtonDisabled]}
                onPress={handleGetRotationSuggestions}
                disabled={!bedName.trim()}
              >
                <Text style={styles.submitButtonText}>Get Rotation Suggestions</Text>
              </Pressable>

              {rotationSuggestions.length > 0 && (
                <View style={styles.suggestionsCard}>
                  <Text style={styles.suggestionsTitle}>Recommended Next Crops:</Text>
                  <View style={styles.suggestionsList}>
                    {rotationSuggestions.map((crop, index) => {
                      const family = getCropFamily(crop);
                      const familyColor = getFamilyColor(family);
                      return (
                        <View key={index} style={[styles.suggestionTag, { borderColor: familyColor }]}>
                          <Text style={styles.suggestionText}>{crop}</Text>
                          <Text style={[styles.suggestionFamily, { color: familyColor }]}>
                            {family}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {upcomingPlantings.length > 0 ? '📋 All Calendar Entries' : '📋 Your Calendar'}
            </Text>
            {calendar.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>📅</Text>
                <Text style={styles.emptyText}>No calendar entries yet</Text>
                <Text style={styles.emptySubtext}>
                  Add plants to create a personalized planting calendar with crop rotation
                </Text>
              </View>
            ) : (
              calendar.map((entry) => {
                const familyColor = getFamilyColor(entry.cropFamily);
                return (
                  <Pressable
                    key={entry.id}
                    style={styles.calendarCard}
                    onPress={() => handleEntryPress(entry)}
                  >
                    <View style={[styles.familyIndicator, { backgroundColor: familyColor }]} />
                    <View style={styles.cardContent}>
                      <Text style={styles.cardTitle}>{entry.plantName}</Text>
                      {entry.variety && <Text style={styles.cardVariety}>{entry.variety}</Text>}
                      <Text style={styles.cardDate}>
                        Plant: {formatPlantingDate(entry.plantingWindow.start)}
                      </Text>
                      <Text style={styles.cardDate}>
                        Harvest: {formatPlantingDate(entry.harvestWindow.start)}
                      </Text>
                      <View style={styles.cardFooter}>
                        <Text style={styles.cardFamily}>{entry.cropFamily} family</Text>
                        <View style={[styles.miniStatusBadge, { backgroundColor: getStatusColor(entry.status) }]}>
                          <Text style={styles.miniStatusText}>{entry.status}</Text>
                        </View>
                      </View>
                    </View>
                  </Pressable>
                );
              })
            )}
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
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 16,
  },
  addButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  addForm: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  formLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  submitButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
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
  calendarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  familyIndicator: {
    width: 6,
  },
  cardContent: {
    flex: 1,
    padding: 16,
  },
  cardTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 2,
  },
  cardVariety: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginBottom: 8,
  },
  cardDate: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  cardFamily: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textTransform: 'capitalize',
  },
  miniStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  miniStatusText: {
    fontSize: 10,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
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
  rotationForm: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  suggestionsCard: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  suggestionsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionTag: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 2,
    padding: 8,
  },
  suggestionText: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 2,
  },
  suggestionFamily: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    textTransform: 'capitalize',
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  detailHeader: {
    marginBottom: 20,
  },
  detailTitle: {
    fontSize: 28,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  detailVariety: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 12,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
  },
  familyBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  detailSection: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 6,
  },
  sectionText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    lineHeight: 20,
  },
  companionList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  companionTag: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  companionText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#4CAF50',
  },
  avoidTag: {
    borderColor: '#F44336',
  },
  avoidText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#F44336',
  },
  rotationAdviceCard: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    borderWidth: 2,
    padding: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  rotationAdviceTitle: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 6,
  },
  rotationAdviceText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 18,
  },
  statusButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusButton: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  statusButtonActive: {
    borderColor: theme.colors.Accent,
    backgroundColor: '#FFFFFF',
  },
  statusButtonText: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textTransform: 'capitalize',
  },
});
