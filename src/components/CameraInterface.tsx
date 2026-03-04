import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Camera, CameraType } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { useEffect, useRef, useState } from 'react';
import { Alert, Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../theme';

interface CameraInterfaceProps {
  onPhotoCaptured: (photo: { uri: string; notes?: string }) => void;
  onClose: () => void;
  plantName?: string;
  photoType?: 'before' | 'after';
}

export function CameraInterface({ 
  onPhotoCaptured, 
  onClose, 
  plantName = '', 
  photoType = 'before' 
}: CameraInterfaceProps) {
  const [hasPermission, setHasPermission] = useState(false);
  const [cameraType, setCameraType] = useState<CameraType>(CameraType.back);
  const [isCapturing, setIsCapturing] = useState(false);
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [flashMode, setFlashMode] = useState<'on' | 'off'>('off');
  const cameraRef = useRef<Camera>(null);

  useEffect(() => {
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    const cameraPermission = await Camera.requestCameraPermissionsAsync();
    const mediaLibraryPermission = await MediaLibrary.requestPermissionsAsync();
    
    setHasPermission(
      cameraPermission.status === 'granted' && 
      mediaLibraryPermission.status === 'granted'
    );
  };

  const takePicture = async () => {
    if (!cameraRef.current || isCapturing) return;

    setIsCapturing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
        exif: false,
      });

      // Save to media library
      await MediaLibrary.saveToLibraryAsync(photo.uri);
      
      // Show notes input if not already shown
      if (!showNotes) {
        setShowNotes(true);
      } else {
        // If notes already shown, capture immediately
        handlePhotoCapture(photo.uri);
      }
    } catch (error) {
      console.error('Failed to take picture:', error);
      Alert.alert('Error', 'Failed to capture photo');
    } finally {
      setIsCapturing(false);
    }
  };

  const handlePhotoCapture = (uri: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onPhotoCaptured({
      uri,
      notes: notes.trim() || undefined,
    });
  };

  const pickFromGallery = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        if (!showNotes) {
          setShowNotes(true);
        } else {
          handlePhotoCapture(result.assets[0].uri);
        }
      }
    } catch (error) {
      console.error('Failed to pick image:', error);
      Alert.alert('Error', 'Failed to select photo');
    }
  };

  const toggleFlash = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFlashMode(flashMode === 'on' ? 'off' : 'on');
  };

  const toggleCamera = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCameraType(current => 
      current === CameraType.back ? CameraType.front : CameraType.back
    );
  };

  if (!hasPermission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            To take photos of your garden, we need access to your camera and photo library.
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

      <View style={styles.cameraContainer}>
        <Camera
          ref={cameraRef}
          style={styles.camera}
          type={cameraType}
          flashMode={flashMode === 'on' ? 'on' : 'off'}
          ratio="4:3"
        />
        
        {/* Camera Controls Overlay */}
        <View style={styles.controlsOverlay}>
          <View style={styles.topControls}>
            <Pressable style={styles.controlButton} onPress={toggleFlash}>
              <Text style={styles.controlButtonText}>
                {flashMode === 'on' ? '⚡' : '🔦'}
              </Text>
            </Pressable>
            <Pressable style={styles.controlButton} onPress={toggleCamera}>
              <Text style={styles.controlButtonText}>🔄</Text>
            </Pressable>
            <Pressable style={styles.controlButton} onPress={pickFromGallery}>
              <Text style={styles.controlButtonText}>🖼️</Text>
            </Pressable>
          </View>

          <View style={styles.bottomControls}>
            <Pressable
              style={[styles.captureButton, isCapturing && styles.captureButtonDisabled]}
              onPress={takePicture}
              disabled={isCapturing}
            >
              <Text style={styles.captureButtonText}>
                {isCapturing ? '⏳' : '📷'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Notes Input */}
      {showNotes && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesTitle}>
            Add notes about this {photoType} photo:
          </Text>
          <TextInput
            style={styles.notesInput}
            placeholder="e.g., Plant looks healthy, new leaves appearing..."
            placeholderTextColor="rgba(0,0,0,0.3)"
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={200}
          />
          <View style={styles.notesButtons}>
            <Pressable
              style={styles.notesCancelButton}
              onPress={() => setShowNotes(false)}
            >
              <Text style={styles.notesCancelButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={styles.notesConfirmButton}
              onPress={() => {
                if (cameraRef.current) {
                  takePicture();
                }
              }}
            >
              <Text style={styles.notesConfirmButtonText}>Use This Photo</Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

// Add TextInput import
import { TextInput } from 'react-native';

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  title: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.8,
    textAlign: 'center',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    width: width,
    height: height * 0.7,
  },
  controlsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    padding: 20,
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignSelf: 'center',
    width: 180,
  },
  bottomControls: {
    alignItems: 'center',
    paddingBottom: 40,
  },
  controlButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlButtonText: {
    fontSize: 20,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.Accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  captureButtonText: {
    fontSize: 30,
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
    color: theme.colors.TextPrimary,
    opacity: 0.8,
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
  notesContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: height * 0.4,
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
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  notesButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  notesCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.Border,
    alignItems: 'center',
  },
  notesCancelButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
  },
  notesConfirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: theme.colors.Accent,
    alignItems: 'center',
  },
  notesConfirmButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
});
