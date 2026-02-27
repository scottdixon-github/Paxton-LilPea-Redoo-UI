import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LocationWeatherScreen } from './LocationWeatherScreen';

import { getLocationSharingEnabled, setLocationSharingEnabled } from '../services/locationPreferences';
import { getMindfulProgress } from '../services/mindfulStorage';
import { theme } from '../theme';

const achievements = [
  { id: '1', icon: '🌱', title: 'First Seed', description: 'Started your garden journey', unlocked: true },
  { id: '2', icon: '🧘', title: 'Mindful Week', description: 'Complete 7 days of mindfulness', unlocked: true },
  { id: '3', icon: '🌿', title: 'Green Thumb', description: 'Grow 5 healthy plants', unlocked: false },
  { id: '4', icon: '🌟', title: 'Garden Master', description: 'Reach level 10', unlocked: false },
];

const settingsItems = [
  { id: 'location', title: 'Location & Weather', icon: '🌤️' },
  { id: '1', title: 'Notifications', icon: '🔔' },
  { id: '2', title: 'Garden Preferences', icon: '⚙️' },
  { id: '3', title: 'Mindfulness Settings', icon: '🧘' },
  { id: '4', title: 'Help & Support', icon: '❓' },
];

const StatCard = ({ icon, value, label }: { icon: string; value: string; label: string }) => {
  const scaleAnim = new Animated.Value(1);

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View style={[styles.statCard, { transform: [{ scale: scaleAnim }] }]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Animated.View>
  );
};

export function ProfileScreen() {
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [mindfulStats, setMindfulStats] = useState({ streak: 0, level: 1, xp: 0 });
  const [showLocationWeather, setShowLocationWeather] = useState(false);

  useEffect(() => {
    loadLocationPreference();
    loadMindfulStats();
  }, []);

  const loadLocationPreference = async () => {
    const enabled = await getLocationSharingEnabled();
    setLocationEnabled(enabled);
  };

  const loadMindfulStats = async () => {
    const progress = await getMindfulProgress();
    setMindfulStats({
      streak: progress.streak,
      level: progress.level,
      xp: progress.xp,
    });
  };

  const handleLocationToggle = async (value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLocationEnabled(value);
    await setLocationSharingEnabled(value);
  };

  const handleSettingPress = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (id === 'location') {
      setShowLocationWeather(true);
    }
  };

  if (showLocationWeather) {
    return <LocationWeatherScreen onBack={() => setShowLocationWeather(false)} />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.largeTitle}>Profile</Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>🌿</Text>
          </View>
          <Text style={styles.userName}>Garden Enthusiast</Text>
          <Text style={styles.userEmail}>gardener@example.com</Text>
        </View>

        <View style={styles.statsContainer}>
          <StatCard icon="🔥" value={mindfulStats.streak.toString()} label="Day Streak" />
          <StatCard icon="⬆️" value={`Level ${mindfulStats.level}`} label="Progress" />
          <StatCard icon="⭐" value={mindfulStats.xp.toString()} label="Total XP" />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Achievements</Text>
          <View style={styles.achievementsList}>
            {achievements.map((achievement) => (
              <Pressable
                key={achievement.id}
                style={[
                  styles.achievementItem,
                  !achievement.unlocked && styles.achievementLocked,
                ]}
                onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
              >
                <Text style={styles.achievementIcon}>{achievement.icon}</Text>
                <View style={styles.achievementText}>
                  <Text style={[
                    styles.achievementTitle,
                    !achievement.unlocked && styles.achievementTitleLocked,
                  ]}>
                    {achievement.title}
                  </Text>
                  <Text style={styles.achievementDescription}>{achievement.description}</Text>
                </View>
                {achievement.unlocked && <Text style={styles.checkmark}>✓</Text>}
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy</Text>
          <View style={styles.settingsList}>
            <View style={styles.settingItem}>
              <Text style={styles.settingIcon}>📍</Text>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Location Sharing</Text>
                <Text style={styles.settingDescription}>
                  Enable location for personalized planting recommendations
                </Text>
              </View>
              <Switch
                value={locationEnabled}
                onValueChange={handleLocationToggle}
                trackColor={{ false: '#E0E0E0', true: theme.colors.Accent }}
                thumbColor="#FFFFFF"
                ios_backgroundColor="#E0E0E0"
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.settingsList}>
            {settingsItems.map((item) => (
              <Pressable
                key={item.id}
                style={styles.settingItem}
                onPress={() => handleSettingPress(item.id)}
              >
                <Text style={styles.settingIcon}>{item.icon}</Text>
                <Text style={styles.settingTitle}>{item.title}</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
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
    paddingBottom: 24,
  },
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
  },
  profileCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 40,
  },
  userName: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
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
  settingsList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  settingIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    lineHeight: 18,
  },
  chevron: {
    fontSize: 24,
    color: theme.colors.TextPrimary,
    opacity: 0.3,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  achievementsList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  achievementLocked: {
    opacity: 0.5,
  },
  achievementIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  achievementText: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  achievementTitleLocked: {
    opacity: 0.7,
  },
  achievementDescription: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  checkmark: {
    fontSize: 20,
    color: theme.colors.Accent,
  },
});
