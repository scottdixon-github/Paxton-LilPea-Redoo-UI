import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getCurrentLocation } from '../services/locationService';
import { createPlantSpecificReminder } from '../services/enhancedReminderService';
import { theme } from '../theme';

interface InteractiveOnboardingScreenProps {
  onComplete: () => void;
}

interface OnboardingData {
  gardenerName: string;
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  gardenType: 'container' | 'raised_bed' | 'in_ground' | 'mixed';
  gardenSize: 'small' | 'medium' | 'large';
  primaryGoals: string[];
  favoritePlants: string[];
  location: string;
  hardinessZone: string;
}

export function InteractiveOnboardingScreen({ onComplete }: InteractiveOnboardingScreenProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({
    gardenerName: '',
    experienceLevel: 'beginner',
    gardenType: 'container',
    gardenSize: 'small',
    primaryGoals: [],
    favoritePlants: [],
    location: '',
    hardinessZone: '',
  });
  const [loading, setLoading] = useState(false);
  const [progress] = useState(new Animated.Value(0));

  const steps = [
    {
      id: 'welcome',
      title: 'Welcome to Paxton\'s Garden! 🌱',
      subtitle: 'Let\'s personalize your gardening experience',
      component: WelcomeStep,
    },
    {
      id: 'name',
      title: 'What should we call you?',
      subtitle: 'We\'ll personalize your experience',
      component: NameStep,
    },
    {
      id: 'experience',
      title: 'What\'s your gardening experience?',
      subtitle: 'This helps us tailor recommendations',
      component: ExperienceStep,
    },
    {
      id: 'garden',
      title: 'Tell us about your garden',
      subtitle: 'Space, type, and setup',
      component: GardenStep,
    },
    {
      id: 'goals',
      title: 'What are your gardening goals?',
      subtitle: 'Choose all that apply',
      component: GoalsStep,
    },
    {
      id: 'plants',
      title: 'What do you want to grow?',
      subtitle: 'Your favorite plants and vegetables',
      component: PlantsStep,
    },
    {
      id: 'location',
      title: 'Where is your garden located?',
      subtitle: 'We\'ll use this for personalized advice',
      component: LocationStep,
    },
    {
      id: 'setup',
      title: 'Setting up your garden...',
      subtitle: 'Creating your personalized experience',
      component: SetupStep,
    },
  ];

  useEffect(() => {
    Animated.timing(progress, {
      toValue: (currentStep / (steps.length - 1)) * 100,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [currentStep]);

  const handleNext = async () => {
    if (currentStep < steps.length - 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Save onboarding data
      await saveOnboardingData(onboardingData);
      
      // Create initial reminders based on preferences
      await createInitialReminders(onboardingData);
      
      setTimeout(() => {
        onComplete();
      }, 2000);
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      setLoading(false);
    }
  };

  const saveOnboardingData = async (data: OnboardingData) => {
    // Save to AsyncStorage for future use
    const onboardingComplete = {
      completed: true,
      data,
      completedAt: new Date().toISOString(),
    };
    // Implementation would save to AsyncStorage
  };

  const createInitialReminders = async (data: OnboardingData) => {
    // Create sample reminders based on user preferences
    if (data.favoritePlants.length > 0) {
      for (const plant of data.favoritePlants.slice(0, 3)) {
        await createPlantSpecificReminder(
          plant,
          'vegetable',
          'watering',
          new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days from now
          {
            plantName: plant,
            plantType: 'vegetable',
            waterRequirement: 'medium',
            sunRequirement: 'full',
            soilMoisture: 'moist',
            growthStage: 'seedling',
          }
        );
      }
    }
  };

  const CurrentStepComponent = steps[currentStep].component;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.progressContainer}>
          <Text style={styles.stepIndicator}>
            Step {currentStep + 1} of {steps.length}
          </Text>
          <View style={styles.progressBar}>
            <Animated.View 
              style={[
                styles.progressFill,
                { width: progress }
              ]} 
            />
          </View>
        </View>
        
        {currentStep > 0 && (
          <Pressable style={styles.backButton} onPress={handleBack}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
        )}
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.title}>{steps[currentStep].title}</Text>
          <Text style={styles.subtitle}>{steps[currentStep].subtitle}</Text>
          
          <CurrentStepComponent
            data={onboardingData}
            onUpdate={setOnboardingData}
            onNext={handleNext}
            onComplete={handleComplete}
            loading={loading}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Step Components
function WelcomeStep({ onNext }: { onNext: () => void }) {
  return (
    <View style={styles.stepContent}>
      <View style={styles.welcomeCard}>
        <Text style={styles.welcomeIcon}>🌱</Text>
        <Text style={styles.welcomeTitle}>Your Personal Garden Assistant</Text>
        <Text style={styles.welcomeText}>
          Paxton's Garden helps you plan, track, and optimize your garden with personalized advice, 
          weather-based reminders, and a supportive community.
        </Text>
        <View style={styles.featuresList}>
          <Text style={styles.featureItem}>🌤️ Weather-adjusted reminders</Text>
          <Text style={styles.featureItem}>📊 Garden growth tracking</Text>
          <Text style={styles.featureItem}>💬 Community support</Text>
          <Text style={styles.featureItem}>📱 Expert guidance</Text>
        </View>
      </View>
      
      <Pressable style={styles.nextButton} onPress={onNext}>
        <Text style={styles.nextButtonText}>Get Started →</Text>
      </Pressable>
    </View>
  );
}

function NameStep({ 
  data, 
  onUpdate, 
  onNext 
}: { 
  data: OnboardingData; 
  onUpdate: (data: OnboardingData) => void; 
  onNext: () => void; 
}) {
  return (
    <View style={styles.stepContent}>
      <View style={styles.inputCard}>
        <Text style={styles.inputLabel}>Your Name</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Enter your name"
          placeholderTextColor="rgba(0,0,0,0.3)"
          value={data.gardenerName}
          onChangeText={(text) => onUpdate({ ...data, gardenerName: text })}
          autoFocus
        />
        <Text style={styles.inputHint}>
          This helps us personalize your experience and recommendations
        </Text>
      </View>
      
      <Pressable 
        style={[styles.nextButton, !data.gardenerName.trim() && styles.nextButtonDisabled]} 
        onPress={onNext}
        disabled={!data.gardenerName.trim()}
      >
        <Text style={styles.nextButtonText}>Continue →</Text>
      </Pressable>
    </View>
  );
}

function ExperienceStep({ 
  data, 
  onUpdate, 
  onNext 
}: { 
  data: OnboardingData; 
  onUpdate: (data: OnboardingData) => void; 
  onNext: () => void; 
}) {
  const levels = [
    { value: 'beginner', label: 'Beginner', icon: '🌱', description: 'Just starting out' },
    { value: 'intermediate', label: 'Intermediate', icon: '🌿', description: 'Some experience' },
    { value: 'advanced', label: 'Advanced', icon: '🌳', description: 'Experienced gardener' },
  ] as const;

  return (
    <View style={styles.stepContent}>
      <View style={styles.optionsCard}>
        {levels.map((level) => (
          <Pressable
            key={level.value}
            style={[
              styles.optionCard,
              data.experienceLevel === level.value && styles.optionCardSelected
            ]}
            onPress={() => onUpdate({ ...data, experienceLevel: level.value })}
          >
            <Text style={styles.optionIcon}>{level.icon}</Text>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>{level.label}</Text>
              <Text style={styles.optionDescription}>{level.description}</Text>
            </View>
            {data.experienceLevel === level.value && (
              <Text style={styles.selectedIndicator}>✓</Text>
            )}
          </Pressable>
        ))}
      </View>
      
      <Pressable style={styles.nextButton} onPress={onNext}>
        <Text style={styles.nextButtonText}>Continue →</Text>
      </Pressable>
    </View>
  );
}

function GardenStep({ 
  data, 
  onUpdate, 
  onNext 
}: { 
  data: OnboardingData; 
  onUpdate: (data: OnboardingData) => void; 
  onNext: () => void; 
}) {
  const gardenTypes = [
    { value: 'container', label: 'Container Garden', icon: '🪴' },
    { value: 'raised_bed', label: 'Raised Bed', icon: '📦' },
    { value: 'in_ground', label: 'In-Ground', icon: '🌍' },
    { value: 'mixed', label: 'Mixed Setup', icon: '🔄' },
  ] as const;

  const sizes = [
    { value: 'small', label: 'Small', description: 'Balcony or small space' },
    { value: 'medium', label: 'Medium', description: 'Backyard garden' },
    { value: 'large', label: 'Large', description: 'Multiple garden areas' },
  ] as const;

  return (
    <View style={styles.stepContent}>
      <Text style={styles.sectionTitle}>Garden Type</Text>
      <View style={styles.optionsCard}>
        {gardenTypes.map((type) => (
          <Pressable
            key={type.value}
            style={[
              styles.optionCard,
              data.gardenType === type.value && styles.optionCardSelected
            ]}
            onPress={() => onUpdate({ ...data, gardenType: type.value })}
          >
            <Text style={styles.optionIcon}>{type.icon}</Text>
            <Text style={styles.optionTitle}>{type.label}</Text>
            {data.gardenType === type.value && (
              <Text style={styles.selectedIndicator}>✓</Text>
            )}
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Garden Size</Text>
      <View style={styles.optionsCard}>
        {sizes.map((size) => (
          <Pressable
            key={size.value}
            style={[
              styles.optionCard,
              data.gardenSize === size.value && styles.optionCardSelected
            ]}
            onPress={() => onUpdate({ ...data, gardenSize: size.value })}
          >
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>{size.label}</Text>
              <Text style={styles.optionDescription}>{size.description}</Text>
            </View>
            {data.gardenSize === size.value && (
              <Text style={styles.selectedIndicator}>✓</Text>
            )}
          </Pressable>
        ))}
      </View>
      
      <Pressable style={styles.nextButton} onPress={onNext}>
        <Text style={styles.nextButtonText}>Continue →</Text>
      </Pressable>
    </View>
  );
}

function GoalsStep({ 
  data, 
  onUpdate, 
  onNext 
}: { 
  data: OnboardingData; 
  onUpdate: (data: OnboardingData) => void; 
  onNext: () => void; 
}) {
  const goals = [
    'Fresh vegetables',
    'Beautiful flowers',
    'Herbs for cooking',
    'Sustainable living',
    'Family activity',
    'Stress relief',
    'Learning new skills',
    'Community connection',
  ];

  const toggleGoal = (goal: string) => {
    const newGoals = data.primaryGoals.includes(goal)
      ? data.primaryGoals.filter(g => g !== goal)
      : [...data.primaryGoals, goal];
    onUpdate({ ...data, primaryGoals: newGoals });
  };

  return (
    <View style={styles.stepContent}>
      <View style={styles.multiSelectCard}>
        {goals.map((goal) => (
          <Pressable
            key={goal}
            style={[
              styles.multiSelectOption,
              data.primaryGoals.includes(goal) && styles.multiSelectOptionSelected
            ]}
            onPress={() => toggleGoal(goal)}
          >
            <Text style={styles.multiSelectText}>{goal}</Text>
            {data.primaryGoals.includes(goal) && (
              <Text style={styles.selectedIndicator}>✓</Text>
            )}
          </Pressable>
        ))}
      </View>
      
      <Pressable style={styles.nextButton} onPress={onNext}>
        <Text style={styles.nextButtonText}>Continue →</Text>
      </Pressable>
    </View>
  );
}

function PlantsStep({ 
  data, 
  onUpdate, 
  onNext 
}: { 
  data: OnboardingData; 
  onUpdate: (data: OnboardingData) => void; 
  onNext: () => void; 
}) {
  const popularPlants = [
    'Tomatoes', 'Lettuce', 'Peppers', 'Carrots', 'Basil', 'Mint',
    'Strawberries', 'Zucchini', 'Cucumbers', 'Beans', 'Spinach', 'Kale',
    'Roses', 'Sunflowers', 'Lavender', 'Marigolds', 'Succulents',
  ];

  const togglePlant = (plant: string) => {
    const newPlants = data.favoritePlants.includes(plant)
      ? data.favoritePlants.filter(p => p !== plant)
      : [...data.favoritePlants, plant];
    onUpdate({ ...data, favoritePlants: newPlants });
  };

  return (
    <View style={styles.stepContent}>
      <Text style={styles.sectionSubtitle}>Select your favorite plants (we'll customize reminders)</Text>
      <View style={styles.multiSelectCard}>
        {popularPlants.map((plant) => (
          <Pressable
            key={plant}
            style={[
              styles.multiSelectOption,
              data.favoritePlants.includes(plant) && styles.multiSelectOptionSelected
            ]}
            onPress={() => togglePlant(plant)}
          >
            <Text style={styles.multiSelectText}>{plant}</Text>
            {data.favoritePlants.includes(plant) && (
              <Text style={styles.selectedIndicator}>✓</Text>
            )}
          </Pressable>
        ))}
      </View>
      
      <Pressable style={styles.nextButton} onPress={onNext}>
        <Text style={styles.nextButtonText}>Continue →</Text>
      </Pressable>
    </View>
  );
}

function LocationStep({ 
  data, 
  onUpdate, 
  onNext 
}: { 
  data: OnboardingData; 
  onUpdate: (data: OnboardingData) => void; 
  onNext: () => void; 
}) {
  const [detecting, setDetecting] = useState(false);

  const detectLocation = async () => {
    setDetecting(true);
    try {
      const location = await getCurrentLocation();
      if (location) {
        onUpdate({
          ...data,
          location: location.city || 'Unknown',
          hardinessZone: location.hardinessZone || 'Unknown',
        });
      }
    } catch (error) {
      console.error('Failed to detect location:', error);
    } finally {
      setDetecting(false);
    }
  };

  return (
    <View style={styles.stepContent}>
      <View style={styles.inputCard}>
        <Text style={styles.inputLabel}>Your Location</Text>
        <Pressable style={styles.detectButton} onPress={detectLocation} disabled={detecting}>
          <Text style={styles.detectButtonText}>
            {detecting ? '📍 Detecting...' : '📍 Auto-detect Location'}
          </Text>
        </Pressable>
        
        <TextInput
          style={styles.textInput}
          placeholder="City, State or ZIP code"
          placeholderTextColor="rgba(0,0,0,0.3)"
          value={data.location}
          onChangeText={(text) => onUpdate({ ...data, location: text })}
        />
        
        <TextInput
          style={styles.textInput}
          placeholder="Hardiness Zone (e.g., 7a, 9b)"
          placeholderTextColor="rgba(0,0,0,0.3)"
          value={data.hardinessZone}
          onChangeText={(text) => onUpdate({ ...data, hardinessZone: text })}
        />
        
        <Text style={styles.inputHint}>
          This helps us provide zone-specific planting advice and weather-based reminders
        </Text>
      </View>
      
      <Pressable style={styles.nextButton} onPress={onNext}>
        <Text style={styles.nextButtonText}>Continue →</Text>
      </Pressable>
    </View>
  );
}

function SetupStep({ 
  data, 
  onComplete, 
  loading 
}: { 
  data: OnboardingData; 
  onComplete: () => void; 
  loading: boolean; 
}) {
  return (
    <View style={styles.stepContent}>
      <View style={styles.setupCard}>
        <Text style={styles.setupIcon}>🎉</Text>
        <Text style={styles.setupTitle}>Almost Done!</Text>
        <Text style={styles.setupText}>
          We\'re setting up your personalized garden experience with:
        </Text>
        
        <View style={styles.setupFeatures}>
          <Text style={styles.setupFeature}>✓ Weather-adjusted reminders</Text>
          <Text style={styles.setupFeature}>✓ {data.favoritePlants.length} plant-specific care tips</Text>
          <Text style={styles.setupFeature}>✓ {data.primaryGoals.length} personalized goals</Text>
          <Text style={styles.setupFeature}>✓ Zone {data.hardinessZone} recommendations</Text>
        </View>
        
        <Pressable 
          style={[styles.completeButton, loading && styles.completeButtonDisabled]} 
          onPress={onComplete}
          disabled={loading}
        >
          <Text style={styles.completeButtonText}>
            {loading ? 'Setting up...' : 'Start Gardening! 🌱'}
          </Text>
        </Pressable>
      </View>
    </View>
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
  progressContainer: {
    marginBottom: 16,
  },
  stepIndicator: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.Accent,
    borderRadius: 2,
  },
  backButton: {
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 17,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 32,
  },
  stepContent: {
    flex: 1,
  },
  welcomeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 32,
  },
  welcomeIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  welcomeTitle: {
    fontSize: 22,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  welcomeText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  featuresList: {
    alignSelf: 'stretch',
  },
  featureItem: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 32,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  textInput: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    marginBottom: 12,
  },
  inputHint: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  detectButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  detectButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  optionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 32,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: theme.colors.InterfaceBG,
  },
  optionCardSelected: {
    backgroundColor: '#FFF3E0',
    borderWidth: 2,
    borderColor: theme.colors.Accent,
  },
  optionIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
  },
  selectedIndicator: {
    fontSize: 18,
    color: theme.colors.Accent,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 16,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.7,
    marginBottom: 16,
  },
  multiSelectCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 32,
  },
  multiSelectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: theme.colors.InterfaceBG,
  },
  multiSelectOptionSelected: {
    backgroundColor: '#FFF3E0',
    borderWidth: 2,
    borderColor: theme.colors.Accent,
  },
  multiSelectText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
  },
  setupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  setupIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  setupTitle: {
    fontSize: 24,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  setupText: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 24,
  },
  setupFeatures: {
    alignSelf: 'stretch',
    marginBottom: 32,
  },
  setupFeature: {
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
  },
  nextButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  nextButtonText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  completeButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  completeButtonDisabled: {
    opacity: 0.5,
  },
  completeButtonText: {
    fontSize: 18,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
});
