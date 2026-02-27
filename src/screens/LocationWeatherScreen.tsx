import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getCurrentLocation, LocationData, getPlantingAdviceByZone, calculateHardinessZone } from '../services/locationService';
import { setLocationSharingEnabled, getLocationSharingEnabled, getManualLocation, setManualLocation, ManualLocation } from '../services/locationPreferences';
import {
  getCurrentWeather,
  getCurrentWeatherForLocation,
  getWeatherForecast,
  getWeatherForecastForLocation,
  WeatherData,
  ForecastDay,
  getGardeningAdvice,
} from '../services/weatherService';
import { theme } from '../theme';

const weatherEmojis = {
  sunny: '☀️',
  'partly-cloudy': '⛅',
  cloudy: '☁️',
  rainy: '🌧️',
  snowy: '❄️',
};

export function LocationWeatherScreen({ onBack }: { onBack?: () => void }) {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<ForecastDay[]>([]);
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showManualLocationModal, setShowManualLocationModal] = useState(false);
  const [manualLocation, setManualLocationState] = useState<ManualLocation | null>(null);
  const [cityInput, setCityInput] = useState('');
  const [regionInput, setRegionInput] = useState('');

  const loadLocationSettings = useCallback(async () => {
    const enabled = await getLocationSharingEnabled();
    setLocationEnabled(enabled);
  }, []);

  const loadLocationAndWeather = useCallback(async () => {
    try {
      const enabled = await getLocationSharingEnabled();
      
      if (!enabled) {
        // Try manual location
        const manualLoc = await getManualLocation();
        if (manualLoc) {
          const locationData = {
            latitude: manualLoc.latitude,
            longitude: manualLoc.longitude,
            city: manualLoc.city,
            region: manualLoc.region,
            country: manualLoc.country,
            hardinessZone: calculateHardinessZone(manualLoc.latitude),
          };
          
          const [weatherData, forecastData] = await Promise.all([
            getCurrentWeatherForLocation(locationData),
            getWeatherForecastForLocation(locationData, 7),
          ]);

          setLocation(locationData);
          setWeather(weatherData);
          setForecast(forecastData);
        }
        setLoading(false);
        return;
      }

      const [locationData, weatherData, forecastData] = await Promise.all([
        getCurrentLocation(),
        getCurrentWeather(),
        getWeatherForecast(7),
      ]);

      setLocation(locationData);
      setWeather(weatherData);
      setForecast(forecastData);
    } catch (error) {
      console.error('Error loading location/weather:', error);
      // Try manual location as fallback
      const manualLoc = await getManualLocation();
      if (manualLoc) {
        const locationData = {
          latitude: manualLoc.latitude,
          longitude: manualLoc.longitude,
          city: manualLoc.city,
          region: manualLoc.region,
          country: manualLoc.country,
          hardinessZone: calculateHardinessZone(manualLoc.latitude),
        };
        setLocation(locationData);

        const [weatherData, forecastData] = await Promise.all([
          getCurrentWeatherForLocation(locationData),
          getWeatherForecastForLocation(locationData, 7),
        ]);
        setWeather(weatherData);
        setForecast(forecastData);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadLocationSettings();
    loadLocationAndWeather();
  }, [loadLocationSettings, loadLocationAndWeather]);

  const handleToggleLocation = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const newValue = !locationEnabled;
    await setLocationSharingEnabled(newValue);
    setLocationEnabled(newValue);
    
    if (newValue) {
      setLoading(true);
      await loadLocationAndWeather();
    } else {
      setLocation(null);
      setWeather(null);
      setForecast([]);
    }
  }, [locationEnabled, loadLocationAndWeather]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadLocationAndWeather();
  }, [loadLocationAndWeather]);

  const handleSaveManualLocation = useCallback(async () => {
    if (!cityInput.trim() || !regionInput.trim()) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Simple coordinate lookup for major cities (in a real app, use a geocoding API)
    const cityCoordinates: { [key: string]: { lat: number; lng: number } } = {
      'new york': { lat: 40.7128, lng: -74.0060 },
      'los angeles': { lat: 34.0522, lng: -118.2437 },
      'chicago': { lat: 41.8781, lng: -87.6298 },
      'houston': { lat: 29.7604, lng: -95.3698 },
      'phoenix': { lat: 33.4484, lng: -112.0740 },
      'philadelphia': { lat: 39.9526, lng: -75.1652 },
      'san antonio': { lat: 29.4241, lng: -98.4936 },
      'san diego': { lat: 32.7157, lng: -117.1611 },
      'dallas': { lat: 32.7767, lng: -96.7970 },
      'san jose': { lat: 37.3382, lng: -121.8863 },
      'austin': { lat: 30.2672, lng: -97.7431 },
      'seattle': { lat: 47.6062, lng: -122.3321 },
      'denver': { lat: 39.7392, lng: -104.9903 },
      'boston': { lat: 42.3601, lng: -71.0589 },
      'nashville': { lat: 36.1745, lng: -86.7699 },
      'portland': { lat: 45.5152, lng: -122.6784 },
      'oklahoma city': { lat: 35.4676, lng: -97.5164 },
      'las vegas': { lat: 36.1699, lng: -115.1398 },
      'milwaukee': { lat: 43.0389, lng: -87.9065 },
      'miami': { lat: 25.7617, lng: -80.1918 },
      'atlanta': { lat: 33.7490, lng: -84.3880 },
      'kansas city': { lat: 39.0997, lng: -94.5786 },
    };
    
    const cityKey = cityInput.toLowerCase().trim();
    const coords = cityCoordinates[cityKey] || { lat: 40.7128, lng: -74.0060 }; // Default to NYC
    
    const newManualLocation: ManualLocation = {
      city: cityInput.trim(),
      region: regionInput.trim(),
      country: 'United States',
      latitude: coords.lat,
      longitude: coords.lng,
    };
    
    await setManualLocation(newManualLocation);
    setManualLocationState(newManualLocation);
    setShowManualLocationModal(false);
    setCityInput('');
    setRegionInput('');
    
    // Reload weather with new location
    setLoading(true);
    loadLocationAndWeather();
  }, [cityInput, regionInput, loadLocationAndWeather]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.Accent}
          />
        }
      >
        <View style={styles.header}>
          {onBack && (
            <Pressable onPress={onBack} style={styles.backButton}>
              <Text style={styles.backText}>← Back</Text>
            </Pressable>
          )}
          <Text style={styles.largeTitle}>Location & Weather</Text>
          <Text style={styles.subtitle}>Personalized growing conditions</Text>
        </View>

        {/* Location Toggle */}
        <View style={styles.section}>
          <View style={styles.toggleCard}>
            <View style={styles.toggleLeft}>
              <Text style={styles.toggleIcon}>📍</Text>
              <View>
                <Text style={styles.toggleTitle}>Location Services</Text>
                <Text style={styles.toggleSubtitle}>
                  {locationEnabled ? 'Enabled' : 'Disabled'}
                </Text>
              </View>
            </View>
            <Pressable
              style={[styles.toggle, locationEnabled && styles.toggleActive]}
              onPress={handleToggleLocation}
            >
              <View style={[styles.toggleKnob, locationEnabled && styles.toggleKnobActive]} />
            </Pressable>
          </View>
          
          {!locationEnabled && (
            <View style={styles.infoCard}>
              <Text style={styles.infoText}>
                Enable location to get personalized planting recommendations, weather updates, and hardiness zone information.
              </Text>
              <Pressable
                style={styles.manualLocationButton}
                onPress={() => setShowManualLocationModal(true)}
              >
                <Text style={styles.manualLocationButtonText}>Set Location Manually</Text>
              </Pressable>
            </View>
          )}
        </View>

        {loading && locationEnabled && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.Accent} />
            <Text style={styles.loadingText}>Getting your location...</Text>
          </View>
        )}

        {/* Location Info */}
        {!loading && locationEnabled && location && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Location</Text>
            <View style={styles.locationCard}>
              <View style={styles.locationRow}>
                <Text style={styles.locationLabel}>City</Text>
                <Text style={styles.locationValue}>
                  {location.city || 'Unknown'}, {location.region || 'Unknown'}
                </Text>
              </View>
              <View style={styles.locationRow}>
                <Text style={styles.locationLabel}>Hardiness Zone</Text>
                <Text style={styles.locationValue}>{location.hardinessZone || 'Unknown'}</Text>
              </View>
              <View style={styles.locationRow}>
                <Text style={styles.locationLabel}>Coordinates</Text>
                <Text style={styles.locationValue}>
                  {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                </Text>
              </View>
            </View>

            {location.hardinessZone && (
              <View style={styles.adviceCard}>
                <Text style={styles.adviceTitle}>🌱 Zone Advice</Text>
                <Text style={styles.adviceText}>
                  {getPlantingAdviceByZone(location.hardinessZone)}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Current Weather */}
        {!loading && locationEnabled && weather && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Current Weather</Text>
            <View style={styles.weatherCard}>
              <View style={styles.weatherHeader}>
                <Text style={styles.weatherEmoji}>{weatherEmojis[weather.condition]}</Text>
                <View style={styles.weatherMain}>
                  <Text style={styles.weatherTemp}>{weather.temperature}°F</Text>
                  <Text style={styles.weatherDescription}>{weather.description}</Text>
                  <Text style={styles.weatherLocation}>{weather.location}</Text>
                </View>
              </View>

              <View style={styles.weatherDetails}>
                <View style={styles.weatherDetail}>
                  <Text style={styles.weatherDetailLabel}>Feels Like</Text>
                  <Text style={styles.weatherDetailValue}>{weather.feelsLike}°F</Text>
                </View>
                <View style={styles.weatherDetail}>
                  <Text style={styles.weatherDetailLabel}>Humidity</Text>
                  <Text style={styles.weatherDetailValue}>{weather.humidity}%</Text>
                </View>
                <View style={styles.weatherDetail}>
                  <Text style={styles.weatherDetailLabel}>Wind</Text>
                  <Text style={styles.weatherDetailValue}>{weather.windSpeed} mph</Text>
                </View>
                <View style={styles.weatherDetail}>
                  <Text style={styles.weatherDetailLabel}>UV Index</Text>
                  <Text style={styles.weatherDetailValue}>{weather.uvIndex}</Text>
                </View>
              </View>
            </View>

            {/* Gardening Advice */}
            <View style={styles.adviceCard}>
              <Text style={styles.adviceTitle}>🌿 Today's Gardening Advice</Text>
              <Text style={styles.adviceText}>{getGardeningAdvice(weather)}</Text>
            </View>
          </View>
        )}

        {/* 7-Day Forecast */}
        {!loading && locationEnabled && forecast.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>7-Day Forecast</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.forecastContainer}
              nestedScrollEnabled
            >
              {forecast.map((day, index) => (
                <View key={index} style={styles.forecastDay}>
                  <Text style={styles.forecastDate}>{formatDate(day.date)}</Text>
                  <Text style={styles.forecastEmoji}>{weatherEmojis[day.condition]}</Text>
                  <Text style={styles.forecastTemp}>
                    {day.high}° / {day.low}°
                  </Text>
                  {day.precipChance > 0 && (
                    <Text style={styles.forecastPrecip}>💧 {day.precipChance}%</Text>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

        {/* Manual Location Modal */}
        <Modal
          visible={showManualLocationModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowManualLocationModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Set Your Location</Text>
              <Text style={styles.modalSubtitle}>
                Enter your city and state for personalized weather and gardening advice
              </Text>

              <TextInput
                style={styles.locationInput}
                placeholder="City (e.g., New York)"
                placeholderTextColor="rgba(0,0,0,0.4)"
                value={cityInput}
                onChangeText={setCityInput}
              />

              <TextInput
                style={styles.locationInput}
                placeholder="State/Region (e.g., New York)"
                placeholderTextColor="rgba(0,0,0,0.4)"
                value={regionInput}
                onChangeText={setRegionInput}
              />

              <View style={styles.modalButtons}>
                <Pressable
                  style={[styles.modalButton, styles.modalButtonSecondary]}
                  onPress={() => setShowManualLocationModal(false)}
                >
                  <Text style={styles.modalButtonSecondaryText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.modalButton, styles.modalButtonPrimary]}
                  onPress={handleSaveManualLocation}
                  disabled={!cityInput.trim() || !regionInput.trim()}
                >
                  <Text style={styles.modalButtonPrimaryText}>Save Location</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.InterfaceBG,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  largeTitle: {
    fontSize: 34,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.8,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  toggleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleIcon: {
    fontSize: 32,
  },
  toggleTitle: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.3,
  },
  toggleSubtitle: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginTop: 2,
  },
  toggle: {
    width: 52,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.1)',
    padding: 2,
    justifyContent: 'center',
  },
  toggleActive: {
    backgroundColor: theme.colors.Accent,
  },
  toggleKnob: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleKnobActive: {
    transform: [{ translateX: 20 }],
  },
  infoCard: {
    backgroundColor: '#FFF9E6',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.Accent,
  },
  infoText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    marginTop: 12,
  },
  locationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  locationLabel: {
    fontSize: 15,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
  },
  locationValue: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
  },
  weatherCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  weatherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 20,
  },
  weatherEmoji: {
    fontSize: 64,
  },
  weatherMain: {
    flex: 1,
  },
  weatherTemp: {
    fontSize: 48,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -1,
  },
  weatherDescription: {
    fontSize: 17,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.8,
    marginTop: 4,
  },
  weatherLocation: {
    fontSize: 13,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginTop: 2,
  },
  weatherDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  weatherDetail: {
    alignItems: 'center',
  },
  weatherDetailLabel: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.5,
    marginBottom: 4,
  },
  weatherDetailValue: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
  },
  adviceCard: {
    backgroundColor: '#E8F5E9',
    borderRadius: 16,
    padding: 20,
    marginTop: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  adviceTitle: {
    fontSize: 15,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  adviceText: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    lineHeight: 22,
  },
  forecastContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 4,
  },
  forecastDay: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    minWidth: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  forecastDate: {
    fontSize: 12,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.1,
    marginBottom: 8,
  },
  forecastEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  forecastTemp: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    letterSpacing: -0.2,
  },
  forecastPrecip: {
    fontSize: 11,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.Accent,
    marginTop: 4,
  },
  backButton: {
    marginBottom: 12,
  },
  backText: {
    fontSize: 17,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.Accent,
    letterSpacing: -0.3,
  },
  manualLocationButton: {
    backgroundColor: theme.colors.Accent,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  manualLocationButtonText: {
    fontSize: 14,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    opacity: 0.6,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  locationInput: {
    backgroundColor: theme.colors.InterfaceBG,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontFamily: theme.fonts.telemetry.family,
    color: theme.colors.TextPrimary,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonPrimary: {
    backgroundColor: theme.colors.Accent,
  },
  modalButtonPrimaryText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: '#FFFFFF',
  },
  modalButtonSecondary: {
    backgroundColor: theme.colors.InterfaceBG,
  },
  modalButtonSecondaryText: {
    fontSize: 16,
    fontFamily: theme.fonts.headings.family,
    color: theme.colors.TextPrimary,
  },
});
