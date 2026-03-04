import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { gamificationService, Badge, Achievement, Challenge, LeaderboardEntry } from '../services/gamificationService';
import { theme } from '../theme';

interface GamificationScreenProps {
  onBack: () => void;
}

export function GamificationScreen({ onBack }: GamificationScreenProps) {
  const [profile, setProfile] = useState<any>(null);
  const [activeChallenges, setActiveChallenges] = useState<Challenge[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [selectedTab, setSelectedTab] = useState<'profile' | 'challenges' | 'leaderboard'>('profile');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [userProfile, challenges, leaderboardData] = await Promise.all([
        gamificationService.initializeProfile(),
        gamificationService.getActiveChallenges(),
        gamificationService.getLeaderboard(),
      ]);
      
      setProfile(userProfile);
      setActiveChallenges(challenges);
      setLeaderboard(leaderboardData);
    } catch (error) {
      console.error('Failed to load gamification data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRarityColor = (rarity: string): string => {
    const colors = {
      common: '#9E9E9E',
      rare: '#2196F3',
      epic: '#9C27B0',
      legendary: '#FF9800',
    };
    return colors[rarity as keyof typeof colors] || colors.common;
  };

  const getProgressPercentage = (current: number, max: number): number => {
    return Math.min(100, (current / max) * 100);
  };

  const getLevelProgress = (experience: number, nextLevelExp: number): number => {
    const currentLevelData = LEVEL_THRESHOLDS.find(t => t.level === profile.level);
    const nextLevelData = LEVEL_THRESHOLDS.find(t => t.level === profile.level + 1);
    
    if (!currentLevelData || !nextLevelData) return 0;
    
    const levelExp = experience - currentLevelData.experience;
    const expNeeded = nextLevelData.experience - currentLevelData.experience;
    
    return Math.min(100, (levelExp / expNeeded) * 100);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={onBack}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>🎮 Garden Achievements</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading achievements...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>🎮 Garden Achievements</Text>
        <Text style={styles.subtitle}>Level up your gardening skills!</Text>
      </View>

      <View style={styles.tabContainer}>
        {(['profile', 'challenges', 'leaderboard'] as const).map((tab) => (
          <Pressable
            key={tab}
            style={[
              styles.tabButton,
              selectedTab === tab && styles.tabButtonActive
            ]}
            onPress={() => setSelectedTab(tab)}
          >
            <Text style={[
              styles.tabButtonText,
              selectedTab === tab && styles.tabButtonTextActive
            ]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {selectedTab === 'profile' && profile && (
          <View style={styles.profileSection}>
            <View style={styles.levelCard}>
              <View style={styles.levelHeader}>
                <View>
                  <Text style={styles.levelText}>Level {profile.level}</Text>
                  <Text style={styles.titleText}>{profile.title}</Text>
                </View>
                <View style={styles.levelIcon}>
                  <Text style={styles.levelIconText}>🌟</Text>
                </View>
              </View>
              
              <View style={styles.experienceBar}>
                <Text style={styles.experienceText}>
                  {profile.experience} / {getNextLevelExp(profile.level)} XP
                </Text>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill,
                      { width: `${getLevelProgress(profile.totalExperience, getNextLevelExp(profile.level))}%` }
                    ]} 
                  />
                </View>
              </View>
              
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{profile.points}</Text>
                  <Text style={styles.statLabel}>Points</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{profile.currentStreak}</Text>
                  <Text style={styles.statLabel}>Day Streak</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{profile.badges.length}</Text>
                  <Text style={styles.statLabel}>Badges</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{profile.achievements.length}</Text>
                  <Text style={styles.statLabel}>Achievements</Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🏆 Recent Badges</Text>
              {profile.badges.slice(-6).reverse().map((badge: Badge) => (
                <View key={badge.id} style={styles.badgeCard}>
                  <View style={[styles.badgeIcon, { backgroundColor: getRarityColor(badge.rarity) }]}>
                    <Text style={styles.badgeIconText}>{badge.icon}</Text>
                  </View>
                  <View style={styles.badgeContent}>
                    <Text style={styles.badgeName}>{badge.name}</Text>
                    <Text style={styles.badgeDescription}>{badge.description}</Text>
                    <Text style={styles.badgeDate}>
                      Earned {new Date(badge.earnedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={[styles.rarityBadge, { backgroundColor: getRarityColor(badge.rarity) }]}>
                    <Text style={styles.rarityText}>{badge.rarity}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🎯 Recent Achievements</Text>
              {profile.achievements.slice(-5).reverse().map((achievement: Achievement) => (
                <View key={achievement.id} style={styles.achievementCard}>
                  <Text style={styles.achievementIcon}>{achievement.icon}</Text>
                  <View style={styles.achievementContent}>
                    <Text style={styles.achievementName}>{achievement.name}</Text>
                    <Text style={styles.achievementDescription}>{achievement.description}</Text>
                    <Text style={styles.achievementPoints}>+{achievement.points} points</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {selectedTab === 'challenges' && (
          <View style={styles.challengesSection}>
            <Text style={styles.sectionTitle}>🎯 Active Challenges</Text>
            {activeChallenges.map((challenge) => (
              <View key={challenge.id} style={styles.challengeCard}>
                <View style={styles.challengeHeader}>
                  <Text style={styles.challengeIcon}>{challenge.icon}</Text>
                  <View style={styles.challengeInfo}>
                    <Text style={styles.challengeTitle}>{challenge.title}</Text>
                    <Text style={styles.challengeDescription}>{challenge.description}</Text>
                    <View style={styles.challengeMeta}>
                      <Text style={styles.challengeType}>{challenge.type}</Text>
                      <Text style={styles.challengePoints}>+{challenge.points} pts</Text>
                    </View>
                  </View>
                </View>
                
                <View style={styles.challengeProgress}>
                  <Text style={styles.progressText}>
                    Progress: {challenge.progress} / {challenge.maxProgress}
                  </Text>
                  <View style={styles.progressBar}>
                    <View 
                      style={[
                        styles.progressFill,
                        { width: `${getProgressPercentage(challenge.progress, challenge.maxProgress)}%` }
                      ]} 
                    />
                  </View>
                </View>
                
                <View style={styles.requirementsList}>
                  {challenge.requirements.map((req, index) => (
                    <Text key={index} style={styles.requirementText}>
                      • {req.description}
                    </Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {selectedTab === 'leaderboard' && (
          <View style={styles.leaderboardSection}>
            <Text style={styles.sectionTitle}>🏆 Leaderboard</Text>
            {leaderboard.map((entry, index) => (
              <View key={entry.userId} style={styles.leaderboardEntry}>
                <View style={styles.rankContainer}>
                  <Text style={[
                    styles.rankNumber,
                    index < 3 && styles.topRank
                  ]}>
                    #{entry.rank}
                  </Text>
                  {index < 3 && (
                    <Text style={styles.rankMedal}>
                      {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                    </Text>
                  )}
                </View>
                
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>{entry.username}</Text>
                  <Text style={styles.playerLevel}>Level {entry.level}</Text>
                </View>
                
                <View style={styles.playerStats}>
                  <Text style={styles.playerPoints}>{entry.points.toLocaleString()} pts</Text>
                  <Text style={styles.playerBadges}>{entry.badges} badges</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const LEVEL_THRESHOLDS = [
  { level: 1, experience: 0, title: 'Seedling' },
  { level: 2, experience: 100, title: 'Sprout' },
  { level: 3, experience: 250, title: 'Sapling' },
  { level: 4, experience: 500, title: 'Plant' },
  { level: 5, experience: 1000, title: 'Gardener' },
  { level: 6, experience: 2000, title: 'Expert Gardener' },
  { level: 7, experience: 4000, title: 'Master Gardener' },
  { level: 8, experience: 8000, title: 'Horticulturist' },
  { level: 9, experience: 16000, title: 'Botanist' },
  { level: 10, experience: 32000, title: 'Garden Legend' },
];

function getNextLevelExp(currentLevel: number): number {
  const nextLevel = LEVEL_THRESHOLDS.find(t => t.level === currentLevel + 1);
  return nextLevel ? nextLevel.experience : 999999;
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
  title: {
    fontSize: 28,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  tabButtonActive: {
    backgroundColor: theme.colors.Accent,
  },
  tabButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
  },
  tabButtonTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  profileSection: {
    flex: 1,
  },
  levelCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  levelText: {
    fontSize: 32,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
    fontWeight: 'bold',
  },
  titleText: {
    fontSize: 18,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
  },
  levelIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.Accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelIconText: {
    fontSize: 24,
  },
  experienceBar: {
    marginBottom: 20,
  },
  experienceText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.Accent,
    borderRadius: 4,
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  badgeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  badgeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  badgeIconText: {
    fontSize: 20,
  },
  badgeContent: {
    flex: 1,
  },
  badgeName: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 2,
  },
  badgeDescription: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 4,
  },
  badgeDate: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  rarityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rarityText: {
    fontSize: 10,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  achievementIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  achievementContent: {
    flex: 1,
  },
  achievementName: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 2,
  },
  achievementDescription: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 4,
  },
  achievementPoints: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    fontWeight: 'bold',
  },
  challengesSection: {
    flex: 1,
  },
  challengeCard: {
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
  challengeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  challengeIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  challengeInfo: {
    flex: 1,
  },
  challengeTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 4,
  },
  challengeDescription: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 8,
  },
  challengeMeta: {
    flexDirection: 'row',
    gap: 12,
  },
  challengeType: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    textTransform: 'capitalize',
  },
  challengePoints: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  challengeProgress: {
    marginBottom: 12,
  },
  progressText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 6,
  },
  requirementsList: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.InterfaceBG,
    paddingTop: 12,
  },
  requirementText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 4,
  },
  leaderboardSection: {
    flex: 1,
  },
  leaderboardEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  rankContainer: {
    alignItems: 'center',
    marginRight: 16,
    width: 50,
  },
  rankNumber: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    fontWeight: 'bold',
  },
  topRank: {
    color: theme.colors.Accent,
  },
  rankMedal: {
    fontSize: 20,
    marginTop: 4,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 2,
  },
  playerLevel: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  playerStats: {
    alignItems: 'flex-end',
  },
  playerPoints: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  playerBadges: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
});
