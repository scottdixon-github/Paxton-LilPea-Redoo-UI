import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  GardenBed,
  getGardenAwarePrompt,
  getGardens,
  GrowthStage,
} from '../services/gardenPlannerStorage';

import {
  completedCountForDay,
  levelForXp,
  loadMindfulState,
  MINDFUL_ACTIVITIES,
  saveMindfulState,
  todayKey,
  toggleActivityForToday,
  type BadgeId,
  type MindfulActivity,
  type MindfulState,
} from '../services/mindfulStorage';
import { theme } from '../theme';

type Badge = {
  id: BadgeId;
  title: string;
  icon: string;
};

const BADGES: Badge[] = [
  { id: 'first_checkin', title: 'First Check-in', icon: '🌱' },
  { id: 'streak_3', title: '3-Day Streak', icon: '🔥' },
  { id: 'streak_7', title: '7-Day Streak', icon: '🏆' },
  { id: 'xp_250', title: '250 XP', icon: '✨' },
];

const ActivityRow = function ActivityRow({
  activity,
  checked,
  onToggle,
}: {
  activity: MindfulActivity;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable onPress={onToggle} style={[styles.activityRow, checked && styles.activityRowChecked]}>
      <View style={styles.activityLeft}>
        <View style={[styles.activityIconWrap, checked && styles.activityIconWrapChecked]}>
          <Text style={styles.activityIcon}>{activity.icon}</Text>
        </View>
        <View style={styles.activityText}>
          <Text style={styles.activityTitle}>{activity.title}</Text>
          <Text style={styles.activityDetail}>{activity.detail}</Text>
        </View>
      </View>
      <View style={styles.activityRight}>
        <Text style={[styles.activityXp, checked && styles.activityXpChecked]}>+{activity.xp}</Text>
        <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
          <Text style={[styles.checkboxMark, checked && styles.checkboxMarkChecked]}>✓</Text>
        </View>
      </View>
    </Pressable>
  );
};

export function MindfulScreen() {
  const [state, setState] = useState<MindfulState | null>(null);
  const [gardenPrompt, setGardenPrompt] = useState<string | null>(null);
  const [isBreathing, setIsBreathing] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathDuration, setBreathDuration] = useState<2 | 5 | 10>(5);
  const [breathCycles, setBreathCycles] = useState(0);
  const breathAnim = useMemo(() => new Animated.Value(1), []);
  const day = useMemo(() => todayKey(), []);
  const [dailyIntent, setDailyIntent] = useState<string>('');

  useEffect(() => {
    let mounted = true;
    loadMindfulState().then((s) => {
      if (mounted) setState(s);
    });
    // Load garden-aware prompt and daily intent
    getGardens().then(gardens => {
      if (gardens.length > 0 && gardens[0].beds.length > 0) {
        const prompt = getGardenAwarePrompt(gardens[0].beds[0]);
        if (mounted && prompt) setGardenPrompt(prompt);
        
        // Generate daily intent based on season
        const intents = [
          'Today, I nurture growth in my garden and in myself.',
          'Like seeds beneath soil, I trust the process of becoming.',
          'I tend to what matters, releasing what no longer serves.',
          'Growth happens in cycles. I honor where I am today.',
        ];
        const dayIndex = new Date().getDate() % intents.length;
        if (mounted) setDailyIntent(intents[dayIndex]);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    saveMindfulState(state);
  }, [state]);

  const completedToday = useMemo(() => {
    if (!state) return 0;
    return completedCountForDay(state, day);
  }, [state, day]);

  const { level, xpIntoLevel, xpForNext } = useMemo(() => {
    return levelForXp(state?.totalXp ?? 0);
  }, [state?.totalXp]);

  const onToggle = useCallback(
    (activityId: MindfulActivity['id']) => {
      if (!state) return;
      const { next, deltaXp } = toggleActivityForToday(state, activityId);
      setState(next);
      if (deltaXp > 0) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    },
    [state]
  );

  const badgeCount = useMemo(() => {
    if (!state) return 0;
    return BADGES.filter((b) => Boolean(state.badges[b.id])).length;
  }, [state]);

  const startBreathing = useCallback(() => {
    setIsBreathing(true);
    setBreathCycles(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    const totalCycles = breathDuration * 6; // ~10 seconds per cycle
    let currentCycle = 0;
    
    const cycle = () => {
      if (currentCycle >= totalCycles) {
        setIsBreathing(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return;
      }
      
      currentCycle++;
      setBreathCycles(currentCycle);
      
      // Inhale (4 seconds)
      setBreathPhase('inhale');
      Animated.timing(breathAnim, {
        toValue: 1.5,
        duration: 4000,
        useNativeDriver: true,
      }).start(() => {
        // Hold (2 seconds)
        setBreathPhase('hold');
        setTimeout(() => {
          // Exhale (4 seconds)
          setBreathPhase('exhale');
          Animated.timing(breathAnim, {
            toValue: 1,
            duration: 4000,
            useNativeDriver: true,
          }).start(() => {
            if (isBreathing) cycle();
          });
        }, 2000);
      });
    };
    
    cycle();
  }, [breathAnim, isBreathing, breathDuration]);

  const stopBreathing = useCallback(() => {
    setIsBreathing(false);
    breathAnim.setValue(1);
    setBreathCycles(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [breathAnim]);

  if (!state) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.largeTitle}>Mindful</Text>
        </View>
        <View style={styles.loading}>
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const todayMap = state.completedByDay[day] ?? {};

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Image 
        source={require('../../assets/garden-meditation.png')} 
        style={styles.backgroundImage}
        resizeMode="cover"
      />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.largeTitle}>Mindful</Text>
          <Text style={styles.subtitle}>Build routines. Earn progress. Stay present.</Text>
        </View>

        {/* Daily Intent Card */}
        {dailyIntent && (
          <View style={styles.intentCard}>
            <Text style={styles.intentIcon}>🌤️</Text>
            <Text style={styles.intentText}>{dailyIntent}</Text>
            <Pressable
              style={styles.intentButton}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                startBreathing();
              }}
            >
              <Text style={styles.intentButtonText}>Begin Practice</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Streak</Text>
            <Text style={styles.statValue}>{state.streak}</Text>
            <Text style={styles.statHint}>days</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Level</Text>
            <Text style={styles.statValue}>{level}</Text>
            <Text style={styles.statHint}>
              {xpIntoLevel}/{xpForNext}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Badges</Text>
            <Text style={styles.statValue}>{badgeCount}</Text>
            <Text style={styles.statHint}>earned</Text>
          </View>
        </View>

        {/* Breathing Exercise */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Breathe</Text>
          
          {/* Duration Selector */}
          <View style={styles.durationSelector}>
            {([2, 5, 10] as const).map((duration) => (
              <Pressable
                key={duration}
                style={[
                  styles.durationButton,
                  breathDuration === duration && styles.durationButtonActive,
                ]}
                onPress={() => {
                  setBreathDuration(duration);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                disabled={isBreathing}
              >
                <Text
                  style={[
                    styles.durationButtonText,
                    breathDuration === duration && styles.durationButtonTextActive,
                  ]}
                >
                  {duration} min
                </Text>
              </Pressable>
            ))}
          </View>
          
          <View style={styles.breathingCard}>
            <Animated.View
              style={[
                styles.breathingCircle,
                { transform: [{ scale: breathAnim }] },
              ]}
            >
              <Text style={styles.breathingIcon}>🌬️</Text>
              <Text style={styles.breathingPhase}>
                {breathPhase === 'inhale' ? 'Breathe In' : breathPhase === 'hold' ? 'Hold' : 'Breathe Out'}
              </Text>
              {isBreathing && (
                <Text style={styles.breathingProgress}>
                  {breathCycles} / {breathDuration * 6}
                </Text>
              )}
            </Animated.View>
            <Pressable
              style={[styles.breathingButton, isBreathing && styles.breathingButtonActive]}
              onPress={isBreathing ? stopBreathing : startBreathing}
            >
              <Text style={styles.breathingButtonText}>
                {isBreathing ? 'Stop' : 'Start 4-7-8 Breathing'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Garden-Aware Prompt */}
        {gardenPrompt && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🌱 Garden Reflection</Text>
            <View style={styles.promptCard}>
              <Text style={styles.promptText}>{gardenPrompt}</Text>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today</Text>
            <Text style={styles.sectionMeta}>
              {completedToday}/{MINDFUL_ACTIVITIES.length}
            </Text>
          </View>
          <View style={styles.activitiesList}>
            {MINDFUL_ACTIVITIES.map((a) => (
              <ActivityRow
                key={a.id}
                activity={a}
                checked={Boolean(todayMap[a.id])}
                onToggle={() => onToggle(a.id)}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Badges</Text>
          <View style={styles.badgesGrid}>
            {BADGES.map((b) => {
              const earned = Boolean(state.badges[b.id]);
              return (
                <View key={b.id} style={[styles.badge, earned ? styles.badgeEarned : styles.badgeLocked]}>
                  <Text style={styles.badgeIcon}>{b.icon}</Text>
                  <Text style={[styles.badgeTitle, !earned && styles.badgeTitleLocked]}>{b.title}</Text>
                </View>
              );
            })}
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
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 140,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: theme.fonts.editorialAccent.family,
    color: '#FFFFFF',
    opacity: 0.8,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: 14,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  statLabel: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#333333',
    opacity: 0.8,
    marginBottom: 6,
  },
  statValue: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: '#333333',
    letterSpacing: -0.4,
  },
  statHint: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#333333',
    opacity: 0.6,
    marginTop: 2,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  sectionMeta: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#FFFFFF',
    opacity: 0.8,
  },
  activitiesList: {
    gap: 10,
  },
  activityRow: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  activityRowChecked: {
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  activityIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityIconWrapChecked: {
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
  },
  activityIcon: {
    fontSize: 22,
  },
  activityText: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#333333',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  activityDetail: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#333333',
    opacity: 0.7,
    lineHeight: 16,
  },
  activityRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
  },
  activityXp: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: '#333333',
    opacity: 0.7,
  },
  activityXpChecked: {
    opacity: 0.9,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: theme.colors.Accent,
    borderColor: theme.colors.Accent,
  },
  checkboxMark: {
    fontSize: 14,
    color: 'transparent',
    fontFamily: theme.fonts.headings.family,
  },
  checkboxMarkChecked: {
    color: '#FFFFFF',
  },
  badgesGrid: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badge: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: 14,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  badgeEarned: {},
  badgeLocked: {
    opacity: 0.55,
  },
  badgeIcon: {
    fontSize: 20,
    marginBottom: 6,
  },
  badgeTitle: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#333333',
    letterSpacing: -0.2,
  },
  badgeTitleLocked: {
    opacity: 0.75,
  },
  loading: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  loadingText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: '#FFFFFF',
    opacity: 0.8,
  },
  breathingCard: {
    backgroundColor: 'rgba(144, 238, 144, 0.8)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(144, 238, 144, 0.9)',
  },
  breathingCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: theme.colors.Accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 3,
    borderColor: theme.colors.Accent,
  },
  breathingIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  breathingPhase: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#333333',
    letterSpacing: -0.2,
  },
  breathingButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  breathingButtonActive: {
    backgroundColor: '#FF6B6B',
  },
  breathingButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  promptCard: {
    backgroundColor: 'rgba(255, 249, 230, 0.78)',
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.Accent,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  promptText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: '#333333',
    lineHeight: 24,
    fontStyle: 'italic',
  },
  intentCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 20,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  intentIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  intentText: {
    fontSize: 17,
    fontFamily: theme.fonts.telemetry.family,
    color: '#333333',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  intentButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  intentButtonText: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  durationSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  durationButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  durationButtonActive: {
    backgroundColor: theme.colors.Accent + '20',
    borderColor: theme.colors.Accent,
  },
  durationButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#333333',
    opacity: 0.8,
  },
  durationButtonTextActive: {
    color: theme.colors.Accent,
    opacity: 1,
  },
  breathingProgress: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: '#333333',
    marginTop: 8,
    opacity: 0.8,
  },
});
