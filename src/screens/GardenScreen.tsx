import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../theme';
import { AIChatScreen } from './AIChatScreen';
import { GardenCamera } from './GardenCamera';
import { JournalScreen } from './JournalScreen';

const quickActions = [
  { id: '1', icon: '💧', label: 'Water', color: '#4A90E2' },
  { id: '2', icon: '🌞', label: 'Light Check', color: '#F5A623' },
  { id: '3', icon: '✂️', label: 'Prune', color: '#7ED321' },
  { id: '4', icon: '🌡️', label: 'Temperature', color: '#BD10E0' },
  { id: '5', icon: '📷', label: 'Photo', color: '#BD10E0' },
];

const QuickActionButton = ({ icon, label, color, onPress }: { icon: string; label: string; color: string; onPress?: () => void }) => {
  const scaleAnim = new Animated.Value(1);

  const handlePressIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    if (onPress) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onPress();
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        style={[styles.quickAction, { backgroundColor: color }]}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
      >
        <Text style={styles.quickActionIcon}>{icon}</Text>
        <Text style={styles.quickActionLabel}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
};

export function GardenScreen() {
  const [showAIChat, setShowAIChat] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [photoAnalysis, setPhotoAnalysis] = useState<{ analysis: any; imageUri: string } | null>(null);

  if (showCamera) {
    return (
      <GardenCamera
        onBack={() => setShowCamera(false)}
        onSendToAI={(analysis, imageUri) => {
          setShowCamera(false);
          setPhotoAnalysis({ analysis, imageUri });
          setShowAIChat(true);
        }}
      />
    );
  }

  if (showAIChat) {
    return <AIChatScreen onBack={() => { setShowAIChat(false); setPhotoAnalysis(null); }} photoAnalysis={photoAnalysis} />;
  }

  if (showJournal) {
    return <JournalScreen onBack={() => setShowJournal(false)} />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.largeTitle}>My Garden</Text>
        </View>

        <View style={styles.section}>
          <Pressable
            style={styles.aiButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowAIChat(true);
            }}
          >
            <View style={styles.aiButtonContent}>
              <View style={styles.aiIconContainer}>
                <Text style={styles.aiIcon}>🤖</Text>
              </View>
              <View style={styles.aiButtonText}>
                <Text style={styles.aiButtonTitle}>AI Garden Assistant</Text>
                <Text style={styles.aiButtonDescription}>
                  Get personalized gardening advice and wellness tips
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </View>
          </Pressable>

          <Pressable
            style={[styles.aiButton, { marginTop: 12 }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowCamera(true);
            }}
          >
            <View style={styles.aiButtonContent}>
              <View style={styles.aiIconContainer}>
                <Text style={styles.aiIcon}>📷</Text>
              </View>
              <View style={styles.aiButtonText}>
                <Text style={styles.aiButtonTitle}>Analyze Garden</Text>
                <Text style={styles.aiButtonDescription}>
                  Take a photo and get AI-powered insights about your plants
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </View>
          </Pressable>

          <Pressable
            style={[styles.aiButton, { marginTop: 12 }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowJournal(true);
            }}
          >
            <View style={styles.aiButtonContent}>
              <View style={styles.aiIconContainer}>
                <Text style={styles.aiIcon}>📔</Text>
              </View>
              <View style={styles.aiButtonText}>
                <Text style={styles.aiButtonTitle}>Garden Journal</Text>
                <Text style={styles.aiButtonDescription}>
                  Document your journey and reflect on your progress
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action) => (
              <QuickActionButton
                key={action.id}
                icon={action.icon}
                label={action.label}
                color={action.color}
                onPress={action.label === 'Photo' ? () => setShowCamera(true) : undefined}
              />
            ))}
          </View>
        </View>

        <View style={styles.reminderCard}>
          <Text style={styles.reminderIcon}>📅</Text>
          <View style={styles.reminderContent}>
            <Text style={styles.reminderTitle}>Seasonal Reminder</Text>
            <Text style={styles.reminderText}>
              Spring is the perfect time to start seeds indoors and prepare your garden beds!
            </Text>
          </View>
        </View>

        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🌱</Text>
          <Text style={styles.emptyTitle}>Start Your Garden</Text>
          <Text style={styles.emptyDescription}>
            Add your first plant to begin tracking your garden's growth and health.
          </Text>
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
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  aiButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  aiButtonContent: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  aiIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  aiIcon: {
    fontSize: 28,
  },
  aiButtonText: {
    flex: 1,
  },
  aiButtonTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  aiButtonDescription: {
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
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
    lineHeight: 21,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickAction: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  quickActionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  reminderCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#FFF9E6',
    borderRadius: 12,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#F5A623',
  },
  reminderIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  reminderContent: {
    flex: 1,
  },
  reminderTitle: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
    marginBottom: 4,
  },
  reminderText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    lineHeight: 18,
  },
});
