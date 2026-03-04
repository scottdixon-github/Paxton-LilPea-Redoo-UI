import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  adjustRemindersForWeather,
  createPlantSpecificReminder,
  getEnhancedReminders,
  getGardenStats,
  snoozeReminder,
  updateEnhancedReminder,
  WeatherAdjustedReminder,
  WeatherAdjustment,
} from '../services/enhancedReminderService';
import { theme } from '../theme';

interface EnhancedRemindersScreenProps {
  onBack: () => void;
}

export function EnhancedRemindersScreen({ onBack }: EnhancedRemindersScreenProps) {
  const [reminders, setReminders] = useState<WeatherAdjustedReminder[]>([]);
  const [gardenStats, setGardenStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [weatherAdjusting, setWeatherAdjusting] = useState(false);
  const [selectedReminder, setSelectedReminder] = useState<WeatherAdjustedReminder | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [enhancedReminders, stats] = await Promise.all([
        getEnhancedReminders(),
        getGardenStats(),
      ]);
      setReminders(enhancedReminders);
      setGardenStats(stats);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWeatherAdjustment = async () => {
    setWeatherAdjusting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const adjusted = await adjustRemindersForWeather();
      setReminders(adjusted);
      
      // Show summary of adjustments
      const adjustments = adjusted.filter(r => r.weatherAdjustment);
      if (adjustments.length > 0) {
        Alert.alert(
          'Weather Adjustments Applied',
          `${adjustments.length} reminders adjusted based on current weather conditions.`
        );
      } else {
        Alert.alert(
          'No Adjustments Needed',
          'Current weather conditions are suitable for all scheduled activities.'
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to adjust reminders for weather');
    } finally {
      setWeatherAdjusting(false);
    }
  };

  const handleSnooze = async (id: string, hours: number) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await snoozeReminder(id, hours);
      await loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to snooze reminder');
    }
  };

  const handleComplete = async (id: string) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await updateEnhancedReminder(id, { completed: true });
      await loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to complete reminder');
    }
  };

  const handlePriorityChange = async (id: string, priority: WeatherAdjustedReminder['priority']) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await updateEnhancedReminder(id, { priority });
      await loadData();
    } catch (error) {
      Alert.alert('Error', 'Failed to update priority');
    }
  };

  const getPriorityColor = (priority: string): string => {
    const colors = {
      urgent: '#F44336',
      high: '#FF9800',
      medium: '#2196F3',
      low: '#9E9E9E',
    };
    return colors[priority as keyof typeof colors] || colors.medium;
  };

  const getWeatherAdjustmentIcon = (adjustment: WeatherAdjustment): string => {
    switch (adjustment.type) {
      case 'postponed': return '⏰';
      case 'advanced': return '⚡';
      case 'cancelled': return '❌';
      case 'modified': return '🔄';
      default: return '🌤️';
    }
  };

  const getReminderIcon = (type: string): string => {
    const icons = {
      watering: '💧',
      fertilizing: '🌿',
      harvesting: '🌾',
      pruning: '✂️',
      pest_check: '🐛',
      planting: '🌱',
    };
    return icons[type as keyof typeof icons] || '📅';
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffHours = Math.floor((date.getTime() - now.getTime()) / (1000 * 60 * 60));
    
    if (diffHours < 0) return 'Overdue';
    if (diffHours < 1) return 'Now';
    if (diffHours < 24) return `In ${diffHours}h`;
    if (diffHours < 48) return 'Tomorrow';
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (selectedReminder) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => setSelectedReminder(null)}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <Text style={styles.detailIcon}>{getReminderIcon(selectedReminder.type)}</Text>
              <Text style={styles.detailTitle}>{selectedReminder.title}</Text>
              <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(selectedReminder.priority) }]}>
                <Text style={styles.priorityText}>{selectedReminder.priority}</Text>
              </View>
            </View>

            <Text style={styles.detailMessage}>{selectedReminder.message}</Text>

            {selectedReminder.plantSpecific && (
              <View style={styles.plantSpecificSection}>
                <Text style={styles.sectionTitle}>🌱 Plant Details</Text>
                <Text style={styles.plantDetail}>Plant: {selectedReminder.plantSpecific.plantName}</Text>
                <Text style={styles.plantDetail}>Type: {selectedReminder.plantSpecific.plantType}</Text>
                <Text style={styles.plantDetail}>Water: {selectedReminder.plantSpecific.waterRequirement}</Text>
                <Text style={styles.plantDetail}>Sun: {selectedReminder.plantSpecific.sunRequirement}</Text>
                <Text style={styles.plantDetail}>Stage: {selectedReminder.plantSpecific.growthStage}</Text>
              </View>
            )}

            {selectedReminder.weatherAdjustment && (
              <View style={styles.weatherSection}>
                <Text style={styles.sectionTitle}>🌤️ Weather Adjustment</Text>
                <View style={styles.adjustmentCard}>
                  <Text style={styles.adjustmentIcon}>
                    {getWeatherAdjustmentIcon(selectedReminder.weatherAdjustment)}
                  </Text>
                  <View style={styles.adjustmentContent}>
                    <Text style={styles.adjustmentType}>{selectedReminder.weatherAdjustment.type}</Text>
                    <Text style={styles.adjustmentReason}>{selectedReminder.weatherAdjustment.reason}</Text>
                    {selectedReminder.weatherAdjustment.newDate && (
                      <Text style={styles.adjustmentDate}>
                        New time: {formatDate(selectedReminder.weatherAdjustment.newDate)}
                      </Text>
                    )}
                    <Text style={styles.adjustmentCondition}>
                      Condition: {selectedReminder.weatherAdjustment.weatherCondition}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>📅 Schedule</Text>
              <Text style={styles.scheduleText}>
                Scheduled: {formatDate(selectedReminder.scheduledDate)}
              </Text>
              {selectedReminder.originalSchedule && (
                <Text style={styles.scheduleText}>
                  Original: {formatDate(selectedReminder.originalSchedule)}
                </Text>
              )}
              {selectedReminder.recurring && (
                <Text style={styles.scheduleText}>Recurring: {selectedReminder.recurring}</Text>
              )}
            </View>

            <View style={styles.actionButtons}>
              <Pressable
                style={[styles.actionButton, styles.completeButton]}
                onPress={() => handleComplete(selectedReminder.id)}
              >
                <Text style={styles.actionButtonText}>✓ Complete</Text>
              </Pressable>
              
              <Pressable
                style={[styles.actionButton, styles.snoozeButton]}
                onPress={() => handleSnooze(selectedReminder.id, 4)}
              >
                <Text style={styles.actionButtonText}>⏰ Snooze 4h</Text>
              </Pressable>
              
              <Pressable
                style={[styles.actionButton, styles.snoozeButton]}
                onPress={() => handleSnooze(selectedReminder.id, 24)}
              >
                <Text style={styles.actionButtonText}>⏰ Snooze 1d</Text>
              </Pressable>
            </View>

            <View style={styles.prioritySection}>
              <Text style={styles.sectionTitle}>🎯 Priority</Text>
              <View style={styles.priorityButtons}>
                {(['urgent', 'high', 'medium', 'low'] as const).map((priority) => (
                  <Pressable
                    key={priority}
                    style={[
                      styles.priorityButton,
                      selectedReminder.priority === priority && styles.priorityButtonActive,
                      { backgroundColor: getPriorityColor(priority) }
                    ]}
                    onPress={() => handlePriorityChange(selectedReminder.id, priority)}
                  >
                    <Text style={styles.priorityButtonText}>{priority}</Text>
                  </Pressable>
                ))}
              </View>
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
        <Text style={styles.largeTitle}>Smart Reminders</Text>
        <Text style={styles.subtitle}>Weather-adjusted plant care schedules</Text>

        <Pressable
          style={[styles.weatherButton, weatherAdjusting && styles.weatherButtonDisabled]}
          onPress={handleWeatherAdjustment}
          disabled={weatherAdjusting}
        >
          <Text style={styles.weatherButtonText}>
            {weatherAdjusting ? '🌤️ Adjusting...' : '🌤️ Adjust for Weather'}
          </Text>
        </Pressable>
      </View>

      {gardenStats && (
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>📊 Garden Overview</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{gardenStats.totalPlants}</Text>
              <Text style={styles.statLabel}>Plants</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{gardenStats.activeReminders}</Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{gardenStats.gardenAge}</Text>
              <Text style={styles.statLabel}>Days Old</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{gardenStats.currentSeason}</Text>
              <Text style={styles.statLabel}>Season</Text>
            </View>
          </View>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading smart reminders...</Text>
        </View>
      ) : (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              📋 Upcoming Tasks ({reminders.filter(r => !r.completed).length})
            </Text>
            
            {reminders
              .filter(r => !r.completed)
              .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
              .map((reminder) => (
                <Pressable
                  key={reminder.id}
                  style={styles.reminderCard}
                  onPress={() => setSelectedReminder(reminder)}
                >
                  <View style={styles.reminderHeader}>
                    <Text style={styles.reminderIcon}>{getReminderIcon(reminder.type)}</Text>
                    <View style={styles.reminderContent}>
                      <Text style={styles.reminderTitle}>{reminder.title}</Text>
                      <Text style={styles.reminderMessage}>{reminder.message}</Text>
                      {reminder.plantSpecific && (
                        <Text style={styles.plantTag}>🌱 {reminder.plantSpecific.plantName}</Text>
                      )}
                    </View>
                    <View style={styles.reminderMeta}>
                      <View style={[styles.priorityIndicator, { backgroundColor: getPriorityColor(reminder.priority) }]} />
                      {reminder.weatherAdjustment && (
                        <Text style={styles.weatherIcon}>
                          {getWeatherAdjustmentIcon(reminder.weatherAdjustment)}
                        </Text>
                      )}
                    </View>
                  </View>
                  
                  <View style={styles.reminderFooter}>
                    <Text style={styles.reminderTime}>{formatDate(reminder.scheduledDate)}</Text>
                    {reminder.recurring && (
                      <Text style={styles.recurringTag}>🔄 {reminder.recurring}</Text>
                    )}
                    {reminder.weatherAdjustment && (
                      <Text style={styles.adjustedTag}>
                        🌤️ {reminder.weatherAdjustment.type}
                      </Text>
                    )}
                  </View>
                </Pressable>
              ))}

            {reminders.filter(r => !r.completed).length === 0 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>📋</Text>
                <Text style={styles.emptyText}>No active reminders</Text>
                <Text style={styles.emptySubtext}>
                  Create plant-specific reminders to get started
                </Text>
              </View>
            )}
          </View>

          {reminders.filter(r => r.completed).length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                ✅ Completed ({reminders.filter(r => r.completed).length})
              </Text>
              {reminders
                .filter(r => r.completed)
                .slice(0, 5)
                .map((reminder) => (
                  <View key={reminder.id} style={[styles.reminderCard, styles.completedCard]}>
                    <View style={styles.reminderHeader}>
                      <Text style={styles.reminderIcon}>{getReminderIcon(reminder.type)}</Text>
                      <View style={styles.reminderContent}>
                        <Text style={styles.reminderTitle}>{reminder.title}</Text>
                        <Text style={styles.reminderMessage}>{reminder.message}</Text>
                      </View>
                    </View>
                    <Text style={styles.completedTime}>
                      Completed {formatDate(reminder.scheduledDate)}
                    </Text>
                  </View>
                ))}
            </View>
          )}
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
  weatherButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  weatherButtonDisabled: {
    opacity: 0.6,
  },
  weatherButtonText: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  statsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statsTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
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
  reminderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  completedCard: {
    opacity: 0.6,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reminderIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  reminderContent: {
    flex: 1,
  },
  reminderTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 4,
  },
  reminderMessage: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 4,
  },
  plantTag: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  reminderMeta: {
    alignItems: 'center',
    gap: 8,
  },
  priorityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  weatherIcon: {
    fontSize: 16,
  },
  reminderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  reminderTime: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  recurringTag: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: '#2196F3',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  adjustedTag: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: '#FF9800',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  completedTime: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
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
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  detailHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  detailIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  detailTitle: {
    fontSize: 24,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  priorityText: {
    fontSize: 12,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  detailMessage: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 24,
  },
  plantSpecificSection: {
    marginBottom: 20,
  },
  plantDetail: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    marginBottom: 4,
  },
  weatherSection: {
    marginBottom: 20,
  },
  adjustmentCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
  },
  adjustmentIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  adjustmentContent: {
    flex: 1,
  },
  adjustmentType: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 4,
    textTransform: 'capitalize',
  },
  adjustmentReason: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    marginBottom: 4,
  },
  adjustmentDate: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    marginBottom: 2,
  },
  adjustmentCondition: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  detailSection: {
    marginBottom: 20,
  },
  scheduleText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    marginBottom: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    minWidth: '45%',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  completeButton: {
    backgroundColor: '#4CAF50',
  },
  snoozeButton: {
    backgroundColor: '#FF9800',
  },
  actionButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  prioritySection: {
    marginBottom: 20,
  },
  priorityButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityButton: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  priorityButtonActive: {
    borderWidth: 2,
    borderColor: '#000',
  },
  priorityButtonText: {
    fontSize: 12,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
});
