import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { MotiView } from 'moti';
import { OptimizationGoal } from '../services/layoutOptimizer';
import { theme } from '../theme';

interface OptimizationWizardProps {
  onOptimize: (goals: OptimizationGoal[]) => void;
  onCancel: () => void;
}

interface GoalOption {
  id: OptimizationGoal;
  title: string;
  description: string;
  icon: string;
  color: string;
}

const GOAL_OPTIONS: GoalOption[] = [
  {
    id: 'maximize-yield',
    title: 'Maximize Yield',
    description: 'Pack more plants efficiently using square-foot or triangular spacing patterns',
    icon: '🌱',
    color: '#4CAF50',
  },
  {
    id: 'companion-optimized',
    title: 'Companion Planting',
    description: 'Group beneficial plants together and separate conflicting ones',
    icon: '🤝',
    color: '#2196F3',
  },
  {
    id: 'minimize-watering',
    title: 'Water Efficiency',
    description: 'Organize plants by water needs for easier irrigation management',
    icon: '💧',
    color: '#00BCD4',
  },
  {
    id: 'easier-access',
    title: 'Easy Access',
    description: 'Create clear pathways for comfortable maintenance and harvesting',
    icon: '🚶',
    color: '#FF9800',
  },
];

export const OptimizationWizard: React.FC<OptimizationWizardProps> = ({
  onOptimize,
  onCancel,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedGoals, setSelectedGoals] = useState<OptimizationGoal[]>([]);

  const toggleGoal = (goalId: OptimizationGoal) => {
    setSelectedGoals(prev =>
      prev.includes(goalId)
        ? prev.filter(g => g !== goalId)
        : [...prev, goalId]
    );
  };

  const handleNext = () => {
    if (selectedGoals.length === 0) return;
    setStep(2);
  };

  const handleOptimize = () => {
    onOptimize(selectedGoals);
  };

  const renderStep1 = () => (
    <MotiView
      from={{ opacity: 0, translateX: -20 }}
      animate={{ opacity: 1, translateX: 0 }}
      transition={{ type: 'timing', duration: 300 }}
    >
      <Text style={styles.stepTitle}>Step 1: Choose Your Goals</Text>
      <Text style={styles.stepDescription}>
        Select one or more optimization goals for your garden layout
      </Text>

      <View style={styles.goalsContainer}>
        {GOAL_OPTIONS.map((goal, index) => {
          const isSelected = selectedGoals.includes(goal.id);
          return (
            <MotiView
              key={goal.id}
              from={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'timing', duration: 300, delay: index * 100 }}
            >
              <TouchableOpacity
                style={[
                  styles.goalCard,
                  isSelected && { borderColor: goal.color, borderWidth: 2 },
                ]}
                onPress={() => toggleGoal(goal.id)}
              >
                {isSelected && (
                  <View style={[styles.selectedBadge, { backgroundColor: goal.color }]}>
                    <Text style={styles.selectedBadgeText}>✓</Text>
                  </View>
                )}
                <Text style={styles.goalIcon}>{goal.icon}</Text>
                <Text style={styles.goalTitle}>{goal.title}</Text>
                <Text style={styles.goalDescription}>{goal.description}</Text>
              </TouchableOpacity>
            </MotiView>
          );
        })}
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.nextButton, selectedGoals.length === 0 && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={selectedGoals.length === 0}
        >
          <Text style={styles.nextButtonText}>
            Next ({selectedGoals.length} selected)
          </Text>
        </TouchableOpacity>
      </View>
    </MotiView>
  );

  const renderStep2 = () => {
    const selectedOptions = GOAL_OPTIONS.filter(g => selectedGoals.includes(g.id));

    return (
      <MotiView
        from={{ opacity: 0, translateX: 20 }}
        animate={{ opacity: 1, translateX: 0 }}
        transition={{ type: 'timing', duration: 300 }}
      >
        <Text style={styles.stepTitle}>Step 2: Review & Optimize</Text>
        <Text style={styles.stepDescription}>
          Your layout will be optimized based on these goals:
        </Text>

        <View style={styles.reviewContainer}>
          {selectedOptions.map((goal, index) => (
            <MotiView
              key={goal.id}
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 300, delay: index * 100 }}
              style={styles.reviewItem}
            >
              <View style={[styles.reviewIcon, { backgroundColor: goal.color }]}>
                <Text style={styles.reviewIconText}>{goal.icon}</Text>
              </View>
              <View style={styles.reviewContent}>
                <Text style={styles.reviewTitle}>{goal.title}</Text>
                <Text style={styles.reviewDescription}>{goal.description}</Text>
              </View>
            </MotiView>
          ))}
        </View>

        <View style={styles.warningBox}>
          <Text style={styles.warningIcon}>⚠️</Text>
          <Text style={styles.warningText}>
            This will rearrange your current layout. You can undo this change if needed.
          </Text>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.backButton} onPress={() => setStep(1)}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.optimizeButton} onPress={handleOptimize}>
            <Text style={styles.optimizeButtonText}>✨ Optimize Layout</Text>
          </TouchableOpacity>
        </View>
      </MotiView>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Optimize Your Garden</Text>
        <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.progressBar}>
        <View style={[styles.progressStep, step >= 1 && styles.progressStepActive]}>
          <Text style={[styles.progressNumber, step >= 1 && styles.progressNumberActive]}>
            1
          </Text>
        </View>
        <View style={[styles.progressLine, step >= 2 && styles.progressLineActive]} />
        <View style={[styles.progressStep, step >= 2 && styles.progressStepActive]}>
          <Text style={[styles.progressNumber, step >= 2 && styles.progressNumberActive]}>
            2
          </Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {step === 1 ? renderStep1() : renderStep2()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 20,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  progressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    backgroundColor: '#FFFFFF',
  },
  progressStep: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressStepActive: {
    backgroundColor: theme.colors.Accent,
  },
  progressNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    fontFamily: theme.fonts.headings.family,
  },
  progressNumberActive: {
    color: '#FFFFFF',
    opacity: 1,
  },
  progressLine: {
    width: 60,
    height: 2,
    backgroundColor: 'rgba(0,0,0,0.1)',
    marginHorizontal: 8,
  },
  progressLineActive: {
    backgroundColor: theme.colors.Accent,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 14,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    fontFamily: theme.fonts.telemetry.family,
    marginBottom: 24,
    lineHeight: 20,
  },
  goalsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  goalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    position: 'relative',
  },
  selectedBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBadgeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  goalIcon: {
    fontSize: 32,
    marginBottom: 12,
  },
  goalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
    marginBottom: 8,
  },
  goalDescription: {
    fontSize: 14,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    fontFamily: theme.fonts.telemetry.family,
    lineHeight: 20,
  },
  reviewContainer: {
    gap: 12,
    marginBottom: 24,
  },
  reviewItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  reviewIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  reviewIconText: {
    fontSize: 24,
  },
  reviewContent: {
    flex: 1,
  },
  reviewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
    marginBottom: 4,
  },
  reviewDescription: {
    fontSize: 13,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    fontFamily: theme.fonts.telemetry.family,
    lineHeight: 18,
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    alignItems: 'flex-start',
  },
  warningIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.telemetry.family,
    lineHeight: 18,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
  },
  nextButton: {
    flex: 1,
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: theme.fonts.headings.family,
  },
  backButton: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
  },
  optimizeButton: {
    flex: 1,
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  optimizeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: theme.fonts.headings.family,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
