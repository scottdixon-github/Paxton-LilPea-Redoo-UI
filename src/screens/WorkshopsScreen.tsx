import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  formatDuration,
  formatWorkshopDate,
  formatWorkshopTime,
  getAvailabilityStatus,
  getSkillLevelColor,
  getTypeIcon,
  getUpcomingWorkshops,
  Workshop,
} from '../services/workshopService';
import { theme } from '../theme';

interface WorkshopsScreenProps {
  onBack: () => void;
}

export function WorkshopsScreen({ onBack }: WorkshopsScreenProps) {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'workshop' | 'webinar' | 'class'>('all');
  const [filterByZone, setFilterByZone] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWorkshops();
  }, [filterByZone, filterType]);

  const loadWorkshops = async () => {
    setLoading(true);
    let allWorkshops = await getUpcomingWorkshops(filterByZone);
    
    if (filterType !== 'all') {
      allWorkshops = allWorkshops.filter(w => w.type === filterType);
    }
    
    setWorkshops(allWorkshops);
    setLoading(false);
  };

  const handleWorkshopPress = (workshop: Workshop) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedWorkshop(workshop);
  };

  const handleBackToList = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedWorkshop(null);
  };

  const handleRegister = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // In production, this would open registration flow
    alert('Registration coming soon! This would open the registration form.');
  };

  const handleToggleZoneFilter = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFilterByZone(!filterByZone);
  };

  const handleTypeFilter = (type: typeof filterType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFilterType(type);
  };

  if (selectedWorkshop) {
    const availability = getAvailabilityStatus(selectedWorkshop);
    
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
          <View style={styles.workshopDetail}>
            <View style={styles.workshopDetailHeader}>
              <Text style={styles.workshopDetailIcon}>{getTypeIcon(selectedWorkshop.type)}</Text>
              <View style={styles.workshopDetailMeta}>
                <Text style={styles.workshopType}>{selectedWorkshop.type}</Text>
                <View style={[styles.skillBadge, { backgroundColor: getSkillLevelColor(selectedWorkshop.skillLevel) }]}>
                  <Text style={styles.skillBadgeText}>{selectedWorkshop.skillLevel}</Text>
                </View>
              </View>
            </View>
            
            <Text style={styles.workshopDetailTitle}>{selectedWorkshop.title}</Text>
            <Text style={styles.instructor}>with {selectedWorkshop.instructor}</Text>

            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>📅 Date</Text>
                <Text style={styles.detailValue}>
                  {formatWorkshopDate(selectedWorkshop.date)}
                </Text>
                <Text style={styles.detailSubvalue}>
                  {formatWorkshopTime(selectedWorkshop.date)}
                </Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>⏱️ Duration</Text>
                <Text style={styles.detailValue}>
                  {formatDuration(selectedWorkshop.duration)}
                </Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>📍 Location</Text>
                <Text style={styles.detailValue}>
                  {selectedWorkshop.isOnline ? 'Online' : selectedWorkshop.location}
                </Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>💰 Price</Text>
                <Text style={styles.detailValue}>
                  {selectedWorkshop.price === 0 ? 'Free' : `$${selectedWorkshop.price}`}
                </Text>
              </View>
            </View>

            <View style={[styles.availabilityBanner, { backgroundColor: availability.color }]}>
              <Text style={styles.availabilityText}>{availability.text}</Text>
              <Text style={styles.participantsText}>
                {selectedWorkshop.currentParticipants}/{selectedWorkshop.maxParticipants} registered
              </Text>
            </View>

            <View style={styles.descriptionSection}>
              <Text style={styles.sectionTitle}>About This {selectedWorkshop.type}</Text>
              <Text style={styles.description}>{selectedWorkshop.description}</Text>
            </View>

            <View style={styles.topicsSection}>
              <Text style={styles.sectionTitle}>Topics Covered</Text>
              <View style={styles.topicsList}>
                {selectedWorkshop.topics.map((topic, index) => (
                  <View key={index} style={styles.topicItem}>
                    <Text style={styles.topicBullet}>•</Text>
                    <Text style={styles.topicText}>{topic}</Text>
                  </View>
                ))}
              </View>
            </View>

            {selectedWorkshop.zoneSpecific && (
              <View style={styles.zoneSection}>
                <Text style={styles.sectionTitle}>Recommended Zones</Text>
                <View style={styles.zonesContainer}>
                  {selectedWorkshop.zoneSpecific.map((zone, index) => (
                    <View key={index} style={styles.zoneTag}>
                      <Text style={styles.zoneText}>{zone}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <Pressable
              style={[styles.registerButton, availability.text === 'Full' && styles.registerButtonDisabled]}
              onPress={handleRegister}
              disabled={availability.text === 'Full'}
            >
              <Text style={styles.registerButtonText}>
                {availability.text === 'Full' ? 'Workshop Full' : 'Register Now'}
              </Text>
            </Pressable>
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
        <Text style={styles.largeTitle}>Gardening Workshops</Text>
        <Text style={styles.subtitle}>Learn from expert gardeners in your area</Text>

        <View style={styles.filtersContainer}>
          <Pressable style={styles.zoneFilterButton} onPress={handleToggleZoneFilter}>
            <Text style={styles.filterButtonText}>
              {filterByZone ? '🌍 My Zone' : '🌎 All Zones'}
            </Text>
          </Pressable>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeFilters}>
            <Pressable
              style={[styles.typeFilterButton, filterType === 'all' && styles.typeFilterButtonActive]}
              onPress={() => handleTypeFilter('all')}
            >
              <Text style={[styles.typeFilterText, filterType === 'all' && styles.typeFilterTextActive]}>
                All
              </Text>
            </Pressable>
            <Pressable
              style={[styles.typeFilterButton, filterType === 'workshop' && styles.typeFilterButtonActive]}
              onPress={() => handleTypeFilter('workshop')}
            >
              <Text style={[styles.typeFilterText, filterType === 'workshop' && styles.typeFilterTextActive]}>
                🛠️ Workshops
              </Text>
            </Pressable>
            <Pressable
              style={[styles.typeFilterButton, filterType === 'webinar' && styles.typeFilterButtonActive]}
              onPress={() => handleTypeFilter('webinar')}
            >
              <Text style={[styles.typeFilterText, filterType === 'webinar' && styles.typeFilterTextActive]}>
                💻 Webinars
              </Text>
            </Pressable>
            <Pressable
              style={[styles.typeFilterButton, filterType === 'class' && styles.typeFilterButtonActive]}
              onPress={() => handleTypeFilter('class')}
            >
              <Text style={[styles.typeFilterText, filterType === 'class' && styles.typeFilterTextActive]}>
                📚 Classes
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading workshops...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {workshops.map((workshop) => {
            const availability = getAvailabilityStatus(workshop);
            
            return (
              <Pressable
                key={workshop.id}
                style={styles.workshopCard}
                onPress={() => handleWorkshopPress(workshop)}
              >
                <View style={styles.workshopCardHeader}>
                  <Text style={styles.workshopIcon}>{getTypeIcon(workshop.type)}</Text>
                  <View style={styles.workshopCardMeta}>
                    <Text style={styles.workshopCardType}>{workshop.type}</Text>
                    <View style={[styles.skillBadge, { backgroundColor: getSkillLevelColor(workshop.skillLevel) }]}>
                      <Text style={styles.skillBadgeText}>{workshop.skillLevel}</Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.workshopTitle}>{workshop.title}</Text>
                <Text style={styles.workshopInstructor}>{workshop.instructor}</Text>

                <View style={styles.workshopInfo}>
                  <Text style={styles.workshopInfoText}>
                    📅 {formatWorkshopDate(workshop.date)} at {formatWorkshopTime(workshop.date)}
                  </Text>
                  <Text style={styles.workshopInfoText}>
                    ⏱️ {formatDuration(workshop.duration)}
                  </Text>
                  <Text style={styles.workshopInfoText}>
                    📍 {workshop.isOnline ? 'Online' : workshop.location}
                  </Text>
                </View>

                <View style={styles.workshopFooter}>
                  <Text style={styles.workshopPrice}>
                    {workshop.price === 0 ? 'Free' : `$${workshop.price}`}
                  </Text>
                  <View style={[styles.availabilityTag, { backgroundColor: availability.color }]}>
                    <Text style={styles.availabilityTagText}>{availability.text}</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}

          {workshops.length === 0 && (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📚</Text>
              <Text style={styles.emptyText}>No workshops found</Text>
              <Text style={styles.emptySubtext}>
                {filterByZone
                  ? 'Try showing all zones to see more workshops'
                  : 'Check back soon for new workshops!'}
              </Text>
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
  filtersContainer: {
    gap: 12,
  },
  zoneFilterButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  filterButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  typeFilters: {
    flexDirection: 'row',
  },
  typeFilterButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
  },
  typeFilterButtonActive: {
    backgroundColor: theme.colors.Accent,
  },
  typeFilterText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  typeFilterTextActive: {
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
  workshopCard: {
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
  workshopCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  workshopIcon: {
    fontSize: 24,
  },
  workshopCardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  workshopCardType: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    textTransform: 'capitalize',
  },
  skillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  skillBadgeText: {
    fontSize: 10,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  workshopTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  workshopInstructor: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 12,
  },
  workshopInfo: {
    gap: 4,
    marginBottom: 12,
  },
  workshopInfoText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  workshopFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  workshopPrice: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
  },
  availabilityTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  availabilityTagText: {
    fontSize: 11,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 60,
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
  workshopDetail: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  workshopDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  workshopDetailIcon: {
    fontSize: 40,
  },
  workshopDetailMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  workshopType: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    textTransform: 'capitalize',
  },
  workshopDetailTitle: {
    fontSize: 24,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  instructor: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 20,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  detailItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
  },
  detailLabel: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
  },
  detailSubvalue: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginTop: 2,
  },
  availabilityBanner: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  availabilityText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  participantsText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  descriptionSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
  },
  topicsSection: {
    marginBottom: 20,
  },
  topicsList: {
    gap: 6,
  },
  topicItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  topicBullet: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  topicText: {
    flex: 1,
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  zoneSection: {
    marginBottom: 20,
  },
  zonesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  zoneTag: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: theme.colors.Accent,
  },
  zoneText: {
    fontSize: 12,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
  },
  registerButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  registerButtonDisabled: {
    opacity: 0.5,
  },
  registerButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
});
