import AsyncStorage from '@react-native-async-storage/async-storage';

export type PlantType =
  | 'vegetable'
  | 'fruit'
  | 'herb'
  | 'flower'
  | 'succulent'
  | 'tree'
  | 'shrub'
  | 'vine'
  | 'root';

export type SunRequirement = 'full' | 'partial' | 'shade';

export type WaterRequirement = 'low' | 'medium' | 'high';

export type GrowthStage = 'seed' | 'sprout' | 'vegetative' | 'flowering' | 'fruiting' | 'harvest';

export interface Plant {
  id: string;
  name: string;
  scientificName?: string;
  type: PlantType;
  icon: string;
  color: string;
  width: number; // in grid cells (1ft = 1 cell typically)
  height: number; // in grid cells
  spacing: number; // minimum spacing in feet
  sun: SunRequirement;
  water: WaterRequirement;
  daysToGermination?: number;
  daysToHarvest?: number;
  companions: string[]; // plant IDs that grow well together
  antagonists: string[]; // plant IDs that don't grow well together
  season: ('spring' | 'summer' | 'fall' | 'winter')[];
  hardinessZones: string[];
  description?: string;
  careTips?: string[];
  // Optional fields for plants sourced from Perenual API
  thumbnailUrl?: string;
  perenualId?: number;
  watering?: string;
  cycle?: string;
}

export interface PlantedItem {
  id: string;
  plantId: string;
  x: number; // grid position
  y: number;
  plantedDate?: string;
  notes?: string;
  growthStage?: GrowthStage;
  health?: 'healthy' | 'needsAttention' | 'unhealthy';
}

export interface GrowthTimelineEvent {
  date: string;
  stage: GrowthStage;
  label: string;
  daysFromPlanting: number;
}

export interface PlantGrowthProgress {
  plantedItem: PlantedItem;
  plant: Plant;
  currentStage: GrowthStage;
  progressToNext: number; // 0-1
  daysSincePlanting: number;
  daysUntilHarvest: number | null;
  timeline: GrowthTimelineEvent[];
  estimatedHarvestDate: string | null;
}

export interface GardenBed {
  id: string;
  name: string;
  width: number; // in grid cells
  height: number;
  plants: PlantedItem[];
  sunlightDirection: 'north' | 'south' | 'east' | 'west';
  soilType?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Garden {
  id: string;
  name: string;
  beds: GardenBed[];
  climate?: string;
  hardinessZone?: string;
  createdAt: number;
  updatedAt: number;
}

const GARDEN_STORAGE_KEY = '@garden_pea_gardens';

// Plant Library Data
export const plantLibrary: Plant[] = [
  {
    id: 'tomato',
    name: 'Tomato',
    scientificName: 'Solanum lycopersicum',
    type: 'vegetable',
    icon: '🍅',
    color: '#FF6B6B',
    width: 2,
    height: 2,
    spacing: 2,
    sun: 'full',
    water: 'medium',
    daysToGermination: 7,
    daysToHarvest: 80,
    companions: ['basil', 'marigold', 'carrot', 'onion'],
    antagonists: ['potato', 'fennel'],
    season: ['spring', 'summer'],
    hardinessZones: ['3', '4', '5', '6', '7', '8', '9', '10'],
    description: 'Versatile fruit used as vegetable. Needs staking or caging.',
    careTips: ['Prune suckers for better air circulation', 'Water deeply and consistently'],
  },
  {
    id: 'carrot',
    name: 'Carrot',
    scientificName: 'Daucus carota',
    type: 'root',
    icon: '🥕',
    color: '#FFA500',
    width: 1,
    height: 1,
    spacing: 0.5,
    sun: 'full',
    water: 'medium',
    daysToGermination: 14,
    daysToHarvest: 70,
    companions: ['tomato', 'onion', 'lettuce', 'peas'],
    antagonists: ['dill'],
    season: ['spring', 'fall'],
    hardinessZones: ['3', '4', '5', '6', '7', '8', '9', '10'],
    description: 'Root vegetable, needs loose, sandy soil.',
    careTips: ['Thin seedlings to prevent crowding', 'Keep soil moist during germination'],
  },
  {
    id: 'lettuce',
    name: 'Lettuce',
    scientificName: 'Lactuca sativa',
    type: 'vegetable',
    icon: '🥬',
    color: '#90EE90',
    width: 1,
    height: 1,
    spacing: 0.5,
    sun: 'partial',
    water: 'high',
    daysToGermination: 7,
    daysToHarvest: 45,
    companions: ['carrot', 'radish', 'strawberry'],
    antagonists: ['broccoli', 'cabbage'],
    season: ['spring', 'fall'],
    hardinessZones: ['4', '5', '6', '7', '8', '9'],
    description: 'Fast-growing leafy green. Prefers cooler weather.',
    careTips: ['Keep soil consistently moist', 'Harvest outer leaves first'],
  },
  {
    id: 'basil',
    name: 'Basil',
    scientificName: 'Ocimum basilicum',
    type: 'herb',
    icon: '🌿',
    color: '#228B22',
    width: 1,
    height: 1,
    spacing: 1,
    sun: 'full',
    water: 'medium',
    daysToGermination: 7,
    daysToHarvest: 60,
    companions: ['tomato', 'pepper'],
    antagonists: ['rue'],
    season: ['spring', 'summer'],
    hardinessZones: ['4', '5', '6', '7', '8', '9', '10'],
    description: 'Aromatic herb, excellent companion for tomatoes.',
    careTips: ['Pinch flowers to promote leaf growth', 'Harvest regularly'],
  },
  {
    id: 'pepper',
    name: 'Bell Pepper',
    scientificName: 'Capsicum annuum',
    type: 'vegetable',
    icon: '🫑',
    color: '#FFD700',
    width: 2,
    height: 2,
    spacing: 1.5,
    sun: 'full',
    water: 'medium',
    daysToGermination: 10,
    daysToHarvest: 75,
    companions: ['basil', 'tomato', 'onion'],
    antagonists: ['fennel'],
    season: ['spring', 'summer'],
    hardinessZones: ['4', '5', '6', '7', '8', '9', '10'],
    description: 'Sweet pepper, needs warm soil.',
    careTips: ['Use mulch to retain moisture', 'Support with stakes if needed'],
  },
  {
    id: 'cucumber',
    name: 'Cucumber',
    scientificName: 'Cucumis sativus',
    type: 'vine',
    icon: '🥒',
    color: '#32CD32',
    width: 2,
    height: 4,
    spacing: 3,
    sun: 'full',
    water: 'high',
    daysToGermination: 7,
    daysToHarvest: 60,
    companions: ['corn', 'beans', 'radish'],
    antagonists: ['potato', 'sage'],
    season: ['spring', 'summer'],
    hardinessZones: ['4', '5', '6', '7', '8', '9', '10'],
    description: 'Vining plant, needs trellis support.',
    careTips: ['Provide vertical support', 'Keep soil consistently moist'],
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    scientificName: 'Helianthus annuus',
    type: 'flower',
    icon: '🌻',
    color: '#FFD700',
    width: 2,
    height: 6,
    spacing: 2,
    sun: 'full',
    water: 'low',
    daysToGermination: 10,
    daysToHarvest: 85,
    companions: ['corn', 'cucumber'],
    antagonists: ['potato'],
    season: ['spring', 'summer'],
    hardinessZones: ['2', '3', '4', '5', '6', '7', '8', '9', '10'],
    description: 'Tall ornamental, attracts pollinators.',
    careTips: ['Staking may be needed for tall varieties', 'Protect from birds at seed stage'],
  },
  {
    id: 'broccoli',
    name: 'Broccoli',
    scientificName: 'Brassica oleracea',
    type: 'vegetable',
    icon: '🥦',
    color: '#228B22',
    width: 2,
    height: 2,
    spacing: 1.5,
    sun: 'full',
    water: 'medium',
    daysToGermination: 7,
    daysToHarvest: 90,
    companions: ['onion', 'celery', 'marigold'],
    antagonists: ['tomato', 'strawberry'],
    season: ['spring', 'fall'],
    hardinessZones: ['3', '4', '5', '6', '7', '8', '9', '10'],
    description: 'Cool weather crop, produces large heads.',
    careTips: ['Protect from cabbage worms', 'Harvest before flowers open'],
  },
  {
    id: 'onion',
    name: 'Onion',
    scientificName: 'Allium cepa',
    type: 'vegetable',
    icon: '🧅',
    color: '#FFA500',
    width: 1,
    height: 1,
    spacing: 0.5,
    sun: 'full',
    water: 'medium',
    daysToGermination: 10,
    daysToHarvest: 100,
    companions: ['carrot', 'lettuce', 'broccoli'],
    antagonists: ['beans', 'peas'],
    season: ['spring', 'fall'],
    hardinessZones: ['3', '4', '5', '6', '7', '8', '9', '10'],
    description: 'Bulb vegetable, natural pest deterrent.',
    careTips: ['Keep weeded - onions compete poorly', 'Harvest when tops fall over'],
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    scientificName: 'Fragaria × ananassa',
    type: 'fruit',
    icon: '🍓',
    color: '#FF6B6B',
    width: 1,
    height: 1,
    spacing: 1,
    sun: 'full',
    water: 'medium',
    daysToGermination: 21,
    daysToHarvest: 120,
    companions: ['lettuce', 'spinach'],
    antagonists: ['broccoli', 'cabbage'],
    season: ['spring', 'summer'],
    hardinessZones: ['3', '4', '5', '6', '7', '8', '9', '10'],
    description: 'Perennial fruit, spreads via runners.',
    careTips: ['Mulch with straw to prevent rotting', 'Renovate bed yearly'],
  },
  {
    id: 'corn',
    name: 'Sweet Corn',
    scientificName: 'Zea mays',
    type: 'vegetable',
    icon: '🌽',
    color: '#FFD700',
    width: 2,
    height: 8,
    spacing: 1,
    sun: 'full',
    water: 'high',
    daysToGermination: 10,
    daysToHarvest: 80,
    companions: ['beans', 'cucumber', 'squash'],
    antagonists: ['tomato'],
    season: ['spring', 'summer'],
    hardinessZones: ['3', '4', '5', '6', '7', '8', '9', '10'],
    description: 'Tall grain, plant in blocks for pollination.',
    careTips: ['Plant in blocks, not rows', 'Water deeply during tasseling'],
  },
  {
    id: 'bean',
    name: 'Green Beans',
    scientificName: 'Phaseolus vulgaris',
    type: 'vegetable',
    icon: '🫘',
    color: '#90EE90',
    width: 1,
    height: 3,
    spacing: 0.5,
    sun: 'full',
    water: 'medium',
    daysToGermination: 8,
    daysToHarvest: 55,
    companions: ['corn', 'cucumber', 'radish'],
    antagonists: ['onion', 'garlic'],
    season: ['spring', 'summer'],
    hardinessZones: ['3', '4', '5', '6', '7', '8', '9', '10'],
    description: 'Nitrogen-fixing legume, needs trellis for pole varieties.',
    careTips: ['Harvest regularly to encourage more production', 'Do not handle when wet'],
  },
];

export const getPlantById = (id: string): Plant | undefined => {
  return plantLibrary.find(p => p.id === id);
};

export const getCompanionStatus = (plant1Id: string, plant2Id: string): 'companion' | 'antagonist' | 'neutral' => {
  const plant1 = getPlantById(plant1Id);
  if (!plant1) return 'neutral';

  if (plant1.companions.includes(plant2Id)) return 'companion';
  if (plant1.antagonists.includes(plant2Id)) return 'antagonist';
  return 'neutral';
};

export const getPlantsByType = (type: PlantType): Plant[] => {
  return plantLibrary.filter(p => p.type === type);
};

export const searchPlants = (query: string): Plant[] => {
  const lowerQuery = query.toLowerCase();
  return plantLibrary.filter(
    p =>
      p.name.toLowerCase().includes(lowerQuery) ||
      p.scientificName?.toLowerCase().includes(lowerQuery)
  );
};

// Storage Functions
export async function getGardens(): Promise<Garden[]> {
  try {
    const data = await AsyncStorage.getItem(GARDEN_STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data) as Garden[];
  } catch (error) {
    console.error('Error loading gardens:', error);
    return [];
  }
}

export async function saveGarden(garden: Omit<Garden, 'id' | 'createdAt' | 'updatedAt'>): Promise<Garden> {
  try {
    const gardens = await getGardens();
    const now = Date.now();
    const newGarden: Garden = {
      ...garden,
      id: now.toString(),
      createdAt: now,
      updatedAt: now,
    };
    gardens.push(newGarden);
    await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardens));
    return newGarden;
  } catch (error) {
    console.error('Error saving garden:', error);
    throw error;
  }
}

export async function updateGarden(id: string, updates: Partial<Garden>): Promise<void> {
  try {
    const gardens = await getGardens();
    const index = gardens.findIndex(g => g.id === id);
    if (index === -1) throw new Error('Garden not found');

    gardens[index] = {
      ...gardens[index],
      ...updates,
      updatedAt: Date.now(),
    };
    await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardens));
  } catch (error) {
    console.error('Error updating garden:', error);
    throw error;
  }
}

export async function deleteGarden(id: string): Promise<void> {
  try {
    const gardens = await getGardens();
    const filtered = gardens.filter(g => g.id !== id);
    await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Error deleting garden:', error);
    throw error;
  }
}

export async function addGardenBed(
  gardenId: string,
  bed: Omit<GardenBed, 'id' | 'createdAt' | 'updatedAt'>
): Promise<GardenBed> {
  try {
    const gardens = await getGardens();
    const gardenIndex = gardens.findIndex(g => g.id === gardenId);
    if (gardenIndex === -1) throw new Error('Garden not found');

    const now = Date.now();
    const newBed: GardenBed = {
      ...bed,
      id: now.toString(),
      createdAt: now,
      updatedAt: now,
    };

    gardens[gardenIndex].beds.push(newBed);
    gardens[gardenIndex].updatedAt = now;

    await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardens));
    return newBed;
  } catch (error) {
    console.error('Error adding garden bed:', error);
    throw error;
  }
}

export async function updateGardenBed(
  gardenId: string,
  bedId: string,
  updates: Partial<GardenBed>
): Promise<void> {
  try {
    const gardens = await getGardens();
    const gardenIndex = gardens.findIndex(g => g.id === gardenId);
    if (gardenIndex === -1) throw new Error('Garden not found');

    const bedIndex = gardens[gardenIndex].beds.findIndex(b => b.id === bedId);
    if (bedIndex === -1) throw new Error('Bed not found');

    gardens[gardenIndex].beds[bedIndex] = {
      ...gardens[gardenIndex].beds[bedIndex],
      ...updates,
      updatedAt: Date.now(),
    };
    gardens[gardenIndex].updatedAt = Date.now();

    await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardens));
  } catch (error) {
    console.error('Error updating garden bed:', error);
    throw error;
  }
}

export async function deleteGardenBed(gardenId: string, bedId: string): Promise<void> {
  try {
    const gardens = await getGardens();
    const gardenIndex = gardens.findIndex(g => g.id === gardenId);
    if (gardenIndex === -1) throw new Error('Garden not found');

    gardens[gardenIndex].beds = gardens[gardenIndex].beds.filter(b => b.id !== bedId);
    gardens[gardenIndex].updatedAt = Date.now();

    await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardens));
  } catch (error) {
    console.error('Error deleting garden bed:', error);
    throw error;
  }
}

export async function addPlantToBed(
  gardenId: string,
  bedId: string,
  plantedItem: Omit<PlantedItem, 'id'>
): Promise<PlantedItem> {
  try {
    const gardens = await getGardens();
    const gardenIndex = gardens.findIndex(g => g.id === gardenId);
    if (gardenIndex === -1) throw new Error('Garden not found');

    const bedIndex = gardens[gardenIndex].beds.findIndex(b => b.id === bedId);
    if (bedIndex === -1) throw new Error('Bed not found');

    const newItem: PlantedItem = {
      ...plantedItem,
      id: Date.now().toString(),
      plantedDate: plantedItem.plantedDate || new Date().toISOString(),
    };

    gardens[gardenIndex].beds[bedIndex].plants.push(newItem);
    gardens[gardenIndex].beds[bedIndex].updatedAt = Date.now();
    gardens[gardenIndex].updatedAt = Date.now();

    await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardens));
    return newItem;
  } catch (error) {
    console.error('Error adding plant to bed:', error);
    throw error;
  }
}

export async function removePlantFromBed(
  gardenId: string,
  bedId: string,
  plantedItemId: string
): Promise<void> {
  try {
    const gardens = await getGardens();
    const gardenIndex = gardens.findIndex(g => g.id === gardenId);
    if (gardenIndex === -1) throw new Error('Garden not found');

    const bedIndex = gardens[gardenIndex].beds.findIndex(b => b.id === bedId);
    if (bedIndex === -1) throw new Error('Bed not found');

    gardens[gardenIndex].beds[bedIndex].plants = gardens[gardenIndex].beds[bedIndex].plants.filter(
      p => p.id !== plantedItemId
    );
    gardens[gardenIndex].beds[bedIndex].updatedAt = Date.now();
    gardens[gardenIndex].updatedAt = Date.now();

    await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardens));
  } catch (error) {
    console.error('Error removing plant from bed:', error);
    throw error;
  }
}

export async function updatePlantedItem(
  gardenId: string,
  bedId: string,
  plantedItemId: string,
  updates: Partial<PlantedItem>
): Promise<void> {
  try {
    const gardens = await getGardens();
    const gardenIndex = gardens.findIndex(g => g.id === gardenId);
    if (gardenIndex === -1) throw new Error('Garden not found');

    const bedIndex = gardens[gardenIndex].beds.findIndex(b => b.id === bedId);
    if (bedIndex === -1) throw new Error('Bed not found');

    const plantIndex = gardens[gardenIndex].beds[bedIndex].plants.findIndex(
      p => p.id === plantedItemId
    );
    if (plantIndex === -1) throw new Error('Plant not found');

    gardens[gardenIndex].beds[bedIndex].plants[plantIndex] = {
      ...gardens[gardenIndex].beds[bedIndex].plants[plantIndex],
      ...updates,
    };
    gardens[gardenIndex].beds[bedIndex].updatedAt = Date.now();
    gardens[gardenIndex].updatedAt = Date.now();

    await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardens));
  } catch (error) {
    console.error('Error updating planted item:', error);
    throw error;
  }
}

// Growth Timeline Functions
export function calculateGrowthProgress(
  plantedItem: PlantedItem,
  plant: Plant
): PlantGrowthProgress {
  const plantedDate = plantedItem.plantedDate
    ? new Date(plantedItem.plantedDate)
    : new Date();
  const now = new Date();
  const daysSincePlanting = Math.floor(
    (now.getTime() - plantedDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  // Calculate timeline stages
  const timeline: GrowthTimelineEvent[] = [];
  let currentOffset = 0;

  // Seed stage (planting day)
  timeline.push({
    date: plantedDate.toISOString(),
    stage: 'seed',
    label: 'Planted',
    daysFromPlanting: 0,
  });

  // Sprout stage
  if (plant.daysToGermination) {
    currentOffset = plant.daysToGermination;
    const sproutDate = new Date(plantedDate);
    sproutDate.setDate(sproutDate.getDate() + currentOffset);
    timeline.push({
      date: sproutDate.toISOString(),
      stage: 'sprout',
      label: 'Sprouting',
      daysFromPlanting: currentOffset,
    });
  }

  // Vegetative stage (midway between sprout and harvest)
  if (plant.daysToHarvest) {
    const vegetativeOffset = Math.floor(
      (plant.daysToGermination || 0 + plant.daysToHarvest) / 2
    );
    const vegDate = new Date(plantedDate);
    vegDate.setDate(vegDate.getDate() + vegetativeOffset);
    timeline.push({
      date: vegDate.toISOString(),
      stage: 'vegetative',
      label: 'Growing',
      daysFromPlanting: vegetativeOffset,
    });

    // Flowering stage (70% to harvest)
    const floweringOffset = Math.floor(plant.daysToHarvest * 0.7);
    const flowerDate = new Date(plantedDate);
    flowerDate.setDate(flowerDate.getDate() + floweringOffset);
    timeline.push({
      date: flowerDate.toISOString(),
      stage: 'flowering',
      label: 'Flowering',
      daysFromPlanting: floweringOffset,
    });

    // Fruiting stage (85% to harvest)
    const fruitingOffset = Math.floor(plant.daysToHarvest * 0.85);
    const fruitDate = new Date(plantedDate);
    fruitDate.setDate(fruitDate.getDate() + fruitingOffset);
    timeline.push({
      date: fruitDate.toISOString(),
      stage: 'fruiting',
      label: 'Fruiting',
      daysFromPlanting: fruitingOffset,
    });

    // Harvest stage
    const harvestDate = new Date(plantedDate);
    harvestDate.setDate(harvestDate.getDate() + plant.daysToHarvest);
    timeline.push({
      date: harvestDate.toISOString(),
      stage: 'harvest',
      label: 'Harvest Ready',
      daysFromPlanting: plant.daysToHarvest,
    });
  }

  // Determine current stage
  let currentStage: GrowthStage = 'seed';
  let progressToNext = 0;
  let daysUntilHarvest: number | null = null;
  let estimatedHarvestDate: string | null = null;

  if (plant.daysToHarvest) {
    daysUntilHarvest = Math.max(0, plant.daysToHarvest - daysSincePlanting);
    const harvestDate = new Date(plantedDate);
    harvestDate.setDate(harvestDate.getDate() + plant.daysToHarvest);
    estimatedHarvestDate = harvestDate.toISOString();

    // Find current stage based on days
    for (let i = timeline.length - 1; i >= 0; i--) {
      if (daysSincePlanting >= timeline[i].daysFromPlanting) {
        currentStage = timeline[i].stage;

        // Calculate progress to next stage
        const nextStage = timeline[i + 1];
        if (nextStage) {
          const stageDuration = nextStage.daysFromPlanting - timeline[i].daysFromPlanting;
          const daysIntoStage = daysSincePlanting - timeline[i].daysFromPlanting;
          progressToNext = Math.min(1, daysIntoStage / stageDuration);
        } else {
          progressToNext = 1;
        }
        break;
      }
    }
  }

  return {
    plantedItem,
    plant,
    currentStage,
    progressToNext,
    daysSincePlanting,
    daysUntilHarvest,
    timeline,
    estimatedHarvestDate,
  };
}

export function getBedGrowthProgress(
  bed: GardenBed
): PlantGrowthProgress[] {
  return bed.plants
    .map(p => {
      const plant = getPlantById(p.plantId);
      if (!plant) return null;
      return calculateGrowthProgress(p, plant);
    })
    .filter((p): p is PlantGrowthProgress => p !== null);
}

// Garden-Aware Mindful Prompts
export const gardenStagePrompts: Record<GrowthStage, string[]> = {
  seed: [
    "As you plant these seeds, what intentions are you planting in your own life?",
    "Every garden begins with a single seed. What small step can you take today toward a larger goal?",
    "The seed holds infinite potential. What possibilities are you nurturing within yourself?",
    "Patience is required for germination. Where in your life could you practice more patience?",
  ],
  sprout: [
    "New growth is appearing. What new habits or ideas are sprouting in your life?",
    "The first leaves unfurl toward the light. What are you reaching toward?",
    "Tiny sprouts break through the soil. What barriers are you breaking through?",
    "New life emerges. What in you is ready to be seen?",
  ],
  vegetative: [
    "Your plants are establishing strong roots. What grounds you and gives you strength?",
    "Growth continues even when we can't see it. What quiet growth is happening in your life?",
    "Leaves multiply and stems strengthen. How are you building your inner resources?",
    "The garden fills with green. What abundance already exists in your life?",
  ],
  flowering: [
    "Blossoms appear, attracting pollinators. What beauty are you sharing with the world?",
    "Flowers signal transformation. What is transforming in your life right now?",
    "The garden reaches its showy peak. How do you celebrate your growth?",
    "Flowers remind us that beauty is temporary. What precious moment can you appreciate today?",
  ],
  fruiting: [
    "The promise of harvest approaches. What fruits are you beginning to see from your efforts?",
    "Energy shifts from growth to creation. What are you creating in your life?",
    "The garden offers its bounty. How do you receive abundance?",
    "Fruits swell with potential. What is coming to fruition for you?",
  ],
  harvest: [
    "It's time to gather what you've grown. What lessons has this season taught you?",
    "Harvest is both an end and a beginning. What are you completing, and what comes next?",
    "The fruits of your labor are ready. How do you celebrate your accomplishments?",
    "Sharing the harvest multiplies joy. How can you share your abundance with others?",
  ],
};

export function getGardenAwarePrompt(bed: GardenBed): string | null {
  const progress = getBedGrowthProgress(bed);
  if (progress.length === 0) return null;

  // Find the most "interesting" stage - prefer flowering/sprouting
  const stagePriority: GrowthStage[] = ['flowering', 'sprout', 'fruiting', 'vegetative', 'harvest', 'seed'];

  for (const stage of stagePriority) {
    const plantsInStage = progress.filter(p => p.currentStage === stage);
    if (plantsInStage.length > 0) {
      const prompts = gardenStagePrompts[stage];
      return prompts[Math.floor(Math.random() * prompts.length)];
    }
  }

  return null;
}

export function getGardenGrowthSummary(bed: GardenBed): {
  totalPlants: number;
  readyForHarvest: number;
  needsAttention: number;
  averageProgress: number;
} {
  const progress = getBedGrowthProgress(bed);

  return {
    totalPlants: progress.length,
    readyForHarvest: progress.filter(p => p.currentStage === 'harvest').length,
    needsAttention: bed.plants.filter(p => p.health === 'needsAttention').length,
    averageProgress:
      progress.length > 0
        ? progress.reduce((sum, p) => sum + p.progressToNext, 0) / progress.length
        : 0,
  };
}

// Default garden initialization
export async function initializeDefaultGarden(): Promise<void> {
  try {
    const gardens = await getGardens();

    // Only create default if no gardens exist
    if (gardens.length === 0) {
      const now = Date.now();
      const defaultGarden: Garden = {
        id: now.toString(),
        name: 'My First Garden',
        beds: [
          {
            id: (now + 1).toString(),
            name: 'Starter Bed',
            width: 8,
            height: 6,
            plants: [
              {
                id: (now + 2).toString(),
                plantId: 'tomato',
                x: 1,
                y: 1,
                plantedDate: new Date().toISOString(),
                growthStage: 'seed',
                health: 'healthy',
              },
              {
                id: (now + 3).toString(),
                plantId: 'basil',
                x: 4,
                y: 1,
                plantedDate: new Date().toISOString(),
                growthStage: 'seed',
                health: 'healthy',
              },
            ],
            sunlightDirection: 'south',
            soilType: 'loamy',
            createdAt: now,
            updatedAt: now,
          },
        ],
        climate: 'temperate',
        hardinessZone: '7',
        createdAt: now,
        updatedAt: now,
      };

      await AsyncStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify([defaultGarden]));
    }
  } catch (error) {
    console.error('Error initializing default garden:', error);
  }
}

