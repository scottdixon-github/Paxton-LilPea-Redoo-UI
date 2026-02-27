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
  // Simplified USDA hardiness zone calculation based on latitude
  // This is approximate - real zones depend on many factors
  const absLat = Math.abs(latitude);
  
  if (absLat < 25) return '10-11';
  if (absLat < 30) return '9-10';
  if (absLat < 35) return '8-9';
  if (absLat < 40) return '7-8';
  if (absLat < 45) return '6-7';
  if (absLat < 50) return '5-6';
  if (absLat < 55) return '4-5';
  if (absLat < 60) return '3-4';
  return '1-3';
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
    '10-11': 'Your warm climate supports year-round growing. Focus on heat-tolerant vegetables like tomatoes, peppers, and eggplant. Plant tropical fruits and citrus.',
    '9-10': 'Long growing season perfect for tomatoes, peppers, squash, and beans. Plant citrus trees and avocados. Protect from occasional frost.',
    '8-9': 'Great for most vegetables including tomatoes, peppers, and corn. Plant fruit trees like apples and peaches. Extend season with row covers.',
    '7-8': 'Ideal for diverse gardening. Grow cool-season crops in spring/fall and warm-season in summer. Perfect for berries, apples, and most vegetables.',
    '6-7': 'Classic four-season gardening. Start seeds indoors, plant after last frost. Great for root vegetables, brassicas, and hardy fruit trees.',
    '5-6': 'Shorter growing season. Focus on cool-season crops and fast-maturing varieties. Use cold frames and greenhouses to extend season.',
    '4-5': 'Very short growing season. Choose cold-hardy varieties, use season extenders. Focus on root vegetables, kale, and other hardy greens.',
    '3-4': 'Challenging climate. Use greenhouse for most crops. Focus on cold-hardy vegetables like potatoes, carrots, and cabbage.',
    '1-3': 'Arctic conditions. Greenhouse growing essential. Focus on cold-hardy greens and root vegetables in protected environments.',
  };

  return zoneAdvice[zone] || 'Consult local extension office for planting recommendations specific to your area.';
}
