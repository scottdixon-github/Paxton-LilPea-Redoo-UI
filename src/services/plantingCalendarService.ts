import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentLocation } from './locationService';

const PLANTING_CALENDAR_KEY = '@garden_pea_planting_calendar';

export interface CropRotationPlan {
  id: string;
  bedName: string;
  year: number;
  season: 'spring' | 'summer' | 'fall' | 'winter';
  currentCrop: string;
  previousCrops: string[];
  nextRecommendedCrops: string[];
  plantingDate: string;
  harvestDate: string;
  notes: string;
}

export interface PlantingCalendarEntry {
  id: string;
  plantName: string;
  variety?: string;
  zone: string;
  plantingWindow: {
    start: string; // ISO date
    end: string; // ISO date
  };
  harvestWindow: {
    start: string; // ISO date
    end: string; // ISO date
  };
  cropFamily: 'nightshade' | 'brassica' | 'legume' | 'cucurbit' | 'allium' | 'root' | 'leafy' | 'other';
  companionPlants: string[];
  avoidPlanting: string[];
  soilPreparation: string;
  wateringSchedule: string;
  fertilizingSchedule: string;
  status: 'planned' | 'planted' | 'growing' | 'harvested';
}

// Crop rotation rules by family
const CROP_ROTATION_RULES = {
  nightshade: {
    family: 'nightshade',
    members: ['Tomato', 'Pepper', 'Eggplant', 'Potato'],
    rotateAfter: ['legume', 'brassica'],
    avoidAfter: ['nightshade'],
    benefits: 'Heavy feeders, need nutrient-rich soil',
  },
  brassica: {
    family: 'brassica',
    members: ['Broccoli', 'Cabbage', 'Cauliflower', 'Kale', 'Brussels Sprouts'],
    rotateAfter: ['legume', 'allium'],
    avoidAfter: ['brassica'],
    benefits: 'Moderate feeders, help break pest cycles',
  },
  legume: {
    family: 'legume',
    members: ['Peas', 'Beans', 'Lentils'],
    rotateAfter: ['nightshade', 'brassica', 'cucurbit'],
    avoidAfter: ['legume'],
    benefits: 'Nitrogen fixers, improve soil fertility',
  },
  cucurbit: {
    family: 'cucurbit',
    members: ['Cucumber', 'Squash', 'Zucchini', 'Melon', 'Pumpkin'],
    rotateAfter: ['legume', 'root'],
    avoidAfter: ['cucurbit'],
    benefits: 'Heavy feeders, sprawling growth',
  },
  allium: {
    family: 'allium',
    members: ['Onion', 'Garlic', 'Leek', 'Shallot'],
    rotateAfter: ['brassica', 'nightshade'],
    avoidAfter: ['allium'],
    benefits: 'Light feeders, natural pest deterrents',
  },
  root: {
    family: 'root',
    members: ['Carrot', 'Beet', 'Radish', 'Turnip', 'Parsnip'],
    rotateAfter: ['legume', 'allium'],
    avoidAfter: ['root'],
    benefits: 'Break up soil, moderate feeders',
  },
  leafy: {
    family: 'leafy',
    members: ['Lettuce', 'Spinach', 'Chard', 'Arugula'],
    rotateAfter: ['legume', 'root'],
    avoidAfter: ['leafy'],
    benefits: 'Quick growing, light feeders',
  },
};

export async function getPlantingCalendar(): Promise<PlantingCalendarEntry[]> {
  try {
    const stored = await AsyncStorage.getItem(PLANTING_CALENDAR_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load planting calendar:', error);
    return [];
  }
}

export async function savePlantingCalendarEntry(entry: Omit<PlantingCalendarEntry, 'id'>): Promise<PlantingCalendarEntry> {
  const calendar = await getPlantingCalendar();
  const newEntry: PlantingCalendarEntry = {
    ...entry,
    id: `calendar_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  };
  
  calendar.push(newEntry);
  await AsyncStorage.setItem(PLANTING_CALENDAR_KEY, JSON.stringify(calendar));
  return newEntry;
}

export async function updatePlantingCalendarEntry(id: string, updates: Partial<PlantingCalendarEntry>): Promise<void> {
  const calendar = await getPlantingCalendar();
  const index = calendar.findIndex(e => e.id === id);
  
  if (index !== -1) {
    calendar[index] = { ...calendar[index], ...updates };
    await AsyncStorage.setItem(PLANTING_CALENDAR_KEY, JSON.stringify(calendar));
  }
}

export async function generateCropRotationPlan(bedName: string, previousCrops: string[]): Promise<string[]> {
  // Determine crop families of previous crops
  const previousFamilies = previousCrops.map(crop => getCropFamily(crop));
  
  // Find recommended families for rotation
  const recommendedFamilies = new Set<string>();
  
  previousFamilies.forEach(family => {
    const rules = CROP_ROTATION_RULES[family as keyof typeof CROP_ROTATION_RULES];
    if (rules) {
      rules.rotateAfter.forEach(f => recommendedFamilies.add(f));
    }
  });
  
  // Get specific crop recommendations
  const recommendations: string[] = [];
  recommendedFamilies.forEach(family => {
    const familyRules = CROP_ROTATION_RULES[family as keyof typeof CROP_ROTATION_RULES];
    if (familyRules) {
      recommendations.push(...familyRules.members);
    }
  });
  
  return recommendations.length > 0 ? recommendations : ['Lettuce', 'Spinach', 'Radish']; // Default to quick crops
}

export function getCropFamily(plantName: string): string {
  for (const [family, rules] of Object.entries(CROP_ROTATION_RULES)) {
    if (rules.members.some(member => plantName.toLowerCase().includes(member.toLowerCase()))) {
      return family;
    }
  }
  return 'other';
}

export async function getPlantingCalendarForZone(zone: string): Promise<PlantingCalendarEntry[]> {
  const calendar = await getPlantingCalendar();
  return calendar.filter(entry => entry.zone === zone);
}

export async function getUpcomingPlantings(days: number = 30): Promise<PlantingCalendarEntry[]> {
  const calendar = await getPlantingCalendar();
  const now = new Date();
  const futureDate = new Date(now);
  futureDate.setDate(futureDate.getDate() + days);
  
  return calendar
    .filter(entry => entry.status === 'planned')
    .filter(entry => {
      const plantingStart = new Date(entry.plantingWindow.start);
      return plantingStart >= now && plantingStart <= futureDate;
    })
    .sort((a, b) => new Date(a.plantingWindow.start).getTime() - new Date(b.plantingWindow.start).getTime());
}

export async function generateZoneBasedCalendar(plantName: string): Promise<Omit<PlantingCalendarEntry, 'id'> | null> {
  const location = await getCurrentLocation();
  if (!location?.hardinessZone) return null;
  
  const zone = location.hardinessZone;
  const now = new Date();
  const currentMonth = now.getMonth();
  
  // Calculate planting windows based on zone (simplified)
  let plantingStart = new Date(now.getFullYear(), 2, 15); // Default: March 15
  let plantingEnd = new Date(now.getFullYear(), 4, 15); // Default: May 15
  let harvestStart = new Date(now.getFullYear(), 5, 15); // Default: June 15
  let harvestEnd = new Date(now.getFullYear(), 7, 15); // Default: August 15
  
  // Adjust for current date
  if (plantingStart < now) {
    plantingStart.setFullYear(plantingStart.getFullYear() + 1);
    plantingEnd.setFullYear(plantingEnd.getFullYear() + 1);
    harvestStart.setFullYear(harvestStart.getFullYear() + 1);
    harvestEnd.setFullYear(harvestEnd.getFullYear() + 1);
  }
  
  const cropFamily = getCropFamily(plantName);
  const familyRules = CROP_ROTATION_RULES[cropFamily as keyof typeof CROP_ROTATION_RULES];
  
  return {
    plantName,
    zone,
    plantingWindow: {
      start: plantingStart.toISOString(),
      end: plantingEnd.toISOString(),
    },
    harvestWindow: {
      start: harvestStart.toISOString(),
      end: harvestEnd.toISOString(),
    },
    cropFamily: cropFamily as PlantingCalendarEntry['cropFamily'],
    companionPlants: getCompanionPlants(plantName),
    avoidPlanting: getAvoidPlanting(plantName),
    soilPreparation: familyRules ? familyRules.benefits : 'Prepare well-draining soil with compost',
    wateringSchedule: 'Water deeply 2-3 times per week',
    fertilizingSchedule: 'Fertilize every 2-3 weeks with balanced fertilizer',
    status: 'planned',
  };
}

export function getCompanionPlants(plantName: string): string[] {
  const companions: { [key: string]: string[] } = {
    tomato: ['Basil', 'Marigold', 'Carrots', 'Onions'],
    pepper: ['Basil', 'Onions', 'Spinach'],
    cucumber: ['Beans', 'Peas', 'Radish', 'Sunflower'],
    lettuce: ['Carrots', 'Radish', 'Strawberries'],
    carrot: ['Onions', 'Leeks', 'Rosemary', 'Sage'],
    beans: ['Corn', 'Cucumber', 'Radish'],
    squash: ['Corn', 'Beans', 'Radish'],
    cabbage: ['Beets', 'Celery', 'Onions'],
    broccoli: ['Beets', 'Onions', 'Spinach'],
  };
  
  const key = plantName.toLowerCase();
  for (const [plant, list] of Object.entries(companions)) {
    if (key.includes(plant)) {
      return list;
    }
  }
  
  return ['Marigold', 'Nasturtium']; // Default companions
}

export function getAvoidPlanting(plantName: string): string[] {
  const avoid: { [key: string]: string[] } = {
    tomato: ['Cabbage', 'Fennel', 'Potatoes'],
    pepper: ['Beans', 'Fennel'],
    cucumber: ['Sage', 'Aromatic herbs'],
    lettuce: ['Parsley'],
    carrot: ['Dill', 'Parsnip'],
    beans: ['Onions', 'Garlic'],
    squash: ['Potatoes'],
    cabbage: ['Tomatoes', 'Strawberries'],
    broccoli: ['Tomatoes', 'Peppers'],
  };
  
  const key = plantName.toLowerCase();
  for (const [plant, list] of Object.entries(avoid)) {
    if (key.includes(plant)) {
      return list;
    }
  }
  
  return [];
}

export function getCropRotationAdvice(currentCrop: string, previousCrops: string[]): string {
  const currentFamily = getCropFamily(currentCrop);
  const previousFamilies = previousCrops.map(crop => getCropFamily(crop));
  
  const rules = CROP_ROTATION_RULES[currentFamily as keyof typeof CROP_ROTATION_RULES];
  if (!rules) {
    return 'Practice crop rotation by planting different plant families each season.';
  }
  
  // Check if current crop follows good rotation
  const lastFamily = previousFamilies[previousFamilies.length - 1];
  if (lastFamily === currentFamily) {
    return `⚠️ Avoid planting ${currentFamily} family crops after ${currentFamily}. This can deplete soil nutrients and increase pest/disease pressure. Consider planting ${rules.rotateAfter.join(' or ')} family crops instead.`;
  }
  
  if (rules.rotateAfter.includes(lastFamily)) {
    return `✅ Good rotation! ${currentFamily} crops grow well after ${lastFamily} crops. ${rules.benefits}`;
  }
  
  return `Consider rotating with ${rules.rotateAfter.join(' or ')} family crops next season for optimal soil health.`;
}

export function formatPlantingDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  });
}
