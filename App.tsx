import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  CormorantGaramond_600SemiBold_Italic,
  useFonts as useCormorantFonts,
} from '@expo-google-fonts/cormorant-garamond';
import { IBMPlexMono_500Medium, useFonts as useIbmPlexFonts } from '@expo-google-fonts/ibm-plex-mono';
import {
  PlusJakartaSans_700Bold,
  useFonts as usePlusJakartaFonts,
} from '@expo-google-fonts/plus-jakarta-sans';

import { TabBar } from './src/components/TabBar';
import { AIChatScreen } from './src/screens/AIChatScreen';
import { GardenPlannerScreen } from './src/screens/GardenPlannerScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { IntroExperience } from './src/screens/OnboardingFlow';
import { JournalScreen } from './src/screens/JournalScreen';
import { LocationWeatherScreen } from './src/screens/LocationWeatherScreen';
import { MindfulScreen } from './src/screens/MindfulScreen';
import { SeasonalGuideScreen } from './src/screens/SeasonalGuideScreen';
import { TutorialScreen } from './src/screens/TutorialScreen';
import { initializeDefaultGarden } from './src/services/gardenPlannerStorage';
import { theme } from './src/theme';

SplashScreen.preventAutoHideAsync();

export default function App() {
  const [plusJakartaLoaded] = usePlusJakartaFonts({
    PlusJakartaSans_700Bold,
  });

  const [cormorantLoaded] = useCormorantFonts({
    CormorantGaramond_600SemiBold_Italic,
  });

  const [ibmPlexLoaded] = useIbmPlexFonts({
    IBMPlexMono_500Medium,
  });

  const [activeTab, setActiveTab] = useState('home');
  const [isLoadingIntroState, setIsLoadingIntroState] = useState(true);
  const [hasCompletedIntro, setHasCompletedIntro] = useState(false);

  const fontsLoaded = plusJakartaLoaded && cormorantLoaded && ibmPlexLoaded;

  // Initialize default garden on first launch
  useEffect(() => {
    if (!fontsLoaded) return;

    const run = async () => {
      await initializeDefaultGarden();
      const stored = await AsyncStorage.getItem('paxtons_garden_onboarding_complete');
      setHasCompletedIntro(stored === 'true');
      setIsLoadingIntroState(false);
    };

    run();
  }, [fontsLoaded]);

  const onLayoutRootView = useCallback(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded || isLoadingIntroState) {
    return null;
  }

  const handleOnboardingComplete = async () => {
    await AsyncStorage.setItem('paxtons_garden_onboarding_complete', 'true');
    setHasCompletedIntro(true);
  };

  const renderScreen = () => {
    switch (activeTab) {
      case 'home':
        return <HomeScreen onNavigate={setActiveTab} />;
      case 'garden':
        return <GardenPlannerScreen onBack={() => setActiveTab('home')} onNavigate={setActiveTab} />;
      case 'weather':
        return <LocationWeatherScreen onBack={() => setActiveTab('home')} />;
      case 'ai':
        return <AIChatScreen onBack={() => setActiveTab('home')} />;
      case 'journal':
        return <JournalScreen onBack={() => setActiveTab('home')} />;
      case 'mindful':
        return <MindfulScreen />;
      case 'tutorials':
        return <TutorialScreen onBack={() => setActiveTab('home')} />;
      case 'seasonal':
        return <SeasonalGuideScreen onBack={() => setActiveTab('home')} />;
      default:
        return <HomeScreen onNavigate={setActiveTab} />;
    }
  };

  return (
    <GestureHandlerRootView style={styles.rootView}>
      <SafeAreaProvider>
        <View style={styles.container} onLayout={onLayoutRootView}>
          {hasCompletedIntro ? (
            <>
              {renderScreen()}
              <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
            </>
          ) : (
            <IntroExperience onSplashFinished={() => {}} onComplete={handleOnboardingComplete} />
          )}
          <StatusBar style="dark" />
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  rootView: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
});
