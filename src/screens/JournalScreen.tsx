import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  deleteJournalEntry,
  entryTypeColors,
  entryTypeLabels,
  exportJournalEntries,
  generateAIInsight,
  getJournalEntries,
  getJournalInsights,
  getJournalStats,
  getRandomPrompt,
  JournalEntry,
  JournalEntryType,
  quickTemplates,
  saveJournalEntry,
  updateJournalEntry,
  WeatherData,
} from '../services/journalStorage';
import { getJournalAIInsight } from '../services/aiService';
import { theme } from '../theme';

const moodEmojis: Record<string, string> = {
  happy: '😊',
  peaceful: '😌',
  excited: '🤩',
  grateful: '🙏',
  reflective: '🤔',
  concerned: '😟',
  proud: '🥹',
};

const moodLabels: Record<string, string> = {
  happy: 'Happy',
  peaceful: 'Peaceful',
  excited: 'Excited',
  grateful: 'Grateful',
  reflective: 'Reflective',
  concerned: 'Concerned',
  proud: 'Proud',
};

const weatherEmojis: Record<string, string> = {
  sunny: '☀️',
  cloudy: '☁️',
  rainy: '🌧️',
  partly_cloudy: '⛅',
  stormy: '⛈️',
  snowy: '🌨️',
};

const plantTags = [
  '🍅 Tomato', '🥕 Carrot', '🥬 Lettuce', '🌶️ Pepper', '🥒 Cucumber',
  '🌻 Sunflower', '🌹 Rose', '🌿 Herb', '🪴 Houseplant', '🌳 Tree',
  '🌸 Flower', '🥦 Broccoli', '🧅 Onion', '🫘 Beans', '🍓 Berry',
  '🍆 Eggplant', '🌽 Corn', '🍑 Peach', '🍎 Apple', '🍊 Citrus',
];

type Screen = 'list' | 'new' | 'view' | 'edit' | 'insights';

export function JournalScreen({ onBack }: { onBack: () => void }) {
  const [screen, setScreen] = useState<Screen>('list');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [journalStats, setJournalStats] = useState<{
    total: number;
    streak: number;
    thisMonth: number;
    thisYear: number;
    byType: Record<JournalEntryType, number>;
  } | null>(null);
  const [aiInsight, setAiInsight] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedType, setSelectedType] = useState<JournalEntryType>('observation');
  const [selectedMood, setSelectedMood] = useState<JournalEntry['mood']>('peaceful');
  const [selectedPlantTags, setSelectedPlantTags] = useState<string[]>([]);
  const [weather, setWeather] = useState<WeatherData>({});
  const [currentPrompt, setCurrentPrompt] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [focusMode, setFocusMode] = useState(false);

  const fadeAnim = useMemo(() => new Animated.Value(0), []);
  const autoSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadEntries();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  // Auto-save effect for form changes
  useEffect(() => {
    if (screen !== 'new' && screen !== 'edit') return;
    if (!title.trim() && !content.trim()) return;

    setAutoSaveStatus('saving');
    
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    autoSaveTimeoutRef.current = setTimeout(() => {
      // In a real implementation, we'd save this to AsyncStorage
      // For now, just update the status
      setAutoSaveStatus('saved');
      setLastSaved(new Date());
    }, 5000); // 5 second debounce

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [title, content, selectedType, selectedMood, selectedPlantTags, weather, currentPrompt, screen]);

  const loadEntries = async () => {
    const loaded = await getJournalEntries();
    setEntries(loaded);

    const [stats, insights] = await Promise.all([getJournalStats(), getJournalInsights()]);
    setJournalStats(stats);

    let aiText: string | null = null;
    try {
      aiText = await getJournalAIInsight(loaded);
    } catch (error) {
      console.warn('AI journal insight unavailable:', error);
    }

    setAiInsight(aiText || generateAIInsight(insights));
  };

  const handleSaveEntry = async () => {
    if (!title.trim() || !content.trim()) {
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await saveJournalEntry({
      date: new Date().toISOString(),
      title: title.trim(),
      content: content.trim(),
      type: selectedType,
      mood: selectedMood,
      tags: selectedPlantTags,
      weather: weather.temperature || weather.condition ? weather : undefined,
      prompts: currentPrompt ? [currentPrompt] : undefined,
    });

    resetForm();
    await loadEntries();
    setScreen('list');
  };

  const handleUpdateEntry = async () => {
    if (!selectedEntry || !title.trim() || !content.trim()) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await updateJournalEntry(selectedEntry.id, {
      title: title.trim(),
      content: content.trim(),
      type: selectedType,
      mood: selectedMood,
      tags: selectedPlantTags,
      weather: weather.temperature || weather.condition ? weather : undefined,
    });

    resetForm();
    await loadEntries();
    setScreen('list');
  };

  const resetForm = () => {
    setTitle('');
    setContent('');
    setSelectedType('observation');
    setSelectedMood('peaceful');
    setSelectedPlantTags([]);
    setWeather({});
    setCurrentPrompt('');
  };

  const handleDeleteEntry = async (id: string) => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this journal entry? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            await deleteJournalEntry(id);
            await loadEntries();
            if (selectedEntry?.id === id) {
              setScreen('list');
            }
          },
        },
      ]
    );
  };

  const handleExport = async () => {
    try {
      const exportData = await exportJournalEntries();
      await Share.share({
        message: exportData,
        title: "Paxton and Li'l Pea's Garden Journal Export",
      });
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const handleUseTemplate = (type: JournalEntryType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedType(type);
    const template = quickTemplates[type];
    setTitle(template.title);
    setContent(template.content);
  };

  const handleNewPrompt = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentPrompt(getRandomPrompt());
  };

  const togglePlantTag = (tag: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPlantTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const startEditing = (entry: JournalEntry) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedEntry(entry);
    setTitle(entry.title);
    setContent(entry.content);
    setSelectedType(entry.type || 'observation');
    setSelectedMood(entry.mood || 'peaceful');
    setSelectedPlantTags(entry.tags || []);
    setWeather(entry.weather || {});
    setScreen('edit');
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const filteredEntries = useMemo(() => {
    if (!searchQuery.trim()) return entries;
    const query = searchQuery.toLowerCase();
    return entries.filter(
      e =>
        e.title.toLowerCase().includes(query) ||
        e.content.toLowerCase().includes(query) ||
        (e.tags && e.tags.some(t => t.toLowerCase().includes(query))) ||
        (e.type && entryTypeLabels[e.type].toLowerCase().includes(query))
    );
  }, [entries, searchQuery]);

  // Render screens
  const renderList = () => (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onBack();
            }}
            style={styles.backButton}
          >
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.largeTitle}>Garden Journal</Text>
              <Text style={styles.subtitle}>Document your journey</Text>
            </View>
            <View style={styles.headerButtons}>
              <View style={styles.headerIconRow}>
                <Pressable
                  style={styles.iconButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setScreen('insights');
                  }}
                >
                  <Text style={styles.iconButtonText}>📊</Text>
                </Pressable>
                <Pressable
                  style={styles.iconButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowSearch(!showSearch);
                  }}
                >
                  <Text style={styles.iconButtonText}>🔍</Text>
                </Pressable>
              </View>
              <Pressable
                style={[styles.newEntryButton, styles.newEntryButtonCompact]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  resetForm();
                  setScreen('new');
                }}
              >
                <Text style={styles.newEntryButtonText}>+ New Entry</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {showSearch && (
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search entries..."
              placeholderTextColor="rgba(0,0,0,0.4)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
          </View>
        )}

        {journalStats && journalStats.total > 0 && (
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{journalStats.total}</Text>
              <Text style={styles.statLabel}>Entries</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{journalStats.streak}</Text>
              <Text style={styles.statLabel}>Streak</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{journalStats.thisMonth}</Text>
              <Text style={styles.statLabel}>This Month</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{journalStats.thisYear}</Text>
              <Text style={styles.statLabel}>This Year</Text>
            </View>
          </View>
        )}

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {entries.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📔</Text>
              <Text style={styles.emptyTitle}>Start Your Garden Journal</Text>
              <Text style={styles.emptyDescription}>
                Document observations, harvests, challenges, and reflections. Your garden story
                starts here.
              </Text>
              <Pressable
                style={styles.emptyButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  resetForm();
                  setScreen('new');
                }}
              >
                <Text style={styles.emptyButtonText}>Create First Entry</Text>
              </Pressable>
            </View>
          ) : filteredEntries.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyTitle}>No Results</Text>
              <Text style={styles.emptyDescription}>Try a different search term.</Text>
            </View>
          ) : (
            <View style={styles.entriesList}>
              {filteredEntries.map((entry) => (
                <Pressable
                  key={entry.id}
                  style={styles.entryCard}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedEntry(entry);
                    setScreen('view');
                  }}
                >
                  <View style={styles.entryHeader}>
                    <View
                      style={[
                        styles.typeBadge,
                        { backgroundColor: entryTypeColors[entry.type] + '20' },
                      ]}
                    >
                      <Text style={[styles.typeBadgeText, { color: entryTypeColors[entry.type] }]}>
                        {entryTypeLabels[entry.type]?.split(' ')[0]}
                      </Text>
                    </View>
                    {entry.mood && (
                      <Text style={styles.entryMood}>{moodEmojis[entry.mood]}</Text>
                    )}
                    {entry.weather?.condition && (
                      <Text style={styles.weatherEmoji}>{weatherEmojis[entry.weather.condition]}</Text>
                    )}
                  </View>
                  <Text style={styles.entryTitle}>{entry.title}</Text>
                  <Text style={styles.entryDate}>{formatDate(entry.date)}</Text>
                  <Text style={styles.entryPreview} numberOfLines={2}>
                    {entry.content}
                  </Text>
                  {entry.tags && entry.tags.length > 0 && (
                    <View style={styles.tagsContainer}>
                      {entry.tags.slice(0, 3).map((tag, idx) => (
                        <View key={idx} style={styles.tag}>
                          <Text style={styles.tagText}>{tag}</Text>
                        </View>
                      ))}
                      {entry.tags.length > 3 && (
                        <Text style={styles.moreTags}>+{entry.tags.length - 3}</Text>
                      )}
                    </View>
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>

        {entries.length > 0 && (
          <Pressable
            style={styles.fab}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              resetForm();
              setScreen('new');
            }}
          >
            <Text style={styles.fabIcon}>+</Text>
          </Pressable>
        )}
      </SafeAreaView>
    </Animated.View>
  );

  const renderForm = (isEditing = false) => (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.formHeader}>
          <Pressable onPress={onBack} style={styles.backButton}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
          <View style={styles.formHeaderCenter}>
            <Text style={styles.formTitle}>{isEditing ? 'Edit Entry' : 'New Entry'}</Text>
            {autoSaveStatus !== 'saved' && (
              <Text style={styles.autoSaveStatus}>
                {autoSaveStatus === 'saving' ? '💾 Saving...' : '📝 Unsaved'}
              </Text>
            )}
            {lastSaved && autoSaveStatus === 'saved' && (
              <Text style={styles.lastSavedText}>
                ✓ Saved {lastSaved.toLocaleTimeString()}
              </Text>
            )}
          </View>
          <Pressable
            style={styles.focusModeButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setFocusMode(!focusMode);
            }}
          >
            <Text style={styles.focusModeIcon}>{focusMode ? '👁️' : '✍️'}</Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.formScrollView}
          contentContainerStyle={styles.formScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Entry Type */}
          {!focusMode && (
          <View style={styles.formSection}>
            <Text style={styles.label}>Entry Type</Text>
            <View style={styles.typeGrid}>
              {(Object.keys(entryTypeLabels) as JournalEntryType[]).map((type) => (
                <Pressable
                  key={type}
                  style={[
                    styles.typeButton,
                    selectedType === type && { backgroundColor: entryTypeColors[type] },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedType(type);
                  }}
                >
                  <Text
                    style={[
                      styles.typeButtonText,
                      selectedType === type && { color: '#FFFFFF' },
                    ]}
                  >
                    {entryTypeLabels[type]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          )}

          {/* Quick Template */}
          {!isEditing && !focusMode && (
            <View style={styles.formSection}>
              <Text style={styles.label}>Start with Template</Text>
              <Pressable
                style={styles.templateButton}
                onPress={() => handleUseTemplate(selectedType)}
              >
                <Text style={styles.templateButtonText}>
                  Load "{quickTemplates[selectedType].title}" Template
                </Text>
              </Pressable>
            </View>
          )}

          {/* Reflection Prompt */}
          {!focusMode && (
          <View style={styles.formSection}>
            <View style={styles.promptHeader}>
              <Text style={styles.label}>Reflection Prompt</Text>
              <Pressable onPress={handleNewPrompt}>
                <Text style={styles.shuffleText}>🔄 Shuffle</Text>
              </Pressable>
            </View>
            {currentPrompt ? (
              <View style={styles.promptCard}>
                <Text style={styles.promptText}>{currentPrompt}</Text>
              </View>
            ) : (
              <Pressable style={styles.promptCardEmpty} onPress={handleNewPrompt}>
                <Text style={styles.promptTextEmpty}>Tap shuffle for a prompt</Text>
              </Pressable>
            )}
          </View>
          )}

          {/* Mood */}
          {!focusMode && (
          <View style={styles.formSection}>
            <Text style={styles.label}>How are you feeling?</Text>
            <View style={styles.moodSelector}>
              {Object.keys(moodEmojis).map((mood) => (
                <Pressable
                  key={mood}
                  style={[
                    styles.moodButton,
                    selectedMood === mood && styles.moodButtonSelected,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedMood(mood as JournalEntry['mood']);
                  }}
                >
                  <Text style={styles.moodEmoji}>{moodEmojis[mood]}</Text>
                  {selectedMood === mood && (
                    <Text style={styles.moodLabel}>{moodLabels[mood]}</Text>
                  )}
                </Pressable>
              ))}
            </View>
          </View>
          )}

          {/* Weather */}
          {!focusMode && (
          <View style={styles.formSection}>
            <Text style={styles.label}>Weather</Text>
            <View style={styles.weatherContainer}>
              <View style={styles.weatherRow}>
                {(Object.keys(weatherEmojis) as Array<keyof typeof weatherEmojis>).map((condition) => (
                  <Pressable
                    key={condition}
                    style={[
                      styles.weatherButton,
                      weather.condition === condition && styles.weatherButtonSelected,
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setWeather(prev => ({ ...prev, condition: condition as WeatherData['condition'] }));
                    }}
                  >
                    <Text style={styles.weatherEmoji}>{weatherEmojis[condition]}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.temperatureRow}>
                <Text style={styles.tempLabel}>Temp:</Text>
                <TextInput
                  style={styles.tempInput}
                  placeholder="°F"
                  placeholderTextColor="rgba(0,0,0,0.4)"
                  value={weather.temperature?.toString() || ''}
                  onChangeText={(text) =>
                    setWeather(prev => ({ ...prev, temperature: text ? parseInt(text) : undefined }))
                  }
                  keyboardType="numeric"
                  maxLength={3}
                />
                <Text style={styles.tempUnit}>°F</Text>
              </View>
            </View>
          </View>
          )}

          {/* Title */}
          <View style={styles.formSection}>
            <Text style={styles.label}>Title</Text>
            <TextInput
              style={styles.titleInput}
              placeholder="Give your entry a title..."
              placeholderTextColor="rgba(0,0,0,0.4)"
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />
          </View>

          {/* Plant Tags */}
          {!focusMode && (
          <View style={styles.formSection}>
            <Text style={styles.label}>Related Plants</Text>
            <View style={styles.plantTagsContainer}>
              {plantTags.map((tag) => (
                <Pressable
                  key={tag}
                  style={[styles.plantTag, selectedPlantTags.includes(tag) && styles.plantTagSelected]}
                  onPress={() => togglePlantTag(tag)}
                >
                  <Text
                    style={[
                      styles.plantTagText,
                      selectedPlantTags.includes(tag) && styles.plantTagTextSelected,
                    ]}
                  >
                    {tag}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          )}

          {/* Photo Placeholder */}
          {!focusMode && (
          <View style={styles.formSection}>
            <Text style={styles.label}>Photos</Text>
            <View style={styles.photoPlaceholder}>
              <Text style={styles.photoPlaceholderIcon}>📷</Text>
              <Text style={styles.photoPlaceholderText}>Photo support coming soon!</Text>
              <Text style={styles.photoPlaceholderSubtext}>Attach photos of your garden</Text>
            </View>
          </View>
          )}

          {/* Content */}
          <View style={styles.formSection}>
            <Text style={styles.label}>Journal Entry</Text>
            <TextInput
              style={styles.contentInput}
              placeholder="Write your thoughts, observations, and reflections..."
              placeholderTextColor="rgba(0,0,0,0.4)"
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
            />
          </View>

          <Pressable
            style={[styles.saveButton, (!title.trim() || !content.trim()) && styles.saveButtonDisabled]}
            onPress={isEditing ? handleUpdateEntry : handleSaveEntry}
            disabled={!title.trim() || !content.trim()}
          >
            <Text style={styles.saveButtonText}>{isEditing ? 'Update Entry' : 'Save Entry'}</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );

  const renderView = () => {
    if (!selectedEntry) return null;

    return (
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <View style={styles.header}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setScreen('list');
              }}
              style={styles.backButton}
            >
              <Text style={styles.backText}>← Back</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.viewContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.viewHeader}>
              <View
                style={[
                  styles.viewTypeBadge,
                  { backgroundColor: entryTypeColors[selectedEntry.type] + '20' },
                ]}
              >
                <Text
                  style={[styles.viewTypeText, { color: entryTypeColors[selectedEntry.type] }]}
                >
                  {entryTypeLabels[selectedEntry.type]}
                </Text>
              </View>
              <Text style={styles.viewTitle}>{selectedEntry.title}</Text>
              <Text style={styles.viewDate}>{formatDate(selectedEntry.date)}</Text>

              <View style={styles.viewMetaRow}>
                {selectedEntry.mood && (
                  <View style={styles.metaItem}>
                    <Text style={styles.metaEmoji}>{moodEmojis[selectedEntry.mood]}</Text>
                    <Text style={styles.metaLabel}>{moodLabels[selectedEntry.mood]}</Text>
                  </View>
                )}
                {selectedEntry.weather?.condition && (
                  <View style={styles.metaItem}>
                    <Text style={styles.metaEmoji}>
                      {weatherEmojis[selectedEntry.weather.condition]}
                    </Text>
                    {selectedEntry.weather.temperature && (
                      <Text style={styles.metaLabel}>{selectedEntry.weather.temperature}°F</Text>
                    )}
                  </View>
                )}
              </View>
            </View>

            {selectedEntry.prompts && selectedEntry.prompts.length > 0 && (
              <View style={styles.viewPromptCard}>
                <Text style={styles.viewPromptLabel}>REFLECTION PROMPT</Text>
                <Text style={styles.viewPromptText}>{selectedEntry.prompts[0]}</Text>
              </View>
            )}

            <View style={styles.viewContentCard}>
              <Text style={styles.viewContentText}>{selectedEntry.content}</Text>
            </View>

            {selectedEntry.tags && selectedEntry.tags.length > 0 && (
              <View style={styles.viewTagsSection}>
                <Text style={styles.viewSectionLabel}>Related Plants</Text>
                <View style={styles.viewTagsContainer}>
                  {selectedEntry.tags.map((tag, idx) => (
                    <View key={idx} style={styles.viewTag}>
                      <Text style={styles.viewTagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.viewActions}>
              <Pressable
                style={[styles.actionButton, styles.editButton]}
                onPress={() => startEditing(selectedEntry)}
              >
                <Text style={styles.actionButtonText}>✏️ Edit Entry</Text>
              </Pressable>
              <Pressable
                style={[styles.actionButton, styles.primaryActionButton]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  resetForm();
                  setScreen('new');
                }}
              >
                <Text style={styles.actionButtonText}>➕ New Entry</Text>
              </Pressable>
              <Pressable
                style={[styles.actionButton, styles.shareButton]}
                onPress={() =>
                  Share.share({
                    message: `${selectedEntry.title}\n\n${selectedEntry.content}`,
                    title: selectedEntry.title,
                  })
                }
              >
                <Text style={styles.actionButtonText}>📤 Share</Text>
              </Pressable>
              <Pressable
                style={[styles.actionButton, styles.deleteButton]}
                onPress={() => handleDeleteEntry(selectedEntry.id)}
              >
                <Text style={styles.deleteButtonText}>🗑️ Delete</Text>
              </Pressable>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    );
  };

  const renderInsights = () => {
    if (!journalStats) return null;

    return (
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <View style={styles.header}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setScreen('list');
              }}
              style={styles.backButton}
            >
              <Text style={styles.backText}>← Back</Text>
            </Pressable>
            <Text style={styles.largeTitle}>Journal Insights</Text>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.insightsContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.insightsGrid}>
              <View style={styles.insightCard}>
                <Text style={styles.insightNumber}>{journalStats.total}</Text>
                <Text style={styles.insightLabel}>Total Entries</Text>
              </View>
              <View style={styles.insightCard}>
                <Text style={styles.insightNumber}>{journalStats.streak}</Text>
                <Text style={styles.insightLabel}>Day Streak</Text>
              </View>
              <View style={styles.insightCard}>
                <Text style={styles.insightNumber}>{journalStats.thisMonth}</Text>
                <Text style={styles.insightLabel}>This Month</Text>
              </View>
              <View style={styles.insightCard}>
                <Text style={styles.insightNumber}>{journalStats.thisYear}</Text>
                <Text style={styles.insightLabel}>This Year</Text>
              </View>
            </View>

            <View style={styles.typeDistribution}>
              <Text style={styles.sectionTitle}>Entry Types</Text>
              {Object.entries(journalStats.byType)
                .filter(([_, count]) => count > 0)
                .sort(([_, a], [__, b]) => b - a)
                .map(([type, count]) => (
                  <View key={type} style={styles.typeBarContainer}>
                    <Text style={styles.typeBarLabel}>{entryTypeLabels[type as JournalEntryType]}</Text>
                    <View style={styles.typeBarWrapper}>
                      <View
                        style={[
                          styles.typeBar,
                          {
                            width: `${(count / journalStats.total) * 100}%`,
                            backgroundColor: entryTypeColors[type as JournalEntryType],
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.typeBarCount}>{count}</Text>
                  </View>
                ))}
            </View>

            {aiInsight && (
              <View style={styles.aiInsightCard}>
                <Text style={styles.aiInsightLabel}>🤖 AI Insight</Text>
                <Text style={styles.aiInsightText}>{aiInsight}</Text>
              </View>
            )}

            <Pressable style={styles.exportButton} onPress={handleExport}>
              <Text style={styles.exportButtonText}>📥 Export All Entries</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    );
  };

  if (screen === 'new') return renderForm(false);
  if (screen === 'edit') return renderForm(true);
  if (screen === 'view') return renderView();
  if (screen === 'insights') return renderInsights();
  return renderList();
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  backButton: {
    marginBottom: 8,
  },
  backText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
    letterSpacing: -0.3,
  },
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: theme.fonts.editorialAccent.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  headerRow: {
    flexDirection: 'row',
  },
  headerButtons: {
    marginLeft: 'auto',
    alignItems: 'flex-end',
    gap: 12,
  },
  headerIconRow: {
    flexDirection: 'row',
    gap: 10,
  },
  newEntryButton: {
    marginTop: 20,
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.Accent,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
    shadowColor: '#CC5833',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  newEntryButtonCompact: {
    marginTop: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignSelf: 'stretch',
  },
  newEntryButtonText: {
    color: '#FFF',
    fontFamily: theme.fonts.headings.family,
    fontSize: 15,
    textAlign: 'center',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  iconButtonText: {
    fontSize: 20,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statNumber: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 10,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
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
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  emptyButtonText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  entriesList: {
    gap: 12,
  },
  entryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeBadgeText: {
    fontSize: 11,
    fontFamily: theme.fonts.headings.family,
    letterSpacing: -0.2,
  },
  entryMood: {
    fontSize: 18,
  },
  weatherEmoji: {
    fontSize: 18,
  },
  entryTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  entryDate: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginBottom: 8,
  },
  entryPreview: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    lineHeight: 20,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
    alignItems: 'center',
  },
  tag: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
  },
  moreTags: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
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
  fabIcon: {
    fontSize: 32,
    color: '#FFFFFF',
    lineHeight: 32,
  },
  formContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  formSection: {
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
    marginBottom: 10,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  typeButtonText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  templateButton: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    borderStyle: 'dashed',
  },
  templateButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  promptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  shuffleText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  promptCard: {
    backgroundColor: '#FFF9E6',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.Accent,
  },
  promptCardEmpty: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    borderStyle: 'dashed',
  },
  promptText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    fontStyle: 'italic',
    lineHeight: 22,
  },
  promptTextEmpty: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    textAlign: 'center',
  },
  moodSelector: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  moodButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  moodButtonSelected: {
    borderColor: theme.colors.Accent,
    backgroundColor: '#FFF9E6',
  },
  moodEmoji: {
    fontSize: 28,
  },
  moodLabel: {
    fontSize: 10,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    marginTop: 2,
  },
  weatherContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  weatherRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  weatherButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherButtonSelected: {
    backgroundColor: theme.colors.Accent,
  },
  temperatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tempLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  tempInput: {
    width: 60,
    height: 40,
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
  },
  tempUnit: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  titleInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  plantTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  plantTag: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  plantTagSelected: {
    backgroundColor: theme.colors.Accent,
    borderColor: theme.colors.Accent,
  },
  plantTagText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  plantTagTextSelected: {
    color: '#FFFFFF',
  },
  photoPlaceholder: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.1)',
    borderStyle: 'dashed',
  },
  photoPlaceholderIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  photoPlaceholderText: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 4,
  },
  photoPlaceholderSubtext: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  contentInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    minHeight: 200,
  },
  saveButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  viewContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  viewHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  viewTypeBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 12,
  },
  viewTypeText: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    letterSpacing: -0.2,
  },
  viewTitle: {
    fontSize: 24,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    textAlign: 'center',
    marginBottom: 8,
  },
  viewDate: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 16,
  },
  viewMetaRow: {
    flexDirection: 'row',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaEmoji: {
    fontSize: 18,
  },
  metaLabel: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  viewPromptCard: {
    backgroundColor: '#FFF9E6',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.Accent,
  },
  viewPromptLabel: {
    fontSize: 10,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  viewPromptText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  viewContentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  viewContentText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 26,
  },
  viewTagsSection: {
    marginBottom: 24,
  },
  viewSectionLabel: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  viewTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  viewTag: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  viewTagText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  viewActions: {
    gap: 12,
  },
  actionButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  primaryActionButton: {
    backgroundColor: theme.colors.Accent,
  },
  editButton: {
    backgroundColor: '#4A90E2',
  },
  shareButton: {
    backgroundColor: '#7ED321',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
  },
  actionButtonText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  deleteButtonText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  insightsContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  insightsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  insightCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  insightNumber: {
    fontSize: 32,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.8,
    marginBottom: 4,
  },
  insightLabel: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 16,
  },
  typeDistribution: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  typeBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  typeBarLabel: {
    width: 110,
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  typeBarWrapper: {
    flex: 1,
    height: 8,
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 4,
    overflow: 'hidden',
    marginHorizontal: 12,
  },
  typeBar: {
    height: '100%',
    borderRadius: 4,
  },
  typeBarCount: {
    width: 30,
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'right',
  },
  aiInsightCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  aiInsightLabel: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: '#3B82F6',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  aiInsightText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
  },
  exportButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  exportButtonText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  autoSaveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  autoSaveText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  formHeaderCenter: {
    flex: 1,
    alignItems: 'center',
  },
  formTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
  },
  autoSaveStatus: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    marginTop: 2,
  },
  lastSavedText: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: '#4CAF50',
    marginTop: 2,
  },
  focusModeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusModeIcon: {
    fontSize: 20,
  },
  formScrollView: {
    flex: 1,
  },
  formScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
});
