export interface CompanionPlantingTip {
  plantName: string;
  companions: CompanionDetail[];
  antagonists: CompanionDetail[];
  benefits: string[];
  tips: string[];
  category: 'vegetable' | 'herb' | 'flower' | 'fruit';
}

export interface CompanionDetail {
  plant: string;
  reason: string;
  benefit: string;
}

const COMPANION_PLANTING_DATABASE: CompanionPlantingTip[] = [
  {
    plantName: 'Tomatoes',
    category: 'vegetable',
    companions: [
      {
        plant: 'Basil',
        reason: 'Repels aphids, whiteflies, and hornworms',
        benefit: 'Improves flavor and growth',
      },
      {
        plant: 'Marigolds',
        reason: 'Deters nematodes and aphids',
        benefit: 'Natural pest control',
      },
      {
        plant: 'Carrots',
        reason: 'Carrots loosen soil for tomato roots',
        benefit: 'Improved root development',
      },
      {
        plant: 'Onions',
        reason: 'Repels aphids and spider mites',
        benefit: 'Pest deterrent',
      },
      {
        plant: 'Nasturtiums',
        reason: 'Attracts aphids away from tomatoes',
        benefit: 'Trap crop for pests',
      },
    ],
    antagonists: [
      {
        plant: 'Cabbage',
        reason: 'Competes for nutrients',
        benefit: 'Stunted growth for both',
      },
      {
        plant: 'Fennel',
        reason: 'Inhibits tomato growth',
        benefit: 'Allelopathic effects',
      },
      {
        plant: 'Potatoes',
        reason: 'Both susceptible to blight',
        benefit: 'Increased disease risk',
      },
    ],
    benefits: [
      'Maximize space with vertical growing',
      'Improved pest resistance',
      'Better flavor development',
      'Natural disease prevention',
    ],
    tips: [
      'Plant basil at the base of tomato plants for best results',
      'Use marigolds as border plants around tomato beds',
      'Interplant with carrots for efficient space use',
      'Avoid planting near brassicas (cabbage family)',
    ],
  },
  {
    plantName: 'Peppers',
    category: 'vegetable',
    companions: [
      {
        plant: 'Basil',
        reason: 'Repels aphids and mosquitoes',
        benefit: 'Improved growth and flavor',
      },
      {
        plant: 'Onions',
        reason: 'Deters aphids and beetles',
        benefit: 'Natural pest control',
      },
      {
        plant: 'Spinach',
        reason: 'Provides ground cover',
        benefit: 'Moisture retention',
      },
      {
        plant: 'Oregano',
        reason: 'Attracts beneficial insects',
        benefit: 'Natural pollination',
      },
    ],
    antagonists: [
      {
        plant: 'Beans',
        reason: 'Competes for nutrients',
        benefit: 'Reduced yields',
      },
      {
        plant: 'Fennel',
        reason: 'Inhibits pepper growth',
        benefit: 'Stunted development',
      },
    ],
    benefits: [
      'Enhanced pest resistance',
      'Better space utilization',
      'Improved soil health',
    ],
    tips: [
      'Plant herbs around pepper plants for pest control',
      'Use spinach as a living mulch',
      'Keep away from fennel and beans',
    ],
  },
  {
    plantName: 'Cucumbers',
    category: 'vegetable',
    companions: [
      {
        plant: 'Beans',
        reason: 'Beans fix nitrogen in soil',
        benefit: 'Improved soil fertility',
      },
      {
        plant: 'Peas',
        reason: 'Nitrogen fixation',
        benefit: 'Enhanced growth',
      },
      {
        plant: 'Radishes',
        reason: 'Repels cucumber beetles',
        benefit: 'Natural pest control',
      },
      {
        plant: 'Sunflowers',
        reason: 'Provides shade and trellis',
        benefit: 'Vertical support',
      },
      {
        plant: 'Dill',
        reason: 'Attracts beneficial insects',
        benefit: 'Natural pollination',
      },
    ],
    antagonists: [
      {
        plant: 'Sage',
        reason: 'Inhibits cucumber growth',
        benefit: 'Reduced yields',
      },
      {
        plant: 'Aromatic herbs',
        reason: 'Can stunt growth',
        benefit: 'Poor development',
      },
    ],
    benefits: [
      'Vertical growing saves space',
      'Natural pest deterrents',
      'Improved pollination',
    ],
    tips: [
      'Plant radishes as a trap crop for beetles',
      'Use sunflowers as natural trellises',
      'Interplant with beans for nitrogen',
    ],
  },
  {
    plantName: 'Lettuce',
    category: 'vegetable',
    companions: [
      {
        plant: 'Carrots',
        reason: 'Different root depths',
        benefit: 'Efficient space use',
      },
      {
        plant: 'Radishes',
        reason: 'Quick harvest before lettuce matures',
        benefit: 'Succession planting',
      },
      {
        plant: 'Strawberries',
        reason: 'Provides ground cover',
        benefit: 'Moisture retention',
      },
      {
        plant: 'Chives',
        reason: 'Repels aphids',
        benefit: 'Natural pest control',
      },
    ],
    antagonists: [
      {
        plant: 'Parsley',
        reason: 'Competes for nutrients',
        benefit: 'Stunted growth',
      },
    ],
    benefits: [
      'Quick growing crop',
      'Shade-tolerant',
      'Good for succession planting',
    ],
    tips: [
      'Plant in partial shade of taller plants',
      'Use as a border crop',
      'Succession plant every 2 weeks',
    ],
  },
  {
    plantName: 'Carrots',
    category: 'vegetable',
    companions: [
      {
        plant: 'Onions',
        reason: 'Repels carrot flies',
        benefit: 'Primary pest control',
      },
      {
        plant: 'Leeks',
        reason: 'Deters carrot flies',
        benefit: 'Natural pest barrier',
      },
      {
        plant: 'Rosemary',
        reason: 'Strong scent masks carrots',
        benefit: 'Confuses pests',
      },
      {
        plant: 'Sage',
        reason: 'Repels carrot flies',
        benefit: 'Pest deterrent',
      },
    ],
    antagonists: [
      {
        plant: 'Dill',
        reason: 'Attracts carrot flies',
        benefit: 'Increased pest pressure',
      },
      {
        plant: 'Parsnip',
        reason: 'Same pest susceptibility',
        benefit: 'Disease spread',
      },
    ],
    benefits: [
      'Deep roots improve soil structure',
      'Good for succession planting',
      'Stores well',
    ],
    tips: [
      'Plant with onions in alternating rows',
      'Use aromatic herbs as borders',
      'Avoid planting near dill',
    ],
  },
  {
    plantName: 'Beans',
    category: 'vegetable',
    companions: [
      {
        plant: 'Corn',
        reason: 'Provides natural trellis',
        benefit: 'Vertical support',
      },
      {
        plant: 'Squash',
        reason: 'Three Sisters planting',
        benefit: 'Mutual benefits',
      },
      {
        plant: 'Cucumber',
        reason: 'Beans provide nitrogen',
        benefit: 'Soil enrichment',
      },
      {
        plant: 'Radish',
        reason: 'Repels bean beetles',
        benefit: 'Natural pest control',
      },
    ],
    antagonists: [
      {
        plant: 'Onions',
        reason: 'Inhibits bean growth',
        benefit: 'Reduced yields',
      },
      {
        plant: 'Garlic',
        reason: 'Stunts bean development',
        benefit: 'Poor growth',
      },
    ],
    benefits: [
      'Fixes nitrogen in soil',
      'Improves soil for future crops',
      'Vertical growing option',
    ],
    tips: [
      'Plant with corn and squash (Three Sisters)',
      'Avoid allium family plants',
      'Use as a soil builder',
    ],
  },
  {
    plantName: 'Squash',
    category: 'vegetable',
    companions: [
      {
        plant: 'Corn',
        reason: 'Provides shade for squash',
        benefit: 'Moisture retention',
      },
      {
        plant: 'Beans',
        reason: 'Nitrogen fixation',
        benefit: 'Soil enrichment',
      },
      {
        plant: 'Radish',
        reason: 'Repels squash bugs',
        benefit: 'Natural pest control',
      },
      {
        plant: 'Nasturtiums',
        reason: 'Deters squash bugs',
        benefit: 'Pest deterrent',
      },
    ],
    antagonists: [
      {
        plant: 'Potatoes',
        reason: 'Competes for space and nutrients',
        benefit: 'Reduced yields',
      },
    ],
    benefits: [
      'Large leaves suppress weeds',
      'Sprawling growth covers soil',
      'Good for Three Sisters planting',
    ],
    tips: [
      'Plant with corn and beans',
      'Use nasturtiums as border plants',
      'Give plenty of space to sprawl',
    ],
  },
  {
    plantName: 'Cabbage',
    category: 'vegetable',
    companions: [
      {
        plant: 'Beets',
        reason: 'Different nutrient needs',
        benefit: 'Efficient resource use',
      },
      {
        plant: 'Celery',
        reason: 'Repels cabbage moths',
        benefit: 'Natural pest control',
      },
      {
        plant: 'Onions',
        reason: 'Deters cabbage worms',
        benefit: 'Pest deterrent',
      },
      {
        plant: 'Thyme',
        reason: 'Repels cabbage moths',
        benefit: 'Aromatic protection',
      },
    ],
    antagonists: [
      {
        plant: 'Tomatoes',
        reason: 'Competes for nutrients',
        benefit: 'Stunted growth',
      },
      {
        plant: 'Strawberries',
        reason: 'Inhibits growth',
        benefit: 'Poor development',
      },
    ],
    benefits: [
      'Cool season crop',
      'Good for fall gardens',
      'Stores well',
    ],
    tips: [
      'Plant with aromatic herbs for pest control',
      'Use row covers for additional protection',
      'Avoid nightshade family plants',
    ],
  },
];

export function getCompanionPlantingTips(plantName: string): CompanionPlantingTip | null {
  const normalized = plantName.toLowerCase();
  return COMPANION_PLANTING_DATABASE.find(tip => 
    tip.plantName.toLowerCase().includes(normalized) || 
    normalized.includes(tip.plantName.toLowerCase())
  ) || null;
}

export function getAllCompanionPlantingTips(): CompanionPlantingTip[] {
  return COMPANION_PLANTING_DATABASE;
}

export function searchCompanionPlants(query: string): CompanionPlantingTip[] {
  const normalized = query.toLowerCase();
  return COMPANION_PLANTING_DATABASE.filter(tip =>
    tip.plantName.toLowerCase().includes(normalized) ||
    tip.companions.some(c => c.plant.toLowerCase().includes(normalized)) ||
    tip.antagonists.some(a => a.plant.toLowerCase().includes(normalized))
  );
}

export function getCompanionsByCategory(category: CompanionPlantingTip['category']): CompanionPlantingTip[] {
  return COMPANION_PLANTING_DATABASE.filter(tip => tip.category === category);
}

export function generateCompanionPlantingLayout(plants: string[]): {
  compatible: string[][];
  warnings: string[];
} {
  const compatible: string[][] = [];
  const warnings: string[] = [];
  
  // Check each pair of plants
  for (let i = 0; i < plants.length; i++) {
    for (let j = i + 1; j < plants.length; j++) {
      const plant1 = plants[i];
      const plant2 = plants[j];
      
      const tips1 = getCompanionPlantingTips(plant1);
      const tips2 = getCompanionPlantingTips(plant2);
      
      if (tips1) {
        // Check if plant2 is a companion
        const isCompanion = tips1.companions.some(c => 
          plant2.toLowerCase().includes(c.plant.toLowerCase())
        );
        
        // Check if plant2 is an antagonist
        const isAntagonist = tips1.antagonists.some(a => 
          plant2.toLowerCase().includes(a.plant.toLowerCase())
        );
        
        if (isCompanion) {
          compatible.push([plant1, plant2]);
        }
        
        if (isAntagonist) {
          warnings.push(`⚠️ Avoid planting ${plant1} near ${plant2}`);
        }
      }
    }
  }
  
  return { compatible, warnings };
}
