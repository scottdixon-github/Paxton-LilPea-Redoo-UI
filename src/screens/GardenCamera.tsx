import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { analyzeGardenPhoto, getHealthColor, getHealthEmoji, getHealthLabel, PhotoAnalysisResult } from '../services/photoAnalysis';
import { theme } from '../theme';

export function GardenCamera({ onBack, onSendToAI }: { onBack: () => void; onSendToAI: (analysis: PhotoAnalysisResult, imageUri: string) => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<PhotoAnalysisResult | null>(null);
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission]);

  const takePhoto = async () => {
    if (!cameraRef.current) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: true,
      });

      if (photo?.uri) {
        setCapturedImage(photo.uri);
        if (photo.base64) {
          analyzePhoto(photo.base64, photo.uri);
        }
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to capture photo. Please try again.');
    }
  };

  const analyzePhoto = async (base64: string, uri: string) => {
    setIsAnalyzing(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    const result = await analyzeGardenPhoto(base64);

    setIsAnalyzing(false);
    setAnalysis(result);

    if (result) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Analysis Failed', 'Unable to analyze the photo. You can still save it to your journal.');
    }
  };

  const retakePhoto = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCapturedImage(null);
    setAnalysis(null);
  };

  const handleSendToAI = () => {
    if (analysis && capturedImage) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onSendToAI(analysis, capturedImage);
    }
  };

  if (!permission?.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionIcon}>📷</Text>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionText}>
            We need camera access to analyze your garden photos and provide AI-powered insights.
          </Text>
          <Pressable style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </Pressable>
          <Pressable style={styles.backLink} onPress={onBack}>
            <Text style={styles.backLinkText}>← Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // Photo captured - show analysis
  if (capturedImage) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onBack}>
            <Text style={styles.closeText}>← Back</Text>
          </Pressable>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          <Image source={{ uri: capturedImage }} style={styles.capturedImage} />

          {isAnalyzing ? (
            <View style={styles.analyzingContainer}>
              <Text style={styles.analyzingIcon}>🔍</Text>
              <Text style={styles.analyzingText}>Analyzing your garden...</Text>
              <Text style={styles.analyzingSubtext}>Our AI is examining plants, health, and conditions</Text>
            </View>
          ) : analysis ? (
            <View style={styles.analysisContainer}>
              {/* Health Status */}
              <View style={[styles.healthCard, { borderLeftColor: getHealthColor(analysis.health) }]}>
                <Text style={styles.healthEmoji}>{getHealthEmoji(analysis.health)}</Text>
                <View style={styles.healthInfo}>
                  <Text style={[styles.healthLabel, { color: getHealthColor(analysis.health) }]}>
                    {getHealthLabel(analysis.health)}
                  </Text>
                  <Text style={styles.confidenceText}>{analysis.confidence}% confidence</Text>
                </View>
              </View>

              {/* Description */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>What I See</Text>
                <Text style={styles.sectionText}>{analysis.description}</Text>
              </View>

              {/* Plants Identified */}
              {analysis.plants.length > 0 && (
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Plants Identified</Text>
                  <View style={styles.plantList}>
                    {analysis.plants.map((plant, idx) => (
                      <View key={idx} style={styles.plantBadge}>
                        <Text style={styles.plantBadgeText}>🌿 {plant}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Growing Stage */}
              {analysis.growingStage && (
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Growing Stage</Text>
                  <Text style={styles.stageText}>{analysis.growingStage}</Text>
                </View>
              )}

              {/* Issues */}
              {analysis.issues.length > 0 && (
                <View style={[styles.sectionCard, styles.issuesCard]}>
                  <Text style={[styles.sectionTitle, styles.issuesTitle]}>Issues Detected</Text>
                  {analysis.issues.map((issue, idx) => (
                    <View key={idx} style={styles.issueItem}>
                      <Text style={styles.issueIcon}>⚠️</Text>
                      <Text style={styles.issueText}>{issue}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Recommendations */}
              {analysis.recommendations.length > 0 && (
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Recommendations</Text>
                  {analysis.recommendations.map((rec, idx) => (
                    <View key={idx} style={styles.recItem}>
                      <Text style={styles.recIcon}>💡</Text>
                      <Text style={styles.recText}>{rec}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <Pressable style={styles.retakeButton} onPress={retakePhoto}>
                  <Text style={styles.retakeButtonText}>📷 Take Another Photo</Text>
                </Pressable>

                <Pressable style={styles.aiButton} onPress={handleSendToAI}>
                  <Text style={styles.aiButtonText}>🤖 Discuss with AI Agent</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.analysisContainer}>
              <Text style={styles.noAnalysisText}>Unable to analyze photo</Text>
              <Pressable style={styles.retakeButton} onPress={retakePhoto}>
                <Text style={styles.retakeButtonText}>Try Again</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Camera view
  return (
    <SafeAreaView style={styles.container}>
      <CameraView style={styles.camera} ref={cameraRef}>
        <View style={styles.cameraOverlay}>
          <View style={styles.cameraHeader}>
            <Pressable onPress={onBack}>
              <Text style={styles.closeText}>← Back</Text>
            </Pressable>
          </View>

          <View style={styles.cameraFooter}>
            <View style={styles.instructionCard}>
              <Text style={styles.instructionTitle}>📸 Capture Your Garden</Text>
              <Text style={styles.instructionText}>
                Take a clear photo of your plants for AI analysis. Include any concerning areas for
                better recommendations.
              </Text>
            </View>

            <Pressable style={styles.captureButton} onPress={takePhoto}>
              <View style={styles.captureButtonInner} />
            </Pressable>
          </View>
        </View>
      </CameraView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cameraHeader: {
    padding: 20,
    paddingTop: 8,
  },
  closeText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  cameraFooter: {
    padding: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  instructionCard: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    maxWidth: 300,
  },
  instructionTitle: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    marginBottom: 6,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: 18,
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButtonInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  capturedImage: {
    width: '100%',
    height: 300,
    resizeMode: 'cover',
  },
  analyzingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  analyzingIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  analyzingText: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  analyzingSubtext: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
  },
  analysisContainer: {
    padding: 20,
    gap: 16,
  },
  healthCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  healthEmoji: {
    fontSize: 32,
    marginRight: 12,
  },
  healthInfo: {
    flex: 1,
  },
  healthLabel: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    marginBottom: 2,
  },
  confidenceText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  sectionText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
  },
  plantList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  plantBadge: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  plantBadgeText: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  stageText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  issuesCard: {
    backgroundColor: '#FFF5F5',
  },
  issuesTitle: {
    color: '#D0021B',
  },
  issueItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  issueIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  issueText: {
    flex: 1,
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
  },
  recItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  recIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  recText: {
    flex: 1,
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
  },
  actionButtons: {
    gap: 12,
    marginTop: 8,
  },
  retakeButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  retakeButtonText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
  },
  aiButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  aiButtonText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  noAnalysisText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
    marginVertical: 40,
  },
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  permissionIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  permissionTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  permissionButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  permissionButtonText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  backLink: {
    marginTop: 20,
  },
  backLinkText: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
  },
});
