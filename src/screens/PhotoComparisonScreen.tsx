import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  createPhotoComparison,
  getPhotoComparisons,
  getPhotoComparisonsByPlant,
  updatePhotoComparison,
  PhotoComparison,
} from '../services/enhancedReminderService';
import { PhotoCapture } from '../components/PhotoCapture';
import { theme } from '../theme';

interface PhotoComparisonScreenProps {
  onBack: () => void;
}

export function PhotoComparisonScreen({ onBack }: PhotoComparisonScreenProps) {
  const [comparisons, setComparisons] = useState<PhotoComparison[]>([]);
  const [selectedComparison, setSelectedComparison] = useState<PhotoComparison | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPhotoCapture, setShowPhotoCapture] = useState(false);
  const [plantName, setPlantName] = useState('');
  const [beforeNotes, setBeforeNotes] = useState('');
  const [afterNotes, setAfterNotes] = useState('');
  const [photoType, setPhotoType] = useState<'before' | 'after'>('before');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadComparisons();
  }, []);

  const loadComparisons = async () => {
    setLoading(true);
    try {
      const allComparisons = await getPhotoComparisons();
      setComparisons(allComparisons);
    } catch (error) {
      console.error('Failed to load comparisons:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTakeBeforePhoto = () => {
    if (!plantName.trim()) {
      Alert.alert('Error', 'Please enter a plant name first');
      return;
    }

    setPhotoType('before');
    setShowPhotoCapture(true);
  };

  const handleTakeAfterPhoto = () => {
    if (!selectedComparison) return;
    
    setPhotoType('after');
    setShowPhotoCapture(true);
  };

  const handlePhotoCaptured = async (photo: { uri: string; notes?: string }) => {
    setShowPhotoCapture(false);
    
    try {
      if (photoType === 'before') {
        const comparison = await createPhotoComparison(plantName.trim(), {
          uri: photo.uri,
          notes: photo.notes || beforeNotes.trim(),
        });
        
        setComparisons([comparison, ...comparisons]);
        setPlantName('');
        setBeforeNotes('');
        setShowAddForm(false);
        setSelectedComparison(comparison);
      } else if (selectedComparison) {
        const updated = await updatePhotoComparison(selectedComparison.id, {
          uri: photo.uri,
          notes: photo.notes || afterNotes.trim(),
        });
        
        const index = comparisons.findIndex(c => c.id === selectedComparison.id);
        if (index !== -1) {
          const newComparisons = [...comparisons];
          newComparisons[index] = updated;
          setComparisons(newComparisons);
          setSelectedComparison(updated);
        }
        
        setAfterNotes('');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save photo');
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      await loadComparisons();
      return;
    }

    try {
      const filtered = await getPhotoComparisonsByPlant(searchQuery.trim());
      setComparisons(filtered);
    } catch (error) {
      console.error('Failed to search comparisons:', error);
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
  };

  const getProgressColor = (percentage: number): string => {
    if (percentage >= 80) return '#4CAF50';
    if (percentage >= 50) return '#FF9800';
    return '#9E9E9E';
  };

  const displayedComparisons = searchQuery.trim() 
    ? comparisons.filter(c => c.plantName.toLowerCase().includes(searchQuery.toLowerCase()))
    : comparisons;

  if (selectedComparison) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => setSelectedComparison(null)}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.comparisonDetail}>
            <Text style={styles.plantName}>{selectedComparison.plantName}</Text>
            
            <View style={styles.photoSection}>
              <View style={styles.photoCard}>
                <Text style={styles.photoLabel}>📸 Before</Text>
                <Image source={{ uri: selectedComparison.beforePhoto.uri }} style={styles.photo} />
                <Text style={styles.photoDate}>{formatDate(selectedComparison.beforePhoto.date)}</Text>
                {selectedComparison.beforePhoto.notes && (
                  <Text style={styles.photoNotes}>{selectedComparison.beforePhoto.notes}</Text>
                )}
              </View>

              {selectedComparison.afterPhoto ? (
                <View style={styles.photoCard}>
                  <Text style={styles.photoLabel}>📸 After</Text>
                  <Image source={{ uri: selectedComparison.afterPhoto.uri }} style={styles.photo} />
                  <Text style={styles.photoDate}>{formatDate(selectedComparison.afterPhoto.date)}</Text>
                  {selectedComparison.afterPhoto.notes && (
                    <Text style={styles.photoNotes}>{selectedComparison.afterPhoto.notes}</Text>
                  )}
                </View>
              ) : (
                <View style={styles.photoCard}>
                  <Text style={styles.photoLabel}>📸 After</Text>
                  <View style={styles.placeholderPhoto}>
                    <Text style={styles.placeholderText}>Take after photo</Text>
                  </View>
                  <Pressable style={styles.takePhotoButton} onPress={handleTakeAfterPhoto}>
                    <Text style={styles.takePhotoButtonText}>📷 Take Photo</Text>
                  </Pressable>
                  <TextInput
                    style={styles.notesInput}
                    placeholder="Add notes about after photo..."
                    placeholderTextColor="rgba(0,0,0,0.3)"
                    value={afterNotes}
                    onChangeText={setAfterNotes}
                    multiline
                  />
                </View>
              )}
            </View>

            {selectedComparison.afterPhoto && (
              <View style={styles.progressSection}>
                <Text style={styles.progressTitle}>📈 Growth Progress</Text>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { 
                        width: `${selectedComparison.progressPercentage}%`,
                        backgroundColor: getProgressColor(selectedComparison.progressPercentage)
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.progressText}>
                  {selectedComparison.growthDays} days • {selectedComparison.progressPercentage}% growth
                </Text>
              </View>
            )}

            <View style={styles.detailsSection}>
              <Text style={styles.detailsTitle}>📊 Details</Text>
              <Text style={styles.detailText}>
                Growth Period: {selectedComparison.growthDays} days
              </Text>
              <Text style={styles.detailText}>
                Started: {formatDate(selectedComparison.beforePhoto.date)}
              </Text>
              {selectedComparison.afterPhoto && (
                <Text style={styles.detailText}>
                  Completed: {formatDate(selectedComparison.afterPhoto.date)}
                </Text>
              )}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
        <Text style={styles.largeTitle}>Photo Progress</Text>
        <Text style={styles.subtitle}>Track your garden's growth with before/after photos</Text>

        <Pressable
          style={styles.addButton}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowAddForm(!showAddForm);
          }}
        >
          <Text style={styles.addButtonText}>
            {showAddForm ? '✕ Cancel' : '+ New Comparison'}
          </Text>
        </Pressable>

        {showAddForm && (
          <View style={styles.addForm}>
            <Text style={styles.formLabel}>Plant Name</Text>
            <TextInput
              style={styles.formInput}
              placeholder="e.g., Tomatoes, Basil, Roses"
              placeholderTextColor="rgba(0,0,0,0.3)"
              value={plantName}
              onChangeText={setPlantName}
            />
            <Text style={styles.formLabel}>Before Photo Notes</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Add notes about the before photo..."
              placeholderTextColor="rgba(0,0,0,0.3)"
              value={beforeNotes}
              onChangeText={setBeforeNotes}
              multiline
            />
            <Pressable
              style={[styles.submitButton, !plantName.trim() && styles.submitButtonDisabled]}
              onPress={handleTakeBeforePhoto}
              disabled={!plantName.trim()}
            >
              <Text style={styles.submitButtonText}>📷 Take Before Photo</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search plants..."
            placeholderTextColor="rgba(0,0,0,0.3)"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
          />
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading photo comparisons...</Text>
        </View>
      ) : (
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {searchQuery.trim() ? `Search Results (${displayedComparisons.length})` : `All Comparisons (${displayedComparisons.length})`}
            </Text>
            
            {displayedComparisons.map((comparison) => (
              <Pressable
                key={comparison.id}
                style={styles.comparisonCard}
                onPress={() => setSelectedComparison(comparison)}
              >
                <View style={styles.comparisonHeader}>
                  <Text style={styles.comparisonPlantName}>{comparison.plantName}</Text>
                  {comparison.afterPhoto && (
                    <View style={styles.completedBadge}>
                      <Text style={styles.completedText}>✓ Complete</Text>
                    </View>
                  )}
                </View>

                <View style={styles.comparisonPhotos}>
                  <View style={styles.thumbnailContainer}>
                    <Image source={{ uri: comparison.beforePhoto.uri }} style={styles.thumbnail} />
                    <Text style={styles.thumbnailLabel}>Before</Text>
                  </View>
                  
                  <Text style={styles.arrow}>→</Text>
                  
                  {comparison.afterPhoto ? (
                    <View style={styles.thumbnailContainer}>
                      <Image source={{ uri: comparison.afterPhoto.uri }} style={styles.thumbnail} />
                      <Text style={styles.thumbnailLabel}>After</Text>
                    </View>
                  ) : (
                    <View style={styles.thumbnailContainer}>
                      <View style={styles.placeholderThumbnail}>
                        <Text style={styles.placeholderThumbnailText}>?</Text>
                      </View>
                      <Text style={styles.thumbnailLabel}>Pending</Text>
                    </View>
                  )}
                </View>

                <View style={styles.comparisonFooter}>
                  <Text style={styles.comparisonDate}>
                    {formatDate(comparison.beforePhoto.date)}
                  </Text>
                  {comparison.afterPhoto && (
                    <View style={styles.progressIndicator}>
                      <View 
                        style={[
                          styles.progressDot,
                          { backgroundColor: getProgressColor(comparison.progressPercentage) }
                        ]} 
                      />
                      <Text style={styles.progressIndicatorText}>
                        {comparison.growthDays} days
                      </Text>
                    </View>
                  )}
                </View>
              </Pressable>
            ))}

            {displayedComparisons.length === 0 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>📸</Text>
                <Text style={styles.emptyText}>
                  {searchQuery.trim() ? 'No comparisons found' : 'No photo comparisons yet'}
                </Text>
                <Text style={styles.emptySubtext}>
                  {searchQuery.trim() 
                    ? 'Try a different search term'
                    : 'Create your first before/after comparison to track growth'
                  }
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}
      
      {showPhotoCapture && (
        <PhotoCapture
          onPhotoCaptured={handlePhotoCaptured}
          onClose={() => setShowPhotoCapture(false)}
          plantName={photoType === 'before' ? plantName : (selectedComparison?.plantName || '')}
          photoType={photoType}
        />
      )}
    </SafeAreaView>
  );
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
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 16,
  },
  addButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  addButtonText: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  addForm: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  formLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  submitButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  searchContainer: {
    marginBottom: 8,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  comparisonCard: {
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
  comparisonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  comparisonPlantName: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
  },
  completedBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  completedText: {
    fontSize: 12,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  comparisonPhotos: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  thumbnailContainer: {
    alignItems: 'center',
    flex: 1,
  },
  thumbnail: {
    width: 80,
    height: 60,
    borderRadius: 8,
    backgroundColor: theme.colors.InterfaceBG,
  },
  thumbnailLabel: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginTop: 4,
  },
  placeholderThumbnail: {
    width: 80,
    height: 60,
    borderRadius: 8,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderThumbnailText: {
    fontSize: 24,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  arrow: {
    fontSize: 20,
    color: theme.colors.Accent,
    marginHorizontal: 8,
  },
  comparisonFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  comparisonDate: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  progressIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  progressIndicatorText: {
    fontSize: 12,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
  },
  comparisonDetail: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  plantName: {
    fontSize: 28,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 20,
  },
  photoSection: {
    marginBottom: 20,
  },
  photoCard: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  photoLabel: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  photo: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  photoDate: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginTop: 8,
  },
  photoNotes: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    marginTop: 8,
    lineHeight: 20,
  },
  placeholderPhoto: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    backgroundColor: theme.colors.InterfaceBG,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  placeholderText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
  },
  takePhotoButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  takePhotoButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  notesInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  progressSection: {
    marginBottom: 20,
  },
  progressTitle: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
  },
  detailsSection: {
    marginBottom: 20,
  },
  detailsTitle: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  detailText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    marginBottom: 4,
  },
});
