import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../theme';
import { HeroCharacter } from '../components/HeroCharacter';
import { GardenStatsWidget } from '../components/GardenStatsWidget';
import { getEnhancedReminders, WeatherAdjustedReminder } from '../services/enhancedReminderService';

const dailyTips = [
  '🌱 Water your plants in the morning for best absorption!',
  '☀️ Most vegetables need 6-8 hours of sunlight daily.',
  '🌿 Companion planting can naturally repel pests.',
  '💧 Check for wilting leaves or yellow edges with dry soil - these signal your plant needs water.',
  '🍂 Mulch helps retain moisture and suppress weeds.',
  '🐛 Ladybugs are your garden\'s best friends - they eat aphids!',
  '🌸 Clipping off dead flowers help the plant produce more blooms.',
  '⚖️ Lift potted plants to check weight - lighter pots mean it\'s time to water.',
  '🌾 Stunted growth or fewer blooms can indicate your plant needs more water.',
];

// ── Feature categories ──────────────────────────────────────────────────────
const featureCategories = [
  {
    title: '🌱 Garden Planning',
    features: [
      {
        id: 'f1',
        icon: '🌱',
        title: 'Smart Garden Planner',
        description: 'Design beds, place plants, and get AI-powered layout advice.',
        tab: 'garden',
      },
      {
        id: 'f2',
        icon: '📆',
        title: 'Planting Calendar',
        description: 'Personalized calendar with crop rotation for optimal yields.',
        tab: 'planting-calendar',
      },
      {
        id: 'f3',
        icon: '🌿',
        title: 'Companion Planting',
        description: 'Maximize space and natural pest control with plant pairings.',
        tab: 'companion-planting',
      },
      {
        id: 'f6',
        icon: '📅',
        title: 'Seasonal Guide',
        description: 'Zone-specific recommendations on what to plant and when.',
        tab: 'seasonal',
      },
    ],
  },
  {
    title: '🛠️ Daily Care',
    features: [
      {
        id: 'f4',
        icon: '🔔',
        title: 'Smart Reminders',
        description: 'Weather-adjusted reminders with plant-specific care.',
        tab: 'enhanced-reminders',
      },
      {
        id: 'f5',
        icon: '📸',
        title: 'Photo Progress',
        description: 'Track growth with before/after photo comparisons.',
        tab: 'photo-comparison',
      },
      {
        id: 'f14',
        icon: '🧘',
        title: 'Mindful Routines',
        description: 'Daily mindfulness practices connected to your garden care.',
        tab: 'mindful',
      },
    ],
  },
  {
    title: '📚 Learn & Grow',
    features: [
      {
        id: 'f15',
        icon: '📘',
        title: 'Plant Care Guides',
        description: 'In-depth guides for watering, fertilizing, pest control, and more.',
        tab: 'plant-care-guides',
      },
      {
        id: 'f10',
        icon: '📖',
        title: 'Gardening Tutorials',
        description: 'Step-by-step guides for composting, pruning, and more.',
        tab: 'tutorials',
      },
      {
        id: 'f16',
        icon: '🌍',
        title: 'Sustainable Gardening',
        description: 'Eco-friendly practices, composting, and native plant recommendations.',
        tab: 'sustainable-gardening',
      },
      {
        id: 'f9',
        icon: '🎓',
        title: 'Workshops & Webinars',
        description: 'Learn from expert gardeners through online and in-person events.',
        tab: 'workshops',
      },
    ],
  },
  {
    title: '🤝 Community & More',
    features: [
      {
        id: 'f8',
        icon: '💬',
        title: 'Community Forum',
        description: 'Share experiences and get advice from gardeners in your zone.',
        tab: 'community',
      },
      {
        id: 'f7',
        icon: '🏪',
        title: 'Local Nurseries',
        description: 'Find plants at nearby garden centers with real-time availability.',
        tab: 'nurseries',
      },
      {
        id: 'f12',
        icon: '🏆',
        title: 'Achievements',
        description: 'Level up, earn badges, and complete gardening challenges.',
        tab: 'gamification',
      },
      {
        id: 'f13',
        icon: '⚙️',
        title: 'Settings',
        description: 'Dark mode, accessibility, and preferences.',
        tab: 'settings',
      },
    ],
  },
];

// ── Components ───────────────────────────────────────────────────────────────

const FeatureCard = memo(function FeatureCard({
  icon,
  title,
  description,
  onPress,
}: {
  icon: string;
  title: string;
  description: string;
  onPress: () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  return (
    <Animated.View style={[styles.card, { transform: [{ scale: scaleAnim }] }]}>
      <Pressable
        style={styles.cardContent}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{icon}</Text>
        </View>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardDescription}>{description}</Text>
        </View>
        <Text style={styles.cardArrow}>→</Text>
      </Pressable>
    </Animated.View>
  );
});

const TodaysTasks = memo(function TodaysTasks({
  tasks,
  onViewAll,
}: {
  tasks: WeatherAdjustedReminder[];
  onViewAll: () => void;
}) {
  if (tasks.length === 0) {
    return (
      <View style={styles.tasksCard}>
        <View style={styles.tasksHeader}>
          <Text style={styles.tasksTitle}>✅ Today's Tasks</Text>
        </View>
        <View style={styles.tasksEmpty}>
          <Text style={styles.tasksEmptyIcon}>🎉</Text>
          <Text style={styles.tasksEmptyText}>All caught up! No tasks for today.</Text>
        </View>
      </View>
    );
  }

  const displayTasks = tasks.slice(0, 3);
  const remaining = tasks.length - displayTasks.length;

  const getReminderIcon = (type: string): string => {
    switch (type) {
      case 'watering': return '💧';
      case 'fertilizing': return '🧪';
      case 'pruning': return '✂️';
      case 'harvesting': return '🧺';
      case 'pest_check': return '🐛';
      case 'planting': return '🌱';
      default: return '📋';
    }
  };

  const getPriorityDot = (priority: string): string => {
    switch (priority) {
      case 'urgent': return '#FF3B30';
      case 'high': return '#FF9500';
      case 'medium': return '#34C759';
      default: return '#8E8E93';
    }
  };

  return (
    <View style={styles.tasksCard}>
      <View style={styles.tasksHeader}>
        <Text style={styles.tasksTitle}>📋 Today's Tasks</Text>
        <Pressable onPress={onViewAll}>
          <Text style={styles.tasksViewAll}>View All ({tasks.length})</Text>
        </Pressable>
      </View>
      {displayTasks.map((task) => (
        <View key={task.id} style={styles.taskItem}>
          <View style={[styles.taskPriorityDot, { backgroundColor: getPriorityDot(task.priority) }]} />
          <Text style={styles.taskIcon}>{getReminderIcon(task.type)}</Text>
          <View style={styles.taskInfo}>
            <Text style={styles.taskName} numberOfLines={1}>{task.title}</Text>
            {task.plantName && (
              <Text style={styles.taskPlant} numberOfLines={1}>{task.plantName}</Text>
            )}
          </View>
        </View>
      ))}
      {remaining > 0 && (
        <Pressable onPress={onViewAll}>
          <Text style={styles.tasksMore}>+{remaining} more tasks →</Text>
        </Pressable>
      )}
    </View>
  );
});

// ── Main Screen ──────────────────────────────────────────────────────────────

interface HomeScreenProps {
  onNavigate?: (tab: string) => void;
}

export function HomeScreen({ onNavigate }: HomeScreenProps) {
  const [dailyTip] = useState(() => dailyTips[Math.floor(Math.random() * dailyTips.length)]);
  const [todaysTasks, setTodaysTasks] = useState<WeatherAdjustedReminder[]>([]);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
    loadTodaysTasks();
  }, []);

  const loadTodaysTasks = async () => {
    try {
      const reminders = await getEnhancedReminders();
      const today = new Date();
      const todayStr = today.toDateString();
      const dueTasks = reminders.filter((r) => {
        if (r.completed) return false;
        const schedDate = new Date(r.scheduledDate);
        return schedDate.toDateString() === todayStr || schedDate < today;
      });
      // Sort by priority
      const priorityOrder: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
      dueTasks.sort((a, b) => (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3));
      setTodaysTasks(dueTasks);
    } catch {
      // No reminders yet — that's fine
    }
  };

  const handleFeaturePress = useCallback((tab: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (onNavigate) {
      onNavigate(tab);
    }
  }, [onNavigate]);

  const toggleSection = useCallback((title: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCollapsedSections((prev) => ({ ...prev, [title]: !prev[title] }));
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.largeTitle}>Paxton and Li'l Pea's Garden</Text>
          <Text style={styles.subtitle}>Your mindful gardening companion</Text>
        </View>

        <View style={styles.heroContainer}>
          <HeroCharacter />
        </View>


        {/* Daily Tip */}
        <Animated.View style={[styles.tipCard, { opacity: fadeAnim }]}>
          <Text style={styles.tipLabel}>💡 Daily Tip</Text>
          <Text style={styles.tipText}>{dailyTip}</Text>
        </Animated.View>

        {/* Today's Tasks */}
        <View style={styles.sectionPadded}>
          <TodaysTasks
            tasks={todaysTasks}
            onViewAll={() => handleFeaturePress('enhanced-reminders')}
          />
        </View>

        <GardenStatsWidget />

        {/* Grouped Feature Sections */}
        {featureCategories.map((category) => {
          const isCollapsed = collapsedSections[category.title];
          return (
            <View key={category.title} style={styles.section}>
              <Pressable
                style={styles.sectionHeader}
                onPress={() => toggleSection(category.title)}
              >
                <Text style={styles.sectionTitle}>{category.title}</Text>
                <Text style={styles.sectionChevron}>{isCollapsed ? '▸' : '▾'}</Text>
              </Pressable>
              {!isCollapsed && (
                <View style={styles.cardList}>
                  {category.features.map((feature) => (
                    <FeatureCard
                      key={feature.id}
                      icon={feature.icon}
                      title={feature.title}
                      description={feature.description}
                      onPress={() => handleFeaturePress(feature.tab)}
                    />
                  ))}
                </View>
              )}
            </View>
          );
        })}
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
    paddingBottom: 16,
  },
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 17,
    fontFamily: theme.fonts.editorialAccent.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  heroContainer: {
    width: '100%',
    height: 180,
    marginTop: 20,
    marginBottom: 24,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
  },


  // ── Today's Tasks ──────────────────────────────────────────────────────────
  sectionPadded: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  tasksCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
  },
  tasksHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tasksTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
  },
  tasksViewAll: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  tasksEmpty: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  tasksEmptyIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  tasksEmptyText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  taskPriorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  taskIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  taskInfo: {
    flex: 1,
  },
  taskName: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
  },
  taskPlant: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginTop: 1,
  },
  tasksMore: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    textAlign: 'center',
    marginTop: 8,
  },

  // ── Sections ───────────────────────────────────────────────────────────────
  section: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
  },
  sectionChevron: {
    fontSize: 18,
    color: theme.colors.TextPrimary,
    opacity: 0.4,
  },
  cardList: {
    gap: 10,
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  cardContent: {
    flexDirection: 'row',
    padding: 14,
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  icon: {
    fontSize: 22,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  cardDescription: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    lineHeight: 17,
  },
  cardArrow: {
    fontSize: 18,
    color: theme.colors.Accent,
    marginLeft: 8,
  },

  // ── Tip Card ───────────────────────────────────────────────────────────────
  tipCard: {
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 20,
    padding: 16,
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tipLabel: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.2,
    marginBottom: 4,
    opacity: 0.9,
  },
  tipText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: '#FFFFFF',
    lineHeight: 20,
  },
});
