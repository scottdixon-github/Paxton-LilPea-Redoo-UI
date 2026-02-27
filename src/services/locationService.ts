import * as Location from 'expo-location';

import { getLocationSharingEnabled } from './locationPreferences';

export type LocationData = {
  latitude: number;
  longitude: number;
  city?: string;
  region?: string;
  country?: string;
  timezone?: string;
  hardinessZone?: string;
};

export async function requestLocationPermission(): Promise<boolean> {
  try {
    // Check if user has enabled location sharing in settings
    const sharingEnabled = await getLocationSharingEnabled();
    if (!sharingEnabled) {
      console.log('Location: sharing disabled in app preferences');
      return false;
    }

    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      console.log('Location: services disabled at OS level');
      return false;
    }

    const current = await Location.getForegroundPermissionsAsync();
    console.log('Location: foreground permission status:', current.status);
    if (current.status === 'granted') {
      return true;
    }

    if (current.status === 'denied') {
      return false;
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error requesting location permission:', error);
    return false;
  }
}

export async function getCurrentLocation(): Promise<LocationData | null> {
  try {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      throw new Error('Location permission denied');
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    const { latitude, longitude } = location.coords;
    console.log('Location: coords:', { latitude, longitude });

    let address:
      | {
          city?: string | null;
          region?: string | null;
          country?: string | null;
          timezone?: string | null;
        }
      | undefined;

    try {
      const geocode = await Location.reverseGeocodeAsync({ latitude, longitude });
      address = geocode[0];
      console.log('Location: reverse geocode result:', address);
    } catch (error) {
      console.error('Error reverse geocoding location:', error);
    }

    const locationData: LocationData = {
      latitude,
      longitude,
      city: address?.city || undefined,
      region: address?.region || undefined,
      country: address?.country || undefined,
      timezone: address?.timezone || undefined,
    };

    // Calculate USDA hardiness zone based on latitude (simplified)
    locationData.hardinessZone = calculateHardinessZone(latitude);

    return locationData;
  } catch (error) {
    console.error('Error getting location:', error);
    return null;
  }
}

export function calculateHardinessZone(latitude: number): string {
  // USDA hardiness zone calculation based on latitude
  // This is approximate - real zones depend on elevation, proximity to water, and microclimates
  const absLat = Math.abs(latitude);
  
  // Tropical zones (South Florida, Hawaii)
  if (absLat < 26) return '10b';
  if (absLat < 28) return '10a';
  
  // Coastal South (Charleston SC ~32.8°, Savannah GA, coastal NC/SC)
  if (absLat < 31) return '9b';
  if (absLat < 34) return '9a';
  
  // Deep South to Mid-South (Atlanta, Birmingham, Memphis)
  if (absLat < 35.5) return '8b';
  if (absLat < 37) return '8a';
  
  // Upper South to Lower Midwest (Nashville, Louisville, southern VA)
  if (absLat < 38.5) return '7b';
  if (absLat < 40) return '7a';
  
  // Mid-Atlantic to Lower Midwest (Philadelphia, Indianapolis, Kansas City)
  if (absLat < 41) return '6b';
  if (absLat < 42.5) return '6a';
  
  // Northern states (Chicago, Boston, Minneapolis)
  if (absLat < 43.5) return '5b';
  if (absLat < 45) return '5a';
  
  // Upper Midwest to Northern New England
  if (absLat < 46.5) return '4b';
  if (absLat < 48) return '4a';
  
  // Northern border states and Canada
  if (absLat < 50) return '3b';
  if (absLat < 52) return '3a';
  
  // Far north
  if (absLat < 55) return '2b';
  if (absLat < 58) return '2a';
  
  return '1a';
}

export async function getLocationForPlanting(): Promise<string> {
  const location = await getCurrentLocation();
  
  if (!location) {
    return 'Location unavailable. Enable location for personalized planting suggestions.';
  }

  let locationString = '';
  
  if (location.city && location.region) {
    locationString = `${location.city}, ${location.region}`;
  } else if (location.region) {
    locationString = location.region;
  } else if (location.country) {
    locationString = location.country;
  } else {
    locationString = `Lat: ${location.latitude.toFixed(2)}, Lng: ${location.longitude.toFixed(2)}`;
  }

  if (location.hardinessZone) {
    locationString += ` (Zone ${location.hardinessZone})`;
  }

  return locationString;
}

export function getPlantingAdviceByZone(zone: string): string {
  const zoneAdvice: { [key: string]: string } = {
    '10b': 'Tropical climate with year-round growing. Grow tropical fruits, citrus, and heat-loving vegetables continuously.',
    '10a': 'Near-tropical climate. Year-round vegetable production possible. Excellent for citrus, avocados, and tropical plants.',
    '9b': 'Very long growing season (300+ days). Multiple plantings of tomatoes, peppers, and squash. Citrus thrives here.',
    '9a': 'Extended growing season (280-300 days). Perfect for tomatoes, peppers, eggplant, and okra. Plant cool-season crops in fall/winter. Citrus and figs do well.',
    '8b': 'Long growing season. Great for most vegetables. Plant cool-season crops in early spring and fall. Peaches, pecans, and figs thrive.',
    '8a': 'Excellent for diverse gardening. Two planting seasons for many crops. Grow apples, peaches, and most vegetables.',
    '7b': 'Four-season gardening. Start warm-season crops after last frost. Cool-season crops in spring/fall. Perfect for berries and stone fruits.',
    '7a': 'Classic temperate gardening. Distinct seasons allow for crop rotation. Great for apples, pears, and all common vegetables.',
    '6b': 'Moderate growing season. Start seeds indoors. Focus on cold-hardy varieties. Excellent for root vegetables and brassicas.',
    '6a': 'Shorter growing season. Use season extenders. Choose fast-maturing varieties. Great for potatoes, carrots, and leafy greens.',
    '5b': 'Limited growing season. Cold frames extend season. Focus on cool-season crops and hardy varieties.',
    '5a': 'Short growing season. Greenhouse recommended for warm-season crops. Excel with cold-hardy vegetables.',
    '4b': 'Very short season. Use greenhouses and cold frames. Focus on quick-maturing, cold-tolerant varieties.',
    '4a': 'Challenging climate. Protected growing essential. Choose ultra-hardy varieties and use season extension.',
    '3b': 'Extreme cold. Greenhouse growing recommended. Focus on cold-hardy greens and root vegetables.',
    '3a': 'Severe climate. Greenhouse essential for most crops. Specialize in arctic-hardy varieties.',
    '2b': 'Arctic conditions. Year-round greenhouse required. Limited outdoor growing window.',
    '2a': 'Extreme arctic. Controlled environment necessary. Focus on microgreens and protected cultivation.',
    '1a': 'Polar climate. Indoor/greenhouse growing only. Specialized arctic agriculture techniques required.',
  };

  return zoneAdvice[zone] || 'Consult local extension office for planting recommendations specific to your area.';
}
