import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { theme } from '../theme';

type FABAction = {
  icon: string;
  label: string;
  onPress: () => void;
  color?: string;
};

interface FloatingActionButtonProps {
  actions: FABAction[];
  isOpen: boolean;
  onToggle: () => void;
}

export function FloatingActionButton({ actions, isOpen, onToggle }: FloatingActionButtonProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const handleActionPress = (action: FABAction, index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    action.onPress();
    onToggle();
  };

  return (
    <View style={styles.container}>
      {/* Action Items */}
      {isOpen && (
        <View style={styles.actionsContainer}>
          {actions.map((action, index) => (
            <Pressable
              key={index}
              style={[
                styles.actionItem,
                hoveredIndex === index && styles.actionItemHovered,
              ]}
              onPress={() => handleActionPress(action, index)}
              onPressIn={() => setHoveredIndex(index)}
              onPressOut={() => setHoveredIndex(null)}
            >
              <View style={[styles.actionIconContainer, { backgroundColor: action.color || theme.colors.Accent }]}>
                <Text style={styles.actionIcon}>{action.icon}</Text>
              </View>
              <View style={styles.actionLabelContainer}>
                <Text style={styles.actionLabel}>{action.label}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* Main FAB Button */}
      <Pressable
        style={[styles.fab, isOpen && styles.fabOpen]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onToggle();
        }}
      >
        <Text style={[styles.fabIcon, isOpen && styles.fabIconOpen]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 20,
    bottom: 100,
    alignItems: 'flex-end',
    zIndex: 100,
  },
  actionsContainer: {
    marginBottom: 12,
    gap: 10,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionItemHovered: {
    opacity: 0.8,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  actionIcon: {
    fontSize: 20,
  },
  actionLabelContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.Accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabOpen: {
    backgroundColor: '#FF6B6B',
    transform: [{ rotate: '45deg' }],
  },
  fabIcon: {
    fontSize: 32,
    color: '#FFFFFF',
    lineHeight: 32,
    fontWeight: '300',
  },
  fabIconOpen: {
    transform: [{ rotate: '45deg' }],
  },
});
