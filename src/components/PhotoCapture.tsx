import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../theme';

interface PhotoCaptureProps {
  onPhotoCaptured: (photo: { uri: string; notes?: string }) => void;
  onClose: () => void;
  plantName?: string;
  photoType?: 'before' | 'after';
}

export function PhotoCapture({ 
  onPhotoCaptured, 
  onClose, 
  plantName = '', 
  photoType = 'before' 
}: PhotoCaptureProps) {
  const [hasPermission, setHasPermission] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    try {
      const mediaLibraryPermission = await MediaLibrary.requestPermissionsAsync();
      setHasPermission(mediaLibraryPermission.status === 'granted');
    } catch (error) {
      console.log('Media library permission failed (expected in Expo Go):', error);
      // Set permission to true anyway for Expo Go compatibility
      setHasPermission(true);
    }
  };

  const takePhoto = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      // Haptics not available, continue anyway
    }
    
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCapturedPhoto(result.assets[0].uri);
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (error) {
          // Haptics not available, continue anyway
        }
      }
    } catch (error) {
      console.error('Failed to take photo:', error);
      Alert.alert('Error', 'Failed to capture photo');
    }
  };

  const pickFromGallery = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      // Haptics not available, continue anyway
    }
    
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCapturedPhoto(result.assets[0].uri);
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (error) {
          // Haptics not available, continue anyway
        }
      }
    } catch (error) {
      console.error('Failed to pick image:', error);
      Alert.alert('Error', 'Failed to select photo');
    }
  };

  const handleConfirm = async () => {
    if (!capturedPhoto) return;

    setIsLoading(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) {
      // Haptics not available, continue anyway
    }

    try {
      // Save to media library (optional for Expo Go compatibility)
      try {
        await MediaLibrary.saveToLibraryAsync(capturedPhoto);
      } catch (mediaError) {
        console.log('Media library save failed (expected in Expo Go):', mediaError);
        // Continue anyway - the photo is still captured
      }
      
      // Call the callback with photo and notes
      onPhotoCaptured({
        uri: capturedPhoto,
        notes: notes.trim() || undefined,
      });
    } catch (error) {
      console.error('Failed to save photo:', error);
      Alert.alert('Error', 'Failed to save photo');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetake = () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      // Haptics not available, continue anyway
    }
    setCapturedPhoto(null);
    setNotes('');
  };

  if (!hasPermission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>Photo Library Permission Required</Text>
          <Text style={styles.permissionText}>
            To save photos of your garden, we need access to your photo library.
          </Text>
          <Pressable style={styles.permissionButton} onPress={requestPermissions}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </Pressable>
          <Pressable style={styles.cancelButton} onPress={onClose}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>✕</Text>
        </Pressable>
        <Text style={styles.title}>
          {photoType === 'before' ? '📸 Before Photo' : '📸 After Photo'}
        </Text>
        {plantName && <Text style={styles.subtitle}>{plantName}</Text>}
      </View>

      {!capturedPhoto ? (
        <View style={styles.captureContainer}>
          <View style={styles.photoOptions}>
            <Pressable style={styles.photoOption} onPress={takePhoto}>
              <Text style={styles.photoOptionIcon}>📷</Text>
              <Text style={styles.photoOptionText}>Take Photo</Text>
            </Pressable>
            <Pressable style={styles.photoOption} onPress={pickFromGallery}>
              <Text style={styles.photoOptionIcon}>🖼️</Text>
              <Text style={styles.photoOptionText}>Choose from Gallery</Text>
            </Pressable>
          </View>
          
          <View style={styles.tipsContainer}>
            <Text style={styles.tipsTitle}>📸 Photography Tips</Text>
            <ScrollView style={styles.tipsList}>
              <Text style={styles.tip}>• Take photos in good lighting</Text>
              <Text style={styles.tip}>• Include the entire plant in frame</Text>
              <Text style={styles.tip}>• Use consistent angles for comparison</Text>
              <Text style={styles.tip}>• Include a size reference (coin, ruler)</Text>
              <Text style={styles.tip}>• Take photos at the same time of day</Text>
              <Text style={styles.tip}>• Focus on key growth areas</Text>
            </ScrollView>
          </View>
        </View>
      ) : (
        <View style={styles.previewContainer}>
          <View style={styles.photoPreview}>
            <Image source={{ uri: capturedPhoto }} style={styles.previewImage} />
          </View>
          
          <View style={styles.notesContainer}>
            <Text style={styles.notesTitle}>
              Add notes about this {photoType} photo:
            </Text>
            <TextInput
              style={styles.notesInput}
              placeholder={
                photoType === 'before' 
                  ? "e.g., Just planted, small seedling, first leaves appearing..."
                  : "e.g., Much bigger now, flowers blooming, ready to harvest..."
              }
              placeholderTextColor="rgba(0,0,0,0.3)"
              value={notes}
              onChangeText={setNotes}
              multiline
              maxLength={200}
            />
          </View>

          <View style={styles.actionButtons}>
            <Pressable style={styles.retakeButton} onPress={handleRetake}>
              <Text style={styles.retakeButtonText}>🔄 Retake</Text>
            </Pressable>
            <Pressable 
              style={[styles.confirmButton, isLoading && styles.confirmButtonDisabled]} 
              onPress={handleConfirm}
              disabled={isLoading}
            >
              <Text style={styles.confirmButtonText}>
                {isLoading ? '⏳ Saving...' : '✓ Use This Photo'}
              </Text>
            </Pressable>
          </View>
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.Border,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.Surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: theme.colors.TextPrimary,
  },
  title: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.TextSecondary,
    textAlign: 'center',
  },
  captureContainer: {
    flex: 1,
    padding: 20,
  },
  photoOptions: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 32,
  },
  photoOption: {
    flex: 1,
    backgroundColor: theme.colors.Surface,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    ...theme.shadows.medium,
  },
  photoOptionIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  photoOptionText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
  },
  tipsContainer: {
    flex: 1,
    backgroundColor: theme.colors.Surface,
    borderRadius: 12,
    padding: 16,
    ...theme.shadows.medium,
  },
  tipsTitle: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  tipsList: {
    flex: 1,
  },
  tip: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextSecondary,
    marginBottom: 8,
    lineHeight: 20,
  },
  previewContainer: {
    flex: 1,
    padding: 20,
  },
  photoPreview: {
    backgroundColor: theme.colors.Surface,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
    ...theme.shadows.medium,
  },
  previewImage: {
    width: '100%',
    height: 300,
    resizeMode: 'cover',
  },
  notesContainer: {
    backgroundColor: theme.colors.Surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    ...theme.shadows.medium,
  },
  notesTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  notesInput: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  retakeButton: {
    flex: 1,
    backgroundColor: theme.colors.Surface,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.Border,
  },
  retakeButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  permissionTitle: {
    fontSize: 24,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  permissionText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextSecondary,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  permissionButton: {
    backgroundColor: theme.colors.Accent,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  permissionButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  cancelButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
});
