import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  completeReminder,
  deleteReminder,
  GardenReminder,
  generateZoneBasedReminders,
  getReminders,
  getUpcomingReminders,
  requestNotificationPermissions,
  saveReminder,
} from '../services/reminderService';
import { theme } from '../theme';

interface RemindersScreenProps {
  onBack: () => void;
}

export function RemindersScreen({ onBack }: RemindersScreenProps) {
  const [reminders, setReminders] = useState<GardenReminder[]>([]);
  const [upcomingReminders, setUpcomingReminders] = useState<GardenReminder[]>([]);
  const [showNewReminder, setShowNewReminder] = useState(false);
  const [newPlantName, setNewPlantName] = useState('');
  const [loading, setLoading] = useState(true);
  const [hasPermission, setHasPermission] = useState(false);

  useEffect(() => {
    loadReminders();
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    const permission = await requestNotificationPermissions();
    setHasPermission(permission);
  };

  const loadReminders = async () => {
    setLoading(true);
    const all = await getReminders();
    const upcoming = await getUpcomingReminders(7);
    setReminders(all);
    setUpcomingReminders(upcoming);
    setLoading(false);
  };

  const handleComplete = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await completeReminder(id);
    await loadReminders();
  };

  const handleDelete = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await deleteReminder(id);
    await loadReminders();
  };

  const handleGenerateReminders = async () => {
    if (!newPlantName.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const generated = await generateZoneBasedReminders(newPlantName.trim());
    
    for (const reminder of generated) {
      await saveReminder(reminder);
    }
    
    setNewPlantName('');
    setShowNewReminder(false);
    await loadReminders();
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays < 7) return `In ${diffDays} days`;
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  const getReminderIcon = (type: GardenReminder['type']): string => {
    switch (type) {
      case 'planting':
        return '🌱';
      case 'watering':
        return '💧';
      case 'harvesting':
        return '🌾';
      case 'fertilizing':
        return '🌿';
      case 'pruning':
        return '✂️';
      case 'pest_check':
        return '🐛';
      default:
        return '📅';
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.largeTitle}>Garden Reminders</Text>
        <Text style={styles.subtitle}>Personalized planting reminders based on your zone</Text>

        {!hasPermission && (
          <View style={styles.permissionBanner}>
            <Text style={styles.permissionText}>
              📱 Enable notifications to receive timely reminders
            </Text>
          </View>
        )}

        <Pressable
          style={styles.addButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowNewReminder(!showNewReminder);
          }}
        >
          <Text style={styles.addButtonText}>
            {showNewReminder ? '✕ Cancel' : '+ Add Zone-Based Reminders'}
          </Text>
        </Pressable>

        {showNewReminder && (
          <View style={styles.newReminderForm}>
            <Text style={styles.formLabel}>Plant Name</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., Tomatoes, Basil, Lettuce"
              placeholderTextColor="rgba(0,0,0,0.3)"
              value={newPlantName}
              onChangeText={setNewPlantName}
            />
            <Text style={styles.formHint}>
              We'll create personalized planting and care reminders based on your hardiness zone
            </Text>
            <Pressable
              style={[styles.generateButton, !newPlantName.trim() && styles.generateButtonDisabled]}
              onPress={handleGenerateReminders}
              disabled={!newPlantName.trim()}
            >
              <Text style={styles.generateButtonText}>Generate Reminders</Text>
            </Pressable>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading reminders...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {upcomingReminders.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📅 Upcoming (Next 7 Days)</Text>
              {upcomingReminders.map((reminder) => (
                <View key={reminder.id} style={styles.reminderCard}>
                  <View style={styles.reminderHeader}>
                    <Text style={styles.reminderIcon}>{getReminderIcon(reminder.type)}</Text>
                    <View style={styles.reminderContent}>
                      <Text style={styles.reminderTitle}>{reminder.title}</Text>
                      <Text style={styles.reminderMessage}>{reminder.message}</Text>
                      <View style={styles.reminderMeta}>
                        <Text style={styles.reminderDate}>{formatDate(reminder.scheduledDate)}</Text>
                        {reminder.zoneSpecific && (
                          <View style={styles.zoneBadge}>
                            <Text style={styles.zoneBadgeText}>Zone-specific</Text>
                          </View>
                        )}
                        {reminder.recurring && (
                          <View style={styles.recurringBadge}>
                            <Text style={styles.recurringBadgeText}>{reminder.recurring}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                  <View style={styles.reminderActions}>
                    <Pressable
                      style={styles.actionButton}
                      onPress={() => handleComplete(reminder.id)}
                    >
                      <Text style={styles.actionButtonText}>✓ Complete</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.actionButton, styles.deleteButton]}
                      onPress={() => handleDelete(reminder.id)}
                    >
                      <Text style={[styles.actionButtonText, styles.deleteButtonText]}>✕ Delete</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {upcomingReminders.length > 0 ? '📋 All Reminders' : '📋 Your Reminders'}
            </Text>
            {reminders.filter(r => !r.completed).length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>🌱</Text>
                <Text style={styles.emptyText}>No active reminders</Text>
                <Text style={styles.emptySubtext}>
                  Add zone-based reminders to get personalized planting schedules
                </Text>
              </View>
            ) : (
              reminders
                .filter(r => !r.completed)
                .map((reminder) => (
                  <View key={reminder.id} style={styles.reminderCard}>
                    <View style={styles.reminderHeader}>
                      <Text style={styles.reminderIcon}>{getReminderIcon(reminder.type)}</Text>
                      <View style={styles.reminderContent}>
                        <Text style={styles.reminderTitle}>{reminder.title}</Text>
                        <Text style={styles.reminderMessage}>{reminder.message}</Text>
                        <View style={styles.reminderMeta}>
                          <Text style={styles.reminderDate}>{formatDate(reminder.scheduledDate)}</Text>
                          {reminder.zoneSpecific && (
                            <View style={styles.zoneBadge}>
                              <Text style={styles.zoneBadgeText}>Zone-specific</Text>
                            </View>
                          )}
                          {reminder.recurring && (
                            <View style={styles.recurringBadge}>
                              <Text style={styles.recurringBadgeText}>{reminder.recurring}</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    </View>
                    <View style={styles.reminderActions}>
                      <Pressable
                        style={styles.actionButton}
                        onPress={() => handleComplete(reminder.id)}
                      >
                        <Text style={styles.actionButtonText}>✓ Complete</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.actionButton, styles.deleteButton]}
                        onPress={() => handleDelete(reminder.id)}
                      >
                        <Text style={[styles.actionButtonText, styles.deleteButtonText]}>✕ Delete</Text>
                      </Pressable>
                    </View>
                  </View>
                ))
            )}
          </View>

          {reminders.filter(r => r.completed).length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>✓ Completed</Text>
              {reminders
                .filter(r => r.completed)
                .map((reminder) => (
                  <View key={reminder.id} style={[styles.reminderCard, styles.completedCard]}>
                    <View style={styles.reminderHeader}>
                      <Text style={styles.reminderIcon}>{getReminderIcon(reminder.type)}</Text>
                      <View style={styles.reminderContent}>
                        <Text style={[styles.reminderTitle, styles.completedText]}>{reminder.title}</Text>
                        <Text style={[styles.reminderMessage, styles.completedText]}>{reminder.message}</Text>
                      </View>
                    </View>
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
  permissionBanner: {
    backgroundColor: '#FF9800',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  permissionText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: '#FFFFFF',
    textAlign: 'center',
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
  newReminderForm: {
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
    marginBottom: 8,
  },
  formHint: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 12,
  },
  generateButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  generateButtonDisabled: {
    opacity: 0.5,
  },
  generateButtonText: {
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
    marginBottom: 12,
    gap: 12,
  },
  reminderIcon: {
    fontSize: 32,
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
    lineHeight: 20,
    marginBottom: 8,
  },
  reminderMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  reminderDate: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  zoneBadge: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  zoneBadgeText: {
    fontSize: 10,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  recurringBadge: {
    backgroundColor: '#2196F3',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  recurringBadgeText: {
    fontSize: 10,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  reminderActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
  },
  deleteButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#F44336',
  },
  actionButtonText: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  deleteButtonText: {
    color: '#F44336',
  },
  completedText: {
    textDecorationLine: 'line-through',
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
