export interface PlantingWindow {
  startMonth: number; // 0-11 (Jan-Dec)
  endMonth: number;
  description: string;
}

export interface ZonePlantRecommendation {
  plantName: string;
  commonName: string;
  category: 'vegetable' | 'herb' | 'flower' | 'fruit';
  springPlanting?: PlantingWindow;
  fallPlanting?: PlantingWindow;
  harvestWindow?: PlantingWindow;
  daysToMaturity: number;
  notes: string;
  difficulty: 'easy' | 'moderate' | 'challenging';
}

export interface SeasonalGuide {
  zone: string;
  lastFrostDate: string; // e.g., "April 15"
  firstFrostDate: string; // e.g., "October 15"
  growingSeasonDays: number;
  recommendations: ZonePlantRecommendation[];
}

// Hardiness zone planting guides
export const seasonalPlantingGuides: Record<string, SeasonalGuide> = {
  '3a': {
    zone: '3a',
    lastFrostDate: 'May 15',
    firstFrostDate: 'September 15',
    growingSeasonDays: 120,
    recommendations: [
      {
        plantName: 'lettuce',
        commonName: 'Lettuce',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 5, description: 'Plant after last frost' },
        fallPlanting: { startMonth: 7, endMonth: 7, description: 'Plant for fall harvest' },
        harvestWindow: { startMonth: 5, endMonth: 9, description: 'Harvest when leaves are tender' },
        daysToMaturity: 45,
        notes: 'Cool-season crop. Bolt-resistant varieties work best in short seasons.',
        difficulty: 'easy',
      },
      {
        plantName: 'peas',
        commonName: 'Peas',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 5, description: 'Plant as soon as soil can be worked' },
        harvestWindow: { startMonth: 6, endMonth: 7, description: 'Harvest when pods are full' },
        daysToMaturity: 60,
        notes: 'Very cold-hardy. Plant early for best results.',
        difficulty: 'easy',
      },
      {
        plantName: 'carrots',
        commonName: 'Carrots',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 6, description: 'Direct sow after frost danger' },
        harvestWindow: { startMonth: 7, endMonth: 9, description: 'Harvest when roots reach desired size' },
        daysToMaturity: 70,
        notes: 'Prefer loose, well-drained soil. Thin seedlings to 2 inches apart.',
        difficulty: 'moderate',
      },
    ],
  },
  '5a': {
    zone: '5a',
    lastFrostDate: 'April 30',
    firstFrostDate: 'October 15',
    growingSeasonDays: 165,
    recommendations: [
      {
        plantName: 'tomatoes',
        commonName: 'Tomatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 5, description: 'Transplant after last frost' },
        harvestWindow: { startMonth: 6, endMonth: 9, description: 'Harvest when fully colored' },
        daysToMaturity: 70,
        notes: 'Start seeds indoors 6-8 weeks before last frost. Stake or cage plants.',
        difficulty: 'moderate',
      },
      {
        plantName: 'basil',
        commonName: 'Basil',
        category: 'herb',
        springPlanting: { startMonth: 4, endMonth: 6, description: 'Plant after soil warms to 50°F' },
        harvestWindow: { startMonth: 5, endMonth: 9, description: 'Pinch leaves regularly' },
        daysToMaturity: 60,
        notes: 'Pinch flowers to encourage leaf production. Very frost-sensitive.',
        difficulty: 'easy',
      },
      {
        plantName: 'peppers',
        commonName: 'Peppers',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 5, description: 'Transplant 2 weeks after last frost' },
        harvestWindow: { startMonth: 6, endMonth: 9, description: 'Harvest when firm and full-sized' },
        daysToMaturity: 75,
        notes: 'Need warm soil (65°F+). Use black plastic mulch to warm soil.',
        difficulty: 'moderate',
      },
      {
        plantName: 'kale',
        commonName: 'Kale',
        category: 'vegetable',
        springPlanting: { startMonth: 3, endMonth: 4, description: 'Plant 4-6 weeks before last frost' },
        fallPlanting: { startMonth: 7, endMonth: 8, description: 'Plant for fall/winter harvest' },
        harvestWindow: { startMonth: 4, endMonth: 10, description: 'Harvest outer leaves' },
        daysToMaturity: 55,
        notes: 'Frost improves flavor. Very cold-hardy.',
        difficulty: 'easy',
      },
    ],
  },
  '9b': {
    zone: '9b',
    lastFrostDate: 'February 1',
    firstFrostDate: 'December 20',
    growingSeasonDays: 320,
    recommendations: [
      {
        plantName: 'tomatoes',
        commonName: 'Tomatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 1, endMonth: 3, description: 'Plant in late winter/early spring' },
        fallPlanting: { startMonth: 7, endMonth: 8, description: 'Plant for fall/winter harvest' },
        harvestWindow: { startMonth: 3, endMonth: 11, description: 'Nearly year-round harvest' },
        daysToMaturity: 65,
        notes: 'Heat-tolerant varieties recommended. Provide afternoon shade in summer.',
        difficulty: 'easy',
      },
      {
        plantName: 'peppers',
        commonName: 'Peppers',
        category: 'vegetable',
        springPlanting: { startMonth: 1, endMonth: 4, description: 'Plant in spring' },
        fallPlanting: { startMonth: 8, endMonth: 9, description: 'Plant for extended harvest' },
        harvestWindow: { startMonth: 3, endMonth: 11, description: 'Long harvest season' },
        daysToMaturity: 70,
        notes: 'Can overwinter in mild years. Excellent for hot peppers.',
        difficulty: 'easy',
      },
      {
        plantName: 'okra',
        commonName: 'Okra',
        category: 'vegetable',
        springPlanting: { startMonth: 2, endMonth: 6, description: 'Plant after soil warms' },
        harvestWindow: { startMonth: 4, endMonth: 10, description: 'Harvest pods when 3-4 inches' },
        daysToMaturity: 55,
        notes: 'Thrives in heat. Very productive in this zone.',
        difficulty: 'easy',
      },
      {
        plantName: 'citrus',
        commonName: 'Citrus Trees',
        category: 'fruit',
        springPlanting: { startMonth: 2, endMonth: 4, description: 'Plant in spring' },
        harvestWindow: { startMonth: 10, endMonth: 3, description: 'Winter harvest for most varieties' },
        daysToMaturity: 730,
        notes: 'Excellent zone for oranges, lemons, limes. Minimal frost protection needed.',
        difficulty: 'moderate',
      },
    ],
  },
  '9a': {
    zone: '9a',
    lastFrostDate: 'February 15',
    firstFrostDate: 'December 10',
    growingSeasonDays: 290,
    recommendations: [
      {
        plantName: 'tomatoes',
        commonName: 'Tomatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 1, endMonth: 3, description: 'Plant in early spring' },
        fallPlanting: { startMonth: 8, endMonth: 9, description: 'Plant for fall/winter harvest' },
        harvestWindow: { startMonth: 3, endMonth: 11, description: 'Nearly year-round harvest possible' },
        daysToMaturity: 65,
        notes: 'Provide afternoon shade in summer. Heat-tolerant varieties recommended.',
        difficulty: 'moderate',
      },
      {
        plantName: 'peppers',
        commonName: 'Peppers',
        category: 'vegetable',
        springPlanting: { startMonth: 1, endMonth: 4, description: 'Plant in spring' },
        fallPlanting: { startMonth: 8, endMonth: 9, description: 'Plant for extended harvest' },
        harvestWindow: { startMonth: 3, endMonth: 11, description: 'Long harvest season' },
        daysToMaturity: 70,
        notes: 'Can be perennial in this zone. Mulch well to conserve moisture.',
        difficulty: 'easy',
      },
      {
        plantName: 'lettuce',
        commonName: 'Lettuce',
        category: 'vegetable',
        springPlanting: { startMonth: 0, endMonth: 2, description: 'Plant in cool season' },
        fallPlanting: { startMonth: 9, endMonth: 11, description: 'Best in fall/winter' },
        harvestWindow: { startMonth: 1, endMonth: 3, description: 'Harvest before heat' },
        daysToMaturity: 45,
        notes: 'Difficult in summer heat. Focus on cool-season growing.',
        difficulty: 'moderate',
      },
      {
        plantName: 'collards',
        commonName: 'Collard Greens',
        category: 'vegetable',
        springPlanting: { startMonth: 1, endMonth: 3, description: 'Plant in early spring' },
        fallPlanting: { startMonth: 8, endMonth: 10, description: 'Best in fall/winter' },
        harvestWindow: { startMonth: 2, endMonth: 4, description: 'Harvest outer leaves' },
        daysToMaturity: 60,
        notes: 'Traditional Southern crop. Frost improves flavor.',
        difficulty: 'easy',
      },
    ],
  },
  '8b': {
    zone: '8b',
    lastFrostDate: 'March 15',
    firstFrostDate: 'November 20',
    growingSeasonDays: 250,
    recommendations: [
      {
        plantName: 'tomatoes',
        commonName: 'Tomatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 2, endMonth: 4, description: 'Transplant after last frost' },
        harvestWindow: { startMonth: 5, endMonth: 10, description: 'Long harvest season' },
        daysToMaturity: 70,
        notes: 'Start seeds indoors in January. Choose disease-resistant varieties.',
        difficulty: 'moderate',
      },
      {
        plantName: 'peaches',
        commonName: 'Peach Trees',
        category: 'fruit',
        springPlanting: { startMonth: 1, endMonth: 2, description: 'Plant bare-root in winter' },
        harvestWindow: { startMonth: 5, endMonth: 7, description: 'Early summer harvest' },
        daysToMaturity: 1095,
        notes: 'Excellent peach-growing zone. Choose low-chill varieties.',
        difficulty: 'moderate',
      },
      {
        plantName: 'squash',
        commonName: 'Summer Squash',
        category: 'vegetable',
        springPlanting: { startMonth: 3, endMonth: 5, description: 'Direct sow after frost' },
        fallPlanting: { startMonth: 7, endMonth: 8, description: 'Plant for fall harvest' },
        harvestWindow: { startMonth: 5, endMonth: 10, description: 'Harvest when 6-8 inches' },
        daysToMaturity: 50,
        notes: 'Very productive. Succession plant every 2 weeks.',
        difficulty: 'easy',
      },
      {
        plantName: 'figs',
        commonName: 'Fig Trees',
        category: 'fruit',
        springPlanting: { startMonth: 2, endMonth: 3, description: 'Plant in early spring' },
        harvestWindow: { startMonth: 6, endMonth: 9, description: 'Summer harvest' },
        daysToMaturity: 730,
        notes: 'Figs thrive in this zone. Minimal care required.',
        difficulty: 'easy',
      },
    ],
  },
  '8a': {
    zone: '8a',
    lastFrostDate: 'March 30',
    firstFrostDate: 'November 10',
    growingSeasonDays: 225,
    recommendations: [
      {
        plantName: 'tomatoes',
        commonName: 'Tomatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 3, endMonth: 4, description: 'Transplant after last frost' },
        harvestWindow: { startMonth: 6, endMonth: 10, description: 'Harvest until frost' },
        daysToMaturity: 75,
        notes: 'Start seeds indoors 6-8 weeks before last frost.',
        difficulty: 'moderate',
      },
      {
        plantName: 'beans',
        commonName: 'Green Beans',
        category: 'vegetable',
        springPlanting: { startMonth: 3, endMonth: 6, description: 'Direct sow after frost' },
        harvestWindow: { startMonth: 5, endMonth: 9, description: 'Pick when pods snap' },
        daysToMaturity: 55,
        notes: 'Bush varieties need no support. Succession plant.',
        difficulty: 'easy',
      },
      {
        plantName: 'kale',
        commonName: 'Kale',
        category: 'vegetable',
        springPlanting: { startMonth: 2, endMonth: 3, description: 'Plant 4-6 weeks before last frost' },
        fallPlanting: { startMonth: 8, endMonth: 9, description: 'Plant for fall/winter harvest' },
        harvestWindow: { startMonth: 4, endMonth: 11, description: 'Harvest outer leaves' },
        daysToMaturity: 55,
        notes: 'Very cold-hardy. Frost improves flavor.',
        difficulty: 'easy',
      },
      {
        plantName: 'apples',
        commonName: 'Apple Trees',
        category: 'fruit',
        springPlanting: { startMonth: 1, endMonth: 2, description: 'Plant bare-root in winter' },
        harvestWindow: { startMonth: 8, endMonth: 10, description: 'Fall harvest' },
        daysToMaturity: 1095,
        notes: 'Choose varieties with 500-800 chill hours.',
        difficulty: 'moderate',
      },
    ],
  },
  '7b': {
    zone: '7b',
    lastFrostDate: 'April 10',
    firstFrostDate: 'November 5',
    growingSeasonDays: 210,
    recommendations: [
      {
        plantName: 'tomatoes',
        commonName: 'Tomatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 5, description: 'Transplant after last frost' },
        harvestWindow: { startMonth: 6, endMonth: 10, description: 'Harvest until frost' },
        daysToMaturity: 75,
        notes: 'Start seeds indoors in March. Use cages or stakes.',
        difficulty: 'moderate',
      },
      {
        plantName: 'lettuce',
        commonName: 'Lettuce',
        category: 'vegetable',
        springPlanting: { startMonth: 2, endMonth: 4, description: 'Plant in cool weather' },
        fallPlanting: { startMonth: 8, endMonth: 9, description: 'Plant for fall harvest' },
        harvestWindow: { startMonth: 3, endMonth: 10, description: 'Harvest before heat' },
        daysToMaturity: 45,
        notes: 'Succession plant every 2 weeks. Bolts in heat.',
        difficulty: 'easy',
      },
      {
        plantName: 'strawberries',
        commonName: 'Strawberries',
        category: 'fruit',
        springPlanting: { startMonth: 2, endMonth: 3, description: 'Plant in early spring' },
        harvestWindow: { startMonth: 4, endMonth: 5, description: 'Spring harvest' },
        daysToMaturity: 90,
        notes: 'Perennial. Mulch well for winter protection.',
        difficulty: 'easy',
      },
      {
        plantName: 'broccoli',
        commonName: 'Broccoli',
        category: 'vegetable',
        springPlanting: { startMonth: 2, endMonth: 3, description: 'Transplant 4 weeks before last frost' },
        fallPlanting: { startMonth: 7, endMonth: 8, description: 'Plant for fall harvest' },
        harvestWindow: { startMonth: 4, endMonth: 10, description: 'Harvest main head, then side shoots' },
        daysToMaturity: 65,
        notes: 'Cool-season crop. Best in spring and fall.',
        difficulty: 'moderate',
      },
    ],
  },
  '7a': {
    zone: '7a',
    lastFrostDate: 'April 15',
    firstFrostDate: 'October 30',
    growingSeasonDays: 200,
    recommendations: [
      {
        plantName: 'tomatoes',
        commonName: 'Tomatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 5, description: 'Transplant after last frost' },
        harvestWindow: { startMonth: 6, endMonth: 9, description: 'Harvest when fully ripe' },
        daysToMaturity: 70,
        notes: 'Long season allows for multiple plantings.',
        difficulty: 'easy',
      },
      {
        plantName: 'squash',
        commonName: 'Summer Squash',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 6, description: 'Direct sow after frost' },
        harvestWindow: { startMonth: 5, endMonth: 9, description: 'Harvest when 6-8 inches long' },
        daysToMaturity: 50,
        notes: 'Very productive. Harvest frequently.',
        difficulty: 'easy',
      },
      {
        plantName: 'beans',
        commonName: 'Green Beans',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 7, description: 'Direct sow after frost' },
        harvestWindow: { startMonth: 5, endMonth: 9, description: 'Pick when pods snap easily' },
        daysToMaturity: 55,
        notes: 'Bush varieties need no support.',
        difficulty: 'easy',
      },
      {
        plantName: 'cucumbers',
        commonName: 'Cucumbers',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 6, description: 'Plant after soil warms' },
        harvestWindow: { startMonth: 5, endMonth: 9, description: 'Harvest when firm and green' },
        daysToMaturity: 60,
        notes: 'Trellis for better fruit. Water consistently.',
        difficulty: 'moderate',
      },
    ],
  },
  '6b': {
    zone: '6b',
    lastFrostDate: 'April 25',
    firstFrostDate: 'October 20',
    growingSeasonDays: 180,
    recommendations: [
      {
        plantName: 'tomatoes',
        commonName: 'Tomatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 5, description: 'Transplant after last frost' },
        harvestWindow: { startMonth: 6, endMonth: 9, description: 'Harvest until frost' },
        daysToMaturity: 70,
        notes: 'Start seeds indoors 6-8 weeks early. Choose early varieties.',
        difficulty: 'moderate',
      },
      {
        plantName: 'carrots',
        commonName: 'Carrots',
        category: 'vegetable',
        springPlanting: { startMonth: 3, endMonth: 5, description: 'Direct sow in spring' },
        fallPlanting: { startMonth: 7, endMonth: 8, description: 'Plant for fall harvest' },
        harvestWindow: { startMonth: 5, endMonth: 10, description: 'Harvest when roots reach size' },
        daysToMaturity: 70,
        notes: 'Prefer loose, well-drained soil. Thin to 2 inches.',
        difficulty: 'moderate',
      },
      {
        plantName: 'peas',
        commonName: 'Peas',
        category: 'vegetable',
        springPlanting: { startMonth: 3, endMonth: 4, description: 'Plant as soon as soil can be worked' },
        harvestWindow: { startMonth: 5, endMonth: 6, description: 'Harvest when pods are full' },
        daysToMaturity: 60,
        notes: 'Very cold-hardy. Plant early for best results.',
        difficulty: 'easy',
      },
      {
        plantName: 'spinach',
        commonName: 'Spinach',
        category: 'vegetable',
        springPlanting: { startMonth: 2, endMonth: 4, description: 'Plant in cool weather' },
        fallPlanting: { startMonth: 8, endMonth: 9, description: 'Plant for fall harvest' },
        harvestWindow: { startMonth: 4, endMonth: 10, description: 'Harvest outer leaves' },
        daysToMaturity: 40,
        notes: 'Cool-season crop. Bolts in heat.',
        difficulty: 'easy',
      },
    ],
  },
  '6a': {
    zone: '6a',
    lastFrostDate: 'May 5',
    firstFrostDate: 'October 10',
    growingSeasonDays: 160,
    recommendations: [
      {
        plantName: 'tomatoes',
        commonName: 'Tomatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 4, endMonth: 5, description: 'Transplant after last frost' },
        harvestWindow: { startMonth: 6, endMonth: 9, description: 'Harvest when fully colored' },
        daysToMaturity: 65,
        notes: 'Choose early-maturing varieties. Start indoors in March.',
        difficulty: 'moderate',
      },
      {
        plantName: 'potatoes',
        commonName: 'Potatoes',
        category: 'vegetable',
        springPlanting: { startMonth: 3, endMonth: 4, description: 'Plant 2-4 weeks before last frost' },
        harvestWindow: { startMonth: 6, endMonth: 8, description: 'Harvest when plants die back' },
        daysToMaturity: 90,
        notes: 'Hill soil around plants as they grow. Excellent storage crop.',
        difficulty: 'easy',
      },
      {
        plantName: 'lettuce',
        commonName: 'Lettuce',
        category: 'vegetable',
        springPlanting: { startMonth: 3, endMonth: 5, description: 'Plant in cool weather' },
        fallPlanting: { startMonth: 7, endMonth: 8, description: 'Plant for fall harvest' },
        harvestWindow: { startMonth: 4, endMonth: 9, description: 'Harvest before heat' },
        daysToMaturity: 45,
        notes: 'Succession plant every 2 weeks. Use shade cloth in summer.',
        difficulty: 'easy',
      },
      {
        plantName: 'kale',
        commonName: 'Kale',
        category: 'vegetable',
        springPlanting: { startMonth: 3, endMonth: 4, description: 'Plant 4-6 weeks before last frost' },
        fallPlanting: { startMonth: 7, endMonth: 8, description: 'Plant for fall/winter harvest' },
        harvestWindow: { startMonth: 5, endMonth: 10, description: 'Harvest outer leaves' },
        daysToMaturity: 55,
        notes: 'Very cold-hardy. Frost improves flavor.',
        difficulty: 'easy',
      },
    ],
  },
};

export function getPlantingGuideForZone(zone: string): SeasonalGuide | null {
  // Try exact match first
  if (seasonalPlantingGuides[zone]) {
    return seasonalPlantingGuides[zone];
  }
  
  // Try matching just the number (e.g., "5" matches "5a")
  const zoneNumber = zone.match(/\d+/)?.[0];
  if (zoneNumber) {
    const matchingKey = Object.keys(seasonalPlantingGuides).find(key => key.startsWith(zoneNumber));
    if (matchingKey) {
      return seasonalPlantingGuides[matchingKey];
    }
  }
  
  return null;
}

export function getCurrentSeasonRecommendations(zone: string): ZonePlantRecommendation[] {
  const guide = getPlantingGuideForZone(zone);
  if (!guide) return [];
  
  const currentMonth = new Date().getMonth();
  
  return guide.recommendations.filter(rec => {
    // Check if current month is within spring planting window
    if (rec.springPlanting) {
      const { startMonth, endMonth } = rec.springPlanting;
      if (currentMonth >= startMonth && currentMonth <= endMonth) {
        return true;
      }
    }
    
    // Check if current month is within fall planting window
    if (rec.fallPlanting) {
      const { startMonth, endMonth } = rec.fallPlanting;
      if (currentMonth >= startMonth && currentMonth <= endMonth) {
        return true;
      }
    }
    
    return false;
  });
}

export function getPlantingWindowDescription(zone: string, plantName: string): string | null {
  const guide = getPlantingGuideForZone(zone);
  if (!guide) return null;
  
  const plant = guide.recommendations.find(rec => rec.plantName === plantName);
  if (!plant) return null;
  
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
  
  let description = `In zone ${zone}, `;
  
  if (plant.springPlanting) {
    description += `plant ${plant.commonName} in spring (${monthNames[plant.springPlanting.startMonth]}-${monthNames[plant.springPlanting.endMonth]}). `;
  }
  
  if (plant.fallPlanting) {
    description += `Fall planting: ${monthNames[plant.fallPlanting.startMonth]}-${monthNames[plant.fallPlanting.endMonth]}. `;
  }
  
  description += `Expect harvest in ${plant.daysToMaturity} days. ${plant.notes}`;
  
  return description;
}
