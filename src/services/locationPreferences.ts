import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCATION_SHARING_KEY = '@garden_pea_location_sharing';
const MANUAL_LOCATION_KEY = '@garden_pea_manual_location';

export interface ManualLocation {
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

export async function getLocationSharingEnabled(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(LOCATION_SHARING_KEY);
    // Default to true if not set
    return value === null ? true : value === 'true';
  } catch (error) {
    console.error('Error reading location sharing preference:', error);
    return true; // Default to enabled
  }
}

export async function setLocationSharingEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(LOCATION_SHARING_KEY, enabled.toString());
  } catch (error) {
    console.error('Error saving location sharing preference:', error);
  }
}

export async function getManualLocation(): Promise<ManualLocation | null> {
  try {
    const value = await AsyncStorage.getItem(MANUAL_LOCATION_KEY);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('Error reading manual location:', error);
    return null;
  }
}

export async function setManualLocation(location: ManualLocation): Promise<void> {
  try {
    await AsyncStorage.setItem(MANUAL_LOCATION_KEY, JSON.stringify(location));
  } catch (error) {
    console.error('Error saving manual location:', error);
  }
}
