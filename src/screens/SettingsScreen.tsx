import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../contexts/ThemeContext';
import { theme } from '../theme';

interface SettingsScreenProps {
  onBack: () => void;
}

export function SettingsScreen({ onBack }: SettingsScreenProps) {
  const { theme: currentTheme, isDark, colorScheme, setColorScheme, toggleTheme } = useTheme();
  const [notifications, setNotifications] = useState(true);
  const [haptics, setHaptics] = useState(true);
  const [autoBackup, setAutoBackup] = useState(false);
  const [largeText, setLargeText] = useState(false);

  useEffect(() => {
    // Load settings from storage
    loadSettings();
  }, []);

  const loadSettings = async () => {
    // Implementation would load from AsyncStorage
    // For now, using default values
  };

  const handleToggle = (setting: string, value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    switch (setting) {
      case 'notifications':
        setNotifications(value);
        break;
      case 'haptics':
        setHaptics(value);
        break;
      case 'autoBackup':
        setAutoBackup(value);
        break;
      case 'largeText':
        setLargeText(value);
        break;
    }
  };

  const handleThemeChange = (scheme: 'light' | 'dark' | 'system') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setColorScheme(scheme);
  };

  const openLink = (url: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(url);
  };

  const themeOptions = [
    { value: 'light', label: 'Light', icon: '☀️' },
    { value: 'dark', label: 'Dark', icon: '🌙' },
    { value: 'system', label: 'System', icon: '🔄' },
  ] as const;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.colors.InterfaceBG }]}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={[styles.backText, { color: currentTheme.colors.Accent }]}>← Back</Text>
        </Pressable>
        <Text style={[styles.title, { color: currentTheme.colors.TextPrimary }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: currentTheme.colors.TextPrimary, opacity: 0.7 }]}>
          Customize your garden experience
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Appearance Section */}
        <View style={[styles.section, { backgroundColor: currentTheme.colors.Surface }]}>
          <Text style={[styles.sectionTitle, { color: currentTheme.colors.TextPrimary }]}>
            🎨 Appearance
          </Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Theme
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Choose your preferred color scheme
              </Text>
            </View>
            <View style={styles.themeOptions}>
              {themeOptions.map((option) => (
                <Pressable
                  key={option.value}
                  style={[
                    styles.themeOption,
                    colorScheme === option.value && styles.themeOptionSelected,
                    { 
                      backgroundColor: colorScheme === option.value ? currentTheme.colors.Accent : currentTheme.colors.InterfaceBG,
                      borderColor: currentTheme.colors.Border
                    }
                  ]}
                  onPress={() => handleThemeChange(option.value)}
                >
                  <Text style={styles.themeIcon}>{option.icon}</Text>
                  <Text style={[
                    styles.themeLabel,
                    { color: colorScheme === option.value ? '#FFFFFF' : currentTheme.colors.TextPrimary }
                  ]}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Large Text
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Increase text size for better readability
              </Text>
            </View>
            <Switch
              value={largeText}
              onValueChange={(value) => handleToggle('largeText', value)}
              trackColor={{ false: currentTheme.colors.Border, true: currentTheme.colors.Accent }}
              thumbColor={largeText ? '#FFFFFF' : currentTheme.colors.TextTertiary}
            />
          </View>
        </View>

        {/* Accessibility Section */}
        <View style={[styles.section, { backgroundColor: currentTheme.colors.Surface }]}>
          <Text style={[styles.sectionTitle, { color: currentTheme.colors.TextPrimary }]}>
            ♿ Accessibility
          </Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Haptic Feedback
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Vibration feedback for interactions
              </Text>
            </View>
            <Switch
              value={haptics}
              onValueChange={(value) => handleToggle('haptics', value)}
              trackColor={{ false: currentTheme.colors.Border, true: currentTheme.colors.Accent }}
              thumbColor={haptics ? '#FFFFFF' : currentTheme.colors.TextTertiary}
            />
          </View>

          <Pressable
            style={[styles.settingRow, styles.pressableRow]}
            onPress={() => openLink('https://support.apple.com/guide/iphone/iphone-3ed634cd-9148-4344-8c23-c2e1b0543a6a/ios')}
          >
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                VoiceOver & Zoom
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Configure system accessibility settings
              </Text>
            </View>
            <Text style={[styles.arrow, { color: currentTheme.colors.TextSecondary }]}>→</Text>
          </Pressable>
        </View>

        {/* Notifications Section */}
        <View style={[styles.section, { backgroundColor: currentTheme.colors.Surface }]}>
          <Text style={[styles.sectionTitle, { color: currentTheme.colors.TextPrimary }]}>
            🔔 Notifications
          </Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Push Notifications
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Reminders for watering, planting, and harvesting
              </Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={(value) => handleToggle('notifications', value)}
              trackColor={{ false: currentTheme.colors.Border, true: currentTheme.colors.Accent }}
              thumbColor={notifications ? '#FFFFFF' : currentTheme.colors.TextTertiary}
            />
          </View>
        </View>

        {/* Data & Storage Section */}
        <View style={[styles.section, { backgroundColor: currentTheme.colors.Surface }]}>
          <Text style={[styles.sectionTitle, { color: currentTheme.colors.TextPrimary }]}>
            💾 Data & Storage
          </Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Auto Backup
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Automatically backup garden data to cloud
              </Text>
            </View>
            <Switch
              value={autoBackup}
              onValueChange={(value) => handleToggle('autoBackup', value)}
              trackColor={{ false: currentTheme.colors.Border, true: currentTheme.colors.Accent }}
              thumbColor={autoBackup ? '#FFFFFF' : currentTheme.colors.TextTertiary}
            />
          </View>

          <Pressable style={[styles.settingRow, styles.pressableRow]}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Export Data
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Download your garden data as JSON
              </Text>
            </View>
            <Text style={[styles.arrow, { color: currentTheme.colors.TextSecondary }]}>→</Text>
          </Pressable>

          <Pressable style={[styles.settingRow, styles.pressableRow]}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Clear Cache
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Free up storage space
              </Text>
            </View>
            <Text style={[styles.arrow, { color: currentTheme.colors.TextSecondary }]}>→</Text>
          </Pressable>
        </View>

        {/* About Section */}
        <View style={[styles.section, { backgroundColor: currentTheme.colors.Surface }]}>
          <Text style={[styles.sectionTitle, { color: currentTheme.colors.TextPrimary }]}>
            ℹ️ About
          </Text>
          
          <Pressable style={[styles.settingRow, styles.pressableRow]}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Version
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Paxton's Garden v1.0.0
              </Text>
            </View>
          </Pressable>

          <Pressable
            style={[styles.settingRow, styles.pressableRow]}
            onPress={() => openLink('https://paxtonsgarden.com/privacy')}
          >
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Privacy Policy
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Learn how we protect your data
              </Text>
            </View>
            <Text style={[styles.arrow, { color: currentTheme.colors.TextSecondary }]}>→</Text>
          </Pressable>

          <Pressable
            style={[styles.settingRow, styles.pressableRow]}
            onPress={() => openLink('https://paxtonsgarden.com/support')}
          >
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: currentTheme.colors.TextPrimary }]}>
                Support
              </Text>
              <Text style={[styles.settingDescription, { color: currentTheme.colors.TextSecondary }]}>
                Get help and contact us
              </Text>
            </View>
            <Text style={[styles.arrow, { color: currentTheme.colors.TextSecondary }]}>→</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  },
  title: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    ...theme.shadows.medium,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    letterSpacing: -0.3,
    marginBottom: 16,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  pressableRow: {
    // Additional styles for pressable rows
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    lineHeight: 20,
  },
  arrow: {
    fontSize: 20,
    marginLeft: 8,
  },
  themeOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  themeOptionSelected: {
    // Additional styles for selected theme
  },
  themeIcon: {
    fontSize: 16,
  },
  themeLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
  },
});
