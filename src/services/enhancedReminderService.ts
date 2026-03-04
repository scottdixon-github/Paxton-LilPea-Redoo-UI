import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentWeather, getWeatherForecast } from './weatherService';
import { getCurrentLocation } from './locationService';
import { GardenReminder, getReminders, saveReminder } from './reminderService';

const ENHANCED_REMINDERS_KEY = '@garden_pea_enhanced_reminders';
const WEATHER_CACHE_KEY = '@garden_pea_weather_cache';

export interface WeatherAdjustedReminder extends GardenReminder {
  weatherAdjustment?: WeatherAdjustment;
  originalSchedule?: string;
  snoozedUntil?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  plantSpecific?: PlantSpecificReminder;
}

export interface WeatherAdjustment {
  type: 'postponed' | 'advanced' | 'cancelled' | 'modified';
  reason: string;
  newDate?: string;
  originalDate: string;
  weatherCondition: string;
  temperature?: number;
  precipitation?: number;
  windSpeed?: number;
}

export interface PlantSpecificReminder {
  plantName: string;
  plantType: string;
  waterRequirement: 'low' | 'medium' | 'high';
  sunRequirement: 'full' | 'partial' | 'shade';
  soilMoisture: 'dry' | 'moist' | 'wet';
  growthStage: 'seedling' | 'vegetative' | 'flowering' | 'fruiting' | 'dormant';
  lastWatered?: string;
  lastFertilized?: string;
  daysSinceWatering?: number;
  daysSinceFertilizing?: number;
}

export interface GardenStats {
  totalPlants: number;
  activeReminders: number;
  completedReminders: number;
  gardenAge: number; // in days
  currentSeason: string;
  wateringFrequency: number;
  lastActivity: string;
  upcomingTasks: number;
}

export interface PhotoComparison {
  id: string;
  plantName: string;
  beforePhoto: {
    uri: string;
    date: string;
    notes?: string;
  };
  afterPhoto?: {
    uri: string;
    date: string;
    notes?: string;
  };
  growthDays: number;
  progressPercentage: number;
  tags: string[];
}

// Weather-based adjustment rules
const WEATHER_RULES = {
  // Watering adjustments
  watering: {
    postpone: {
      conditions: ['rain', 'heavy_rain', 'thunderstorm'],
      reason: 'Rain expected - watering postponed',
      delayHours: 24
    },
    advance: {
      conditions: ['hot', 'very_hot'],
      reason: 'Hot weather - advance watering',
      advanceHours: 12
    },
    cancel: {
      conditions: ['heavy_rain', 'thunderstorm'],
      reason: 'Heavy rain - watering cancelled',
    }
  },
  // Planting adjustments
  planting: {
    postpone: {
      conditions: ['frost', 'freeze', 'snow', 'heavy_rain', 'strong_wind'],
      reason: 'Poor weather for planting',
      delayHours: 48
    },
    advance: {
      conditions: ['mild', 'partly_cloudy'],
      reason: 'Good weather for planting',
      advanceHours: 6
    }
  },
  // Fertilizing adjustments
  fertilizing: {
    postpone: {
      conditions: ['heavy_rain', 'thunderstorm'],
      reason: 'Rain would wash away fertilizer',
      delayHours: 24
    },
    advance: {
      conditions: ['mild', 'cloudy'],
      reason: 'Good conditions for fertilizing',
      advanceHours: 12
    }
  },
  // Pruning adjustments
  pruning: {
    postpone: {
      conditions: ['rain', 'heavy_rain', 'strong_wind'],
      reason: 'Wet conditions increase disease risk',
      delayHours: 24
    },
    cancel: {
      conditions: ['thunderstorm', 'strong_wind'],
      reason: 'Dangerous conditions for pruning',
    }
  },
  // Harvesting adjustments
  harvesting: {
    advance: {
      conditions: ['rain', 'heavy_rain'],
      reason: 'Harvest before rain damage',
      advanceHours: 6
    },
    postpone: {
      conditions: ['frost', 'freeze'],
      reason: 'Wait for better conditions',
      delayHours: 12
    }
  }
};

export async function getEnhancedReminders(): Promise<WeatherAdjustedReminder[]> {
  try {
    const stored = await AsyncStorage.getItem(ENHANCED_REMINDERS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load enhanced reminders:', error);
    return [];
  }
}

export async function saveEnhancedReminder(reminder: Omit<WeatherAdjustedReminder, 'id'>): Promise<WeatherAdjustedReminder> {
  const reminders = await getEnhancedReminders();
  const newReminder: WeatherAdjustedReminder = {
    ...reminder,
    id: `enhanced_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  };
  
  reminders.push(newReminder);
  await AsyncStorage.setItem(ENHANCED_REMINDERS_KEY, JSON.stringify(reminders));
  return newReminder;
}

export async function updateEnhancedReminder(id: string, updates: Partial<WeatherAdjustedReminder>): Promise<void> {
  const reminders = await getEnhancedReminders();
  const index = reminders.findIndex(r => r.id === id);
  
  if (index !== -1) {
    reminders[index] = { ...reminders[index], ...updates };
    await AsyncStorage.setItem(ENHANCED_REMINDERS_KEY, JSON.stringify(reminders));
  }
}

export async function adjustRemindersForWeather(): Promise<WeatherAdjustedReminder[]> {
  try {
    const location = await getCurrentLocation();
    if (!location) return [];

    const [currentWeather, forecast, reminders] = await Promise.all([
      getCurrentWeather(),
      getWeatherForecast(3), // 3-day forecast
      getEnhancedReminders()
    ]);

    const adjustedReminders: WeatherAdjustedReminder[] = [];
    const now = new Date();

    for (const reminder of reminders) {
      if (reminder.completed) continue;

      const scheduledDate = new Date(reminder.scheduledDate);
      if (scheduledDate < now) continue; // Skip past reminders

      let adjusted = false;
      let adjustment: WeatherAdjustment | undefined;

      // Check if reminder needs weather adjustment
      if (reminder.type in WEATHER_RULES) {
        const rules = WEATHER_RULES[reminder.type as keyof typeof WEATHER_RULES];
        
        // Check current conditions
        if (currentWeather) {
          for (const [action, rule] of Object.entries(rules)) {
            if (rule.conditions.includes(currentWeather.condition.toLowerCase())) {
            adjusted = true;
            
            if (action === 'postpone') {
              const newDate = new Date(scheduledDate);
              const delayHours = 'delayHours' in rule ? rule.delayHours : 24;
              newDate.setHours(newDate.getHours() + delayHours);
              
              adjustment = {
                type: 'postponed',
                reason: rule.reason,
                newDate: newDate.toISOString(),
                originalDate: reminder.scheduledDate,
                weatherCondition: currentWeather.condition,
                temperature: currentWeather.temperature,
                windSpeed: currentWeather.windSpeed
              };
              
              reminder.scheduledDate = newDate.toISOString();
            } else if (action === 'advance') {
              const newDate = new Date(scheduledDate);
              const advanceHours = 'advanceHours' in rule ? (rule as any).advanceHours : 12;
              newDate.setHours(newDate.getHours() - advanceHours);
              
              adjustment = {
                type: 'advanced',
                reason: rule.reason,
                newDate: newDate.toISOString(),
                originalDate: reminder.scheduledDate,
                weatherCondition: currentWeather.condition,
                temperature: currentWeather.temperature,
                windSpeed: currentWeather.windSpeed
              };
              
              reminder.scheduledDate = newDate.toISOString();
            } else if (action === 'cancel') {
              adjustment = {
                type: 'cancelled',
                reason: rule.reason,
                originalDate: reminder.scheduledDate,
                weatherCondition: currentWeather.condition,
                temperature: currentWeather.temperature,
                windSpeed: currentWeather.windSpeed
              };
            }
            
            break;
          }
          }
        }
      }

      if (adjusted && adjustment) {
        reminder.weatherAdjustment = adjustment;
        reminder.originalSchedule = reminder.scheduledDate;
      }

      adjustedReminders.push(reminder);
    }

    // Save updated reminders
    await AsyncStorage.setItem(ENHANCED_REMINDERS_KEY, JSON.stringify(adjustedReminders));
    return adjustedReminders;

  } catch (error) {
    console.error('Failed to adjust reminders for weather:', error);
    return [];
  }
}

export async function createPlantSpecificReminder(
  plantName: string,
  plantType: string,
  reminderType: GardenReminder['type'],
  baseSchedule: string,
  plantData: Partial<PlantSpecificReminder>
): Promise<WeatherAdjustedReminder> {
  const plantSpecific: PlantSpecificReminder = {
    plantName,
    plantType,
    waterRequirement: plantData.waterRequirement || 'medium',
    sunRequirement: plantData.sunRequirement || 'full',
    soilMoisture: plantData.soilMoisture || 'moist',
    growthStage: plantData.growthStage || 'vegetative',
    lastWatered: plantData.lastWatered,
    lastFertilized: plantData.lastFertilized,
    daysSinceWatering: plantData.daysSinceWatering,
    daysSinceFertilizing: plantData.daysSinceFertilizing,
  };

  const priority = calculateReminderPriority(reminderType, plantSpecific);

  return await saveEnhancedReminder({
    title: `${reminderType} - ${plantName}`,
    message: generatePlantSpecificMessage(reminderType, plantSpecific),
    type: reminderType,
    plantName,
    scheduledDate: baseSchedule,
    completed: false,
    recurring: getPlantSpecificRecurrence(reminderType, plantSpecific),
    zoneSpecific: true,
    priority,
    plantSpecific,
  });
}

function calculateReminderPriority(type: GardenReminder['type'], plantData: PlantSpecificReminder): WeatherAdjustedReminder['priority'] {
  // High priority for watering in hot weather or for seedlings
  if (type === 'watering' && plantData.growthStage === 'seedling') return 'high';
  if (type === 'watering' && plantData.waterRequirement === 'high') return 'high';
  
  // Medium priority for regular maintenance
  if (type === 'watering' || type === 'fertilizing') return 'medium';
  
  // Low priority for less critical tasks
  if (type === 'pruning' || type === 'pest_check') return 'low';
  
  // High priority for harvesting
  if (type === 'harvesting') return 'high';
  
  return 'medium';
}

function generatePlantSpecificMessage(type: GardenReminder['type'], plantData: PlantSpecificReminder): string {
  const messages = {
    watering: `Water ${plantData.plantName} - ${plantData.waterRequirement} requirement, ${plantData.soilMoisture} soil preferred`,
    fertilizing: `Fertilize ${plantData.plantName} - ${plantData.growthStage} stage needs nutrients`,
    harvesting: `Harvest ${plantData.plantName} - ${plantData.growthStage} stage ready`,
    pruning: `Prune ${plantData.plantName} - ${plantData.growthStage} stage maintenance`,
    pest_check: `Check ${plantData.plantName} for pests - ${plantData.growthStage} stage vulnerable`,
    planting: `Plant ${plantData.plantName} - ${plantData.sunRequirement} sun required`,
  };

  return messages[type] || `Care for ${plantData.plantName}`;
}

function getPlantSpecificRecurrence(type: GardenReminder['type'], plantData: PlantSpecificReminder): 'daily' | 'weekly' | 'monthly' | undefined {
  const recurrences = {
    watering: plantData.waterRequirement === 'high' ? 'daily' : 
               plantData.waterRequirement === 'medium' ? 'weekly' : 'weekly',
    fertilizing: 'monthly',
    pest_check: 'weekly',
    pruning: 'monthly',
    harvesting: undefined, // One-time based on plant maturity
    planting: undefined, // One-time
  };

  return recurrences[type];
}

export async function snoozeReminder(id: string, hours: number): Promise<void> {
  const reminders = await getEnhancedReminders();
  const reminder = reminders.find(r => r.id === id);
  
  if (reminder) {
    const snoozeUntil = new Date();
    snoozeUntil.setHours(snoozeUntil.getHours() + hours);
    
    await updateEnhancedReminder(id, {
      snoozedUntil: snoozeUntil.toISOString(),
      priority: 'low'
    });
  }
}

export async function getGardenStats(): Promise<GardenStats> {
  try {
    const [reminders, enhancedReminders] = await Promise.all([
      getReminders(),
      getEnhancedReminders()
    ]);

    // Calculate garden age (from first reminder or current date)
    const firstReminder = reminders[0] || enhancedReminders[0];
    const gardenStartDate = firstReminder ? new Date(firstReminder.scheduledDate) : new Date();
    const gardenAge = Math.floor((new Date().getTime() - gardenStartDate.getTime()) / (1000 * 60 * 60 * 24));

    // Count unique plants from enhanced reminders
    const uniquePlants = new Set(
      enhancedReminders
        .filter(r => r.plantSpecific)
        .map(r => r.plantSpecific!.plantName)
    ).size;

    const activeReminders = reminders.filter(r => !r.completed).length;
    const completedReminders = reminders.filter(r => r.completed).length;
    const upcomingTasks = enhancedReminders.filter(r => !r.completed && new Date(r.scheduledDate) > new Date()).length;

    // Determine current season (Northern Hemisphere)
    const month = new Date().getMonth();
    const day = new Date().getDate();
    
    let currentSeason: string;
    
    // More accurate season calculation based on astronomical seasons
    if ((month === 2 && day >= 20) || (month === 3) || (month === 4 && day < 21)) {
      currentSeason = 'Spring';
    } else if ((month === 5 && day >= 21) || (month === 6) || (month === 7 && day < 23)) {
      currentSeason = 'Summer';
    } else if ((month === 8 && day >= 23) || (month === 9) || (month === 10 && day < 22)) {
      currentSeason = 'Fall';
    } else {
      currentSeason = 'Winter';
    }

    // Calculate watering frequency
    const wateringReminders = enhancedReminders.filter(r => r.type === 'watering');
    const wateringFrequency = wateringReminders.length > 0 ? 
      Math.round(wateringReminders.filter(r => !r.completed).length / 7) : 0;

    // Get last activity
    const lastActivity = reminders.length > 0 ? 
      new Date(Math.max(...reminders.map(r => new Date(r.scheduledDate).getTime()))).toISOString() : 
      new Date().toISOString();

    return {
      totalPlants: uniquePlants,
      activeReminders,
      completedReminders,
      gardenAge,
      currentSeason,
      wateringFrequency,
      lastActivity,
      upcomingTasks,
    };
  } catch (error) {
    console.error('Failed to get garden stats:', error);
    // Calculate current season even in error case
    const month = new Date().getMonth();
    const day = new Date().getDate();
    let fallbackSeason: string;
    
    if ((month === 2 && day >= 20) || (month === 3) || (month === 4 && day < 21)) {
      fallbackSeason = 'Spring';
    } else if ((month === 5 && day >= 21) || (month === 6) || (month === 7 && day < 23)) {
      fallbackSeason = 'Summer';
    } else if ((month === 8 && day >= 23) || (month === 9) || (month === 10 && day < 22)) {
      fallbackSeason = 'Fall';
    } else {
      fallbackSeason = 'Winter';
    }

    return {
      totalPlants: 0,
      activeReminders: 0,
      completedReminders: 0,
      gardenAge: 0,
      currentSeason: fallbackSeason,
      wateringFrequency: 0,
      lastActivity: new Date().toISOString(),
      upcomingTasks: 0,
    };
  }
}

export async function createPhotoComparison(
  plantName: string,
  beforePhoto: { uri: string; notes?: string }
): Promise<PhotoComparison> {
  const comparison: PhotoComparison = {
    id: `photo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    plantName,
    beforePhoto: {
      ...beforePhoto,
      date: new Date().toISOString(),
    },
    growthDays: 0,
    progressPercentage: 0,
    tags: [],
  };

  // Save to AsyncStorage
  const existing = await getPhotoComparisons();
  existing.push(comparison);
  await AsyncStorage.setItem('@garden_pea_photo_comparisons', JSON.stringify(existing));

  return comparison;
}

export async function updatePhotoComparison(
  id: string,
  afterPhoto: { uri: string; notes?: string }
): Promise<PhotoComparison> {
  const comparisons = await getPhotoComparisons();
  const index = comparisons.findIndex(c => c.id === id);
  
  if (index !== -1) {
    const comparison = comparisons[index];
    const beforeDate = new Date(comparison.beforePhoto.date);
    const afterDate = new Date();
    
    comparison.afterPhoto = {
      ...afterPhoto,
      date: afterDate.toISOString(),
    };
    comparison.growthDays = Math.floor((afterDate.getTime() - beforeDate.getTime()) / (1000 * 60 * 60 * 24));
    comparison.progressPercentage = Math.min(100, comparison.growthDays * 5); // Simple calculation
    
    await AsyncStorage.setItem('@garden_pea_photo_comparisons', JSON.stringify(comparisons));
    return comparison;
  }
  
  throw new Error('Photo comparison not found');
}

export async function getPhotoComparisons(): Promise<PhotoComparison[]> {
  try {
    const stored = await AsyncStorage.getItem('@garden_pea_photo_comparisons');
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load photo comparisons:', error);
    return [];
  }
}

export async function getPhotoComparisonsByPlant(plantName: string): Promise<PhotoComparison[]> {
  const comparisons = await getPhotoComparisons();
  return comparisons.filter(c => c.plantName.toLowerCase().includes(plantName.toLowerCase()));
}
