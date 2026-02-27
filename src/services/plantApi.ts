// Perenual Plant API integration
// Free tier: https://perenual.com/docs/api

import { API_KEYS } from '../config/apiKeys';
import { Plant, PlantType, SunRequirement, WaterRequirement } from './gardenPlannerStorage';

const PERENUAL_API_KEY = API_KEYS.PERENUAL;
const PERENUAL_BASE_URL = 'https://perenual.com/api';

export type ApiPlantImage = {
  license_name?: string;
  license_url?: string;
  original_url?: string;
  regular_url?: string;
  medium_url?: string;
  small_url?: string;
  thumbnail?: string;
};

export type PerenualPlant = {
  id: number;
  common_name: string;
  scientific_name: string[];
  other_name: string[];
  cycle: string;
  watering: string;
  sunlight: string[];
  default_image: ApiPlantImage | null;
  type?: string;
  maintenance?: string;
  care_level?: string;
  growth_rate?: string;
};

export type PlantSearchResult = PerenualPlant;

export type PlantDetails = {
  id: number;
  common_name: string;
  scientific_name: string[];
  description: string;
  watering: string;
  sunlight: string[];
  care_level: string;
  growth_rate: string;
  maintenance: string;
  soil: string[];
  pest_susceptibility: string[];
};

// Category query map for Perenual API
export const PLANT_CATEGORIES: { 
  id: string; 
  label: string; 
  icon: string; 
  query: string;
  parent?: string;
  subcategories?: string[];
}[] = [
  { id: 'all', label: 'All', icon: '🌱', query: 'tomato' },
  { 
    id: 'vegetable', 
    label: 'Vegetable', 
    icon: '🥕', 
    query: 'vegetable',
    subcategories: ['roots', 'leafy', 'fruiting']
  },
  { id: 'roots', label: 'Root Vegetables', icon: '🥔', query: 'root vegetable', parent: 'vegetable' },
  { id: 'leafy', label: 'Leafy Greens', icon: '🥬', query: 'leafy vegetable', parent: 'vegetable' },
  { id: 'fruiting', label: 'Fruiting Vegetables', icon: '🍅', query: 'fruiting vegetable', parent: 'vegetable' },
  { 
    id: 'herb', 
    label: 'Herb', 
    icon: '🌿', 
    query: 'herb',
    subcategories: ['culinary', 'medicinal']
  },
  { id: 'culinary', label: 'Culinary Herbs', icon: '🌱', query: 'culinary herb', parent: 'herb' },
  { id: 'medicinal', label: 'Medicinal Herbs', icon: '💊', query: 'medicinal herb', parent: 'herb' },
  { id: 'fruit', label: 'Fruit', icon: '🍓', query: 'fruit' },
  { id: 'flower', label: 'Flower', icon: '🌸', query: 'flower' },
  { id: 'shrub', label: 'Shrub', icon: '🌳', query: 'shrub' },
];

// In-memory cache so category switches don't re-hit API
const categoryCache: Record<string, PerenualPlant[]> = {};
const searchCache: Record<string, PerenualPlant[]> = {};

export async function fetchPlantsByCategory(category: string): Promise<PerenualPlant[]> {
  if (categoryCache[category]) {
    console.log(`[Perenual] Using cached results for category: ${category}`);
    return categoryCache[category];
  }

  const catDef = PLANT_CATEGORIES.find(c => c.id === category) || PLANT_CATEGORIES[0];
  const url = `${PERENUAL_BASE_URL}/species-list?key=${PERENUAL_API_KEY}&q=${encodeURIComponent(catDef.query)}&page=1`;
  console.log(`[Perenual] Fetching category: ${category}, query: ${catDef.query}`);
  console.log(`[Perenual] API key present: ${PERENUAL_API_KEY ? 'YES' : 'NO'}`);
  
  try {
    const response = await fetch(url);
    console.log(`[Perenual] Response status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[Perenual] API error: ${response.status} - ${errorText}`);
      throw new Error(`Failed to fetch plants: ${response.status}`);
    }
    
    const data = await response.json();
    console.log(`[Perenual] Received ${data.data?.length || 0} plants`);
    
    // Keep all plants but null out upgrade_access placeholder images
    const results: PerenualPlant[] = (data.data || []).map((p: PerenualPlant) => {
      if (p.default_image?.thumbnail?.includes('upgrade_access')) {
        return { ...p, default_image: null };
      }
      return p;
    });
    categoryCache[category] = results;
    return results;
  } catch (error) {
    console.error('[Perenual] Category fetch error:', error);
    return [];
  }
}

export async function searchPlants(query: string): Promise<PerenualPlant[]> {
  const cacheKey = query.toLowerCase().trim();
  if (searchCache[cacheKey]) {
    console.log(`[Perenual] Using cached search results for: ${query}`);
    return searchCache[cacheKey];
  }

  console.log(`[Perenual] Searching for: ${query}`);
  console.log(`[Perenual] API key present: ${PERENUAL_API_KEY ? 'YES' : 'NO'}`);
  
  try {
    const response = await fetch(
      `${PERENUAL_BASE_URL}/species-list?key=${PERENUAL_API_KEY}&q=${encodeURIComponent(query)}`
    );
    console.log(`[Perenual] Search response status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[Perenual] Search API error: ${response.status} - ${errorText}`);
      throw new Error(`Failed to search plants: ${response.status}`);
    }
    
    const data = await response.json();
    const results: PerenualPlant[] = data.data || [];
    console.log(`[Perenual] Search returned ${results.length} plants`);
    searchCache[cacheKey] = results;
    return results;
  } catch (error) {
    console.error('[Perenual] Plant search error:', error);
    return [];
  }
}

export async function getPlantDetails(plantId: number): Promise<PlantDetails | null> {
  try {
    const response = await fetch(
      `${PERENUAL_BASE_URL}/species/details/${plantId}?key=${PERENUAL_API_KEY}`
    );
    if (!response.ok) throw new Error('Failed to get plant details');
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Plant details error:', error);
    return null;
  }
}

export async function getPlantCareGuide(plantId: number): Promise<any> {
  try {
    const response = await fetch(
      `${PERENUAL_BASE_URL}/species-care-guide-list?species_id=${plantId}&key=${PERENUAL_API_KEY}`
    );
    if (!response.ok) throw new Error('Failed to get care guide');
    const data = await response.json();
    return data.data?.[0] || null;
  } catch (error) {
    console.error('Care guide error:', error);
    return null;
  }
}

// ─── Helpers to map Perenual API → local Plant interface ───────────────────

function mapSunlight(sunlight: string[]): SunRequirement {
  const joined = (sunlight || []).join(' ').toLowerCase();
  if (joined.includes('full sun')) return 'full';
  if (joined.includes('part') || joined.includes('partial')) return 'partial';
  if (joined.includes('shade') || joined.includes('filter')) return 'shade';
  return 'partial';
}

function mapWatering(watering: string): WaterRequirement {
  const w = (watering || '').toLowerCase();
  if (w.includes('frequent') || w.includes('high')) return 'high';
  if (w.includes('minimum') || w.includes('low') || w.includes('drought')) return 'low';
  return 'medium';
}

// Derive a plant type from common_name / scientific_name heuristics
function inferPlantType(plant: PerenualPlant): PlantType {
  const name = plant.common_name.toLowerCase();
  if (/tomato|pepper|cucumber|squash|lettuce|broccoli|carrot|bean|pea|onion|garlic|kale|spinach|zucchini|eggplant|celery|corn|beet/.test(name)) return 'vegetable';
  if (/basil|mint|parsley|cilantro|thyme|rosemary|sage|oregano|dill|chive|lavender/.test(name)) return 'herb';
  if (/strawberry|blueberry|raspberry|apple|cherry|peach|plum|lemon|lime|orange|fig|grape|mango/.test(name)) return 'fruit';
  if (/rose|tulip|daisy|marigold|sunflower|zinnia|petunia|pansy|orchid|lily|iris|chrysanthemum/.test(name)) return 'flower';
  if (/shrub|bush/.test(name)) return 'shrub';
  if (/tree|oak|maple|pine|fir/.test(name)) return 'tree';
  if (/vine|ivy|wisteria|clematis/.test(name)) return 'vine';
  return 'vegetable'; // default
}

// Assign grid dimensions by plant type
function gridDimsForType(type: PlantType): { width: number; height: number; spacing: number } {
  switch (type) {
    case 'tree': return { width: 4, height: 4, spacing: 8 };
    case 'shrub': return { width: 3, height: 3, spacing: 4 };
    case 'vine': return { width: 2, height: 4, spacing: 3 };
    case 'fruit': return { width: 2, height: 2, spacing: 2 };
    case 'vegetable': return { width: 1, height: 1, spacing: 1 };
    case 'herb': return { width: 1, height: 1, spacing: 0.5 };
    case 'flower': return { width: 1, height: 1, spacing: 1 };
    default: return { width: 1, height: 1, spacing: 1 };
  }
}

// Color palette by type
const TYPE_COLORS: Record<PlantType, string> = {
  vegetable: '#4CAF50',
  herb: '#26A69A',
  fruit: '#EF5350',
  flower: '#AB47BC',
  shrub: '#78909C',
  tree: '#5D4037',
  vine: '#66BB6A',
  root: '#FF7043',
  succulent: '#29B6F6',
};

// Best-effort emoji icon from name
function iconForPlant(name: string, type: PlantType): string {
  const n = name.toLowerCase();
  if (n.includes('tomato')) return '🍅';
  if (n.includes('carrot')) return '🥕';
  if (n.includes('corn')) return '🌽';
  if (n.includes('broccoli')) return '🥦';
  if (n.includes('pepper')) return '🫑';
  if (n.includes('cucumber')) return '🥒';
  if (n.includes('eggplant') || n.includes('aubergine')) return '🍆';
  if (n.includes('onion')) return '🧅';
  if (n.includes('garlic')) return '🧄';
  if (n.includes('lettuce') || n.includes('spinach') || n.includes('kale')) return '🥬';
  if (n.includes('bean')) return '🫘';
  if (n.includes('pea')) return '🟢';
  if (n.includes('potato')) return '🥔';
  if (n.includes('radish') || n.includes('beet')) return '🔴';
  if (n.includes('strawberry')) return '🍓';
  if (n.includes('blueberry')) return '🫐';
  if (n.includes('apple')) return '🍎';
  if (n.includes('cherry')) return '🍒';
  if (n.includes('lemon')) return '🍋';
  if (n.includes('peach')) return '🍑';
  if (n.includes('grape')) return '🍇';
  if (n.includes('mango')) return '🥭';
  if (n.includes('pear')) return '🍐';
  if (n.includes('banana')) return '🍌';
  if (n.includes('basil')) return '🌿';
  if (n.includes('mint')) return '🌱';
  if (n.includes('lavender')) return '💜';
  if (n.includes('rose')) return '🌹';
  if (n.includes('sunflower')) return '🌻';
  if (n.includes('tulip')) return '🌷';
  if (n.includes('daisy')) return '🌼';
  if (n.includes('lily')) return '💐';
  if (type === 'vegetable') return '🥗';
  if (type === 'herb') return '🌿';
  if (type === 'fruit') return '🍎';
  if (type === 'flower') return '🌸';
  if (type === 'tree') return '🌲';
  if (type === 'shrub') return '🌳';
  return '🌱';
}

/**
 * Convert a Perenual API plant to the local Plant model used by storage.
 * The plant id is prefixed with "api_" to distinguish from static library entries.
 */
export function mapApiPlantToGrid(apiPlant: PerenualPlant): Plant {
  const type = inferPlantType(apiPlant);
  const dims = gridDimsForType(type);

  // Clean up free-tier "Upgrade Plans" placeholder values
  const isUpgradeStr = (s: string | undefined) => !s || s.includes('Upgrade Plans');
  const cleanWatering = isUpgradeStr(apiPlant.watering) ? undefined : apiPlant.watering;
  const cleanCycle = isUpgradeStr(apiPlant.cycle) ? undefined : apiPlant.cycle;
  const cleanSunlight = Array.isArray(apiPlant.sunlight) && typeof apiPlant.sunlight[0] === 'string' && !apiPlant.sunlight[0].includes('Upgrade')
    ? apiPlant.sunlight
    : [];

  const sun = mapSunlight(cleanSunlight);
  const water = mapWatering(cleanWatering || '');
  const color = TYPE_COLORS[type] || '#4CAF50';
  const icon = iconForPlant(apiPlant.common_name, type);

  return {
    id: `api_${apiPlant.id}`,
    name: apiPlant.common_name,
    scientificName: apiPlant.scientific_name?.[0] ?? undefined,
    type,
    icon,
    color,
    thumbnailUrl: apiPlant.default_image?.thumbnail ?? undefined,
    width: dims.width,
    height: dims.height,
    spacing: dims.spacing,
    sun,
    water,
    companions: [],
    antagonists: [],
    season: ['spring', 'summer'],
    hardinessZones: [],
    description: undefined,
    careTips: [],
    perenualId: apiPlant.id,
    watering: cleanWatering,
    cycle: cleanCycle,
  };
}
