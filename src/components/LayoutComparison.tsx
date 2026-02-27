import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { MotiView } from 'moti';
import { LayoutVariant, GardenSpace } from '../types/gardenPlanner';
import { theme } from '../theme';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface LayoutComparisonProps {
  variants: LayoutVariant[];
  gardenSpace: GardenSpace;
  onSelectVariant: (variant: LayoutVariant) => void;
  onClose: () => void;
}

export const LayoutComparison: React.FC<LayoutComparisonProps> = ({
  variants,
  gardenSpace,
  onSelectVariant,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const renderVariantCard = (variant: LayoutVariant, index: number) => {
    const isSelected = index === selectedIndex;
    const score = variant.layoutPlan.efficiencyScore;

    return (
      <MotiView
        key={variant.id}
        from={{ opacity: 0, translateY: 20 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: 300, delay: index * 100 }}
        style={styles.variantCard}
      >
        <TouchableOpacity
          onPress={() => setSelectedIndex(index)}
          style={[styles.cardContent, isSelected && styles.cardSelected]}
        >
          {/* Header */}
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <Text style={styles.variantName}>{variant.name}</Text>
              <Text style={styles.variantPattern}>{variant.pattern}</Text>
            </View>
            {score && (
              <View style={styles.scoreContainer}>
                <Text style={styles.scoreValue}>{Math.round(score.overall * 100)}</Text>
                <Text style={styles.scoreLabel}>Score</Text>
              </View>
            )}
          </View>

          {/* Description */}
          <Text style={styles.variantDescription}>{variant.description}</Text>

          {/* Metrics */}
          {score && (
            <View style={styles.metricsContainer}>
              <View style={styles.metricRow}>
                <View style={styles.metric}>
                  <View style={styles.metricBar}>
                    <View
                      style={[
                        styles.metricFill,
                        { width: `${score.density * 100}%`, backgroundColor: '#4CAF50' },
                      ]}
                    />
                  </View>
                  <Text style={styles.metricLabel}>Density</Text>
                  <Text style={styles.metricValue}>{Math.round(score.density * 100)}%</Text>
                </View>

                <View style={styles.metric}>
                  <View style={styles.metricBar}>
                    <View
                      style={[
                        styles.metricFill,
                        { width: `${score.sunMatch * 100}%`, backgroundColor: '#FF9800' },
                      ]}
                    />
                  </View>
                  <Text style={styles.metricLabel}>Sun Match</Text>
                  <Text style={styles.metricValue}>{Math.round(score.sunMatch * 100)}%</Text>
                </View>
              </View>

              <View style={styles.metricRow}>
                <View style={styles.metric}>
                  <View style={styles.metricBar}>
                    <View
                      style={[
                        styles.metricFill,
                        { width: `${score.companionPlanting * 100}%`, backgroundColor: '#2196F3' },
                      ]}
                    />
                  </View>
                  <Text style={styles.metricLabel}>Companions</Text>
                  <Text style={styles.metricValue}>
                    {Math.round(score.companionPlanting * 100)}%
                  </Text>
                </View>

                <View style={styles.metric}>
                  <View style={styles.metricBar}>
                    <View
                      style={[
                        styles.metricFill,
                        { width: `${score.accessPath * 100}%`, backgroundColor: '#9C27B0' },
                      ]}
                    />
                  </View>
                  <Text style={styles.metricLabel}>Access</Text>
                  <Text style={styles.metricValue}>{Math.round(score.accessPath * 100)}%</Text>
                </View>
              </View>
            </View>
          )}

          {/* Plant count and estimates */}
          <View style={styles.statsContainer}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{variant.layoutPlan.plantInstances.length}</Text>
              <Text style={styles.statLabel}>Plants</Text>
            </View>
            {variant.layoutPlan.yieldEstimate && (
              <View style={styles.stat}>
                <Text style={styles.statValue}>{variant.layoutPlan.yieldEstimate}</Text>
                <Text style={styles.statLabel}>Est. Yield</Text>
              </View>
            )}
            {variant.layoutPlan.waterUseEstimate && (
              <View style={styles.stat}>
                <Text style={styles.statValue}>{variant.layoutPlan.waterUseEstimate}gal</Text>
                <Text style={styles.statLabel}>Water/Week</Text>
              </View>
            )}
          </View>

          {/* Select button */}
          {isSelected && (
            <MotiView
              from={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'timing', duration: 200 }}
            >
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => onSelectVariant(variant)}
              >
                <Text style={styles.selectButtonText}>Apply This Layout</Text>
              </TouchableOpacity>
            </MotiView>
          )}
        </TouchableOpacity>
      </MotiView>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Compare Layouts</Text>
          <Text style={styles.subtitle}>Choose the best layout for your garden</Text>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>

      {/* Variants list */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {variants.map((variant, index) => renderVariantCard(variant, index))}
      </ScrollView>

      {/* Bottom info */}
      <View style={styles.bottomInfo}>
        <Text style={styles.infoText}>
          💡 Swipe to compare different layouts and tap to select
        </Text>
      </View>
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
    alignItems: 'flex-start',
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
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    fontFamily: theme.fonts.telemetry.family,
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  variantCard: {
    marginBottom: 16,
  },
  cardContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardSelected: {
    borderColor: theme.colors.Accent,
    shadowColor: theme.colors.Accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  headerLeft: {
    flex: 1,
  },
  variantName: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
    marginBottom: 4,
  },
  variantPattern: {
    fontSize: 12,
    color: theme.colors.Accent,
    fontFamily: theme.fonts.telemetry.family,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  scoreContainer: {
    alignItems: 'center',
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 60,
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: theme.fonts.headings.family,
  },
  scoreLabel: {
    fontSize: 10,
    color: '#FFFFFF',
    fontFamily: theme.fonts.telemetry.family,
    opacity: 0.9,
  },
  variantDescription: {
    fontSize: 14,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    fontFamily: theme.fonts.telemetry.family,
    lineHeight: 20,
    marginBottom: 16,
  },
  metricsContainer: {
    marginBottom: 16,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  metric: {
    flex: 1,
  },
  metricBar: {
    height: 8,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 6,
  },
  metricFill: {
    height: '100%',
    borderRadius: 4,
  },
  metricLabel: {
    fontSize: 11,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    fontFamily: theme.fonts.telemetry.family,
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
    marginBottom: 12,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.TextPrimary,
    fontFamily: theme.fonts.headings.family,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    fontFamily: theme.fonts.telemetry.family,
  },
  selectButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  selectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: theme.fonts.headings.family,
  },
  bottomInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  infoText: {
    fontSize: 13,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    fontFamily: theme.fonts.telemetry.family,
    textAlign: 'center',
  },
});
