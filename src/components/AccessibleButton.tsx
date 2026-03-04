import * as Haptics from 'expo-haptics';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface AccessibleButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'small' | 'medium' | 'large';
  icon?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: 'button' | 'menuitem' | 'tab';
  testID?: string;
  style?: any;
}

export const AccessibleButton = memo(function AccessibleButton({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  icon,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  testID,
  style,
}: AccessibleButtonProps) {
  const handlePress = () => {
    if (disabled) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  const getAccessibilityLabel = () => {
    if (accessibilityLabel) return accessibilityLabel;
    
    let label = title;
    if (icon) {
      label = `${icon} ${title}`;
    }
    if (disabled) {
      label += ', disabled';
    }
    return label;
  };

  const getAccessibilityHint = () => {
    if (accessibilityHint) return accessibilityHint;
    
    const hints = {
      primary: 'Double tap to activate',
      secondary: 'Double tap to select',
      outline: 'Double tap to continue',
    };
    
    return hints[variant];
  };

  const buttonStyle = [
    styles.button,
    styles[variant],
    styles[size],
    disabled && styles.disabled,
    style,
  ];

  const textStyle = [
    styles.text,
    styles[`${variant}Text`],
    styles[`${size}Text`],
  ];

  return (
    <Pressable
      style={buttonStyle}
      onPress={handlePress}
      disabled={disabled}
      accessible={true}
      accessibilityLabel={getAccessibilityLabel()}
      accessibilityHint={getAccessibilityHint()}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled }}
      testID={testID}
    >
      <View style={styles.content}>
        {icon && <Text style={styles.icon}>{icon}</Text>}
        <Text style={textStyle}>{title}</Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  button: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  primary: {
    backgroundColor: '#CC5833',
  },
  secondary: {
    backgroundColor: '#2E4036',
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#CC5833',
  },
  small: {
    minHeight: 36,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  medium: {
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  large: {
    minHeight: 52,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  text: {
    fontFamily: 'PlusJakartaSans_700Bold',
    textAlign: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
  },
  secondaryText: {
    color: '#FFFFFF',
  },
  outlineText: {
    color: '#CC5833',
  },
  smallText: {
    fontSize: 14,
  },
  mediumText: {
    fontSize: 16,
  },
  largeText: {
    fontSize: 18,
  },
  icon: {
    fontSize: 16,
  },
});
