export interface TutorialStep {
  title: string;
  description: string;
  tips?: string[];
  imageUrl?: string;
}

export interface GardeningTutorial {
  id: string;
  title: string;
  category: 'basics' | 'planting' | 'maintenance' | 'harvesting' | 'problems';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  duration: string;
  description: string;
  steps: TutorialStep[];
  relatedPlants?: string[];
}

export const gardeningTutorials: GardeningTutorial[] = [
  {
    id: 'composting-basics',
    title: 'Starting Your Compost Pile',
    category: 'basics',
    difficulty: 'beginner',
    duration: '15 minutes setup',
    description: 'Learn how to create nutrient-rich compost for your garden using kitchen scraps and yard waste.',
    steps: [
      {
        title: 'Choose Your Location',
        description: 'Select a dry, shaded spot near a water source. The area should be at least 3x3 feet for proper decomposition.',
        tips: [
          'Avoid direct sunlight to prevent drying out',
          'Ensure good drainage',
          'Keep it accessible year-round',
        ],
      },
      {
        title: 'Layer Brown and Green Materials',
        description: 'Start with a 4-6 inch layer of brown materials (dry leaves, twigs), then add green materials (food scraps, grass clippings).',
        tips: [
          'Browns provide carbon, greens provide nitrogen',
          'Aim for a 3:1 ratio of browns to greens',
          'Chop materials into smaller pieces for faster decomposition',
        ],
      },
      {
        title: 'Add Water and Turn',
        description: 'Moisten the pile and turn it weekly to aerate. The compost should feel like a wrung-out sponge.',
        tips: [
          'Turn every 1-2 weeks for faster composting',
          'Add water if too dry, browns if too wet',
          'Compost is ready when dark, crumbly, and earthy-smelling',
        ],
      },
    ],
    relatedPlants: ['vegetables', 'herbs', 'flowers'],
  },
  {
    id: 'pruning-basics',
    title: 'Proper Pruning Techniques',
    category: 'maintenance',
    difficulty: 'intermediate',
    duration: '20 minutes',
    description: 'Master the art of pruning to promote healthy growth and abundant harvests.',
    steps: [
      {
        title: 'Gather Your Tools',
        description: 'Use clean, sharp pruning shears or scissors. Sterilize with rubbing alcohol between plants to prevent disease spread.',
        tips: [
          'Sharp tools make clean cuts that heal faster',
          'Bypass pruners work best for live stems',
          'Wear gloves to protect your hands',
        ],
      },
      {
        title: 'Identify What to Remove',
        description: 'Remove dead, diseased, or damaged branches first. Then remove crossing branches and suckers.',
        tips: [
          'Cut at a 45-degree angle just above a bud',
          'Remove no more than 1/3 of the plant at once',
          'Prune in late winter or early spring for most plants',
        ],
      },
      {
        title: 'Make Strategic Cuts',
        description: 'Cut just above outward-facing buds to encourage open growth. Remove inward-growing branches.',
        tips: [
          'Leave 1/4 inch above the bud',
          'Avoid leaving stubs that can rot',
          'Step back frequently to assess shape',
        ],
      },
    ],
    relatedPlants: ['tomatoes', 'roses', 'fruit trees'],
  },
  {
    id: 'pest-control-organic',
    title: 'Organic Pest Control Methods',
    category: 'problems',
    difficulty: 'beginner',
    duration: '10 minutes',
    description: 'Learn safe, effective ways to manage garden pests without harmful chemicals.',
    steps: [
      {
        title: 'Identify the Pest',
        description: 'Examine leaves, stems, and soil for signs of insects. Look for holes, discoloration, or visible bugs.',
        tips: [
          'Check undersides of leaves',
          'Look for pest droppings or eggs',
          'Take photos to help with identification',
        ],
      },
      {
        title: 'Try Physical Removal',
        description: 'Hand-pick larger pests like caterpillars or beetles. Use a strong water spray for aphids.',
        tips: [
          'Check plants daily in early morning',
          'Drop pests into soapy water',
          'Use row covers to prevent access',
        ],
      },
      {
        title: 'Apply Natural Solutions',
        description: 'Spray neem oil, insecticidal soap, or make a garlic-pepper spray for persistent problems.',
        tips: [
          'Test spray on a few leaves first',
          'Apply in early morning or evening',
          'Reapply after rain',
          'Encourage beneficial insects like ladybugs',
        ],
      },
    ],
    relatedPlants: ['vegetables', 'herbs', 'flowers'],
  },
  {
    id: 'seed-starting',
    title: 'Starting Seeds Indoors',
    category: 'planting',
    difficulty: 'beginner',
    duration: '30 minutes',
    description: 'Get a head start on the growing season by starting seeds indoors.',
    steps: [
      {
        title: 'Prepare Your Containers',
        description: 'Use seed trays, peat pots, or recycled containers with drainage holes. Fill with seed-starting mix.',
        tips: [
          'Sterilize reused containers with diluted bleach',
          'Use seed-starting mix, not garden soil',
          'Label each container with plant name and date',
        ],
      },
      {
        title: 'Plant Seeds at Proper Depth',
        description: 'Plant seeds 2-3 times deeper than their width. Gently firm soil and water from below.',
        tips: [
          'Check seed packet for specific depth',
          'Keep soil consistently moist but not soggy',
          'Cover with plastic dome to retain moisture',
        ],
      },
      {
        title: 'Provide Light and Warmth',
        description: 'Place in a warm spot (65-75°F) with bright light. Use grow lights if needed for 14-16 hours daily.',
        tips: [
          'Keep lights 2-3 inches above seedlings',
          'Rotate trays for even growth',
          'Thin seedlings to strongest one per cell',
        ],
      },
      {
        title: 'Harden Off Before Transplanting',
        description: 'Gradually expose seedlings to outdoor conditions over 7-10 days before planting in garden.',
        tips: [
          'Start with 1-2 hours outside in shade',
          'Increase time and sun exposure daily',
          'Bring inside if frost threatens',
        ],
      },
    ],
    relatedPlants: ['tomatoes', 'peppers', 'herbs'],
  },
  {
    id: 'soil-preparation',
    title: 'Preparing Garden Soil',
    category: 'basics',
    difficulty: 'beginner',
    duration: '45 minutes',
    description: 'Build healthy, nutrient-rich soil for thriving plants.',
    steps: [
      {
        title: 'Test Your Soil',
        description: 'Get a soil test kit or send sample to extension office. Check pH and nutrient levels.',
        tips: [
          'Most vegetables prefer pH 6.0-7.0',
          'Test in fall for spring planting',
          'Test different areas of your garden',
        ],
      },
      {
        title: 'Add Organic Matter',
        description: 'Mix in 2-4 inches of compost, aged manure, or leaf mold. Work into top 6-8 inches of soil.',
        tips: [
          'Add organic matter annually',
          'Use well-aged manure to avoid burning plants',
          'Compost improves any soil type',
        ],
      },
      {
        title: 'Adjust pH if Needed',
        description: 'Add lime to raise pH or sulfur to lower it. Follow soil test recommendations for amounts.',
        tips: [
          'Make pH adjustments in fall',
          'Retest soil after amendments',
          'Changes take several months',
        ],
      },
    ],
    relatedPlants: ['vegetables', 'flowers', 'herbs'],
  },
  {
    id: 'watering-best-practices',
    title: 'Smart Watering Techniques',
    category: 'maintenance',
    difficulty: 'beginner',
    duration: '15 minutes',
    description: 'Learn when, how, and how much to water for optimal plant health.',
    steps: [
      {
        title: 'Check Soil Moisture',
        description: 'Insert finger 2 inches into soil. Water when top inch is dry. Different plants have different needs.',
        tips: [
          'Morning is the best time to water',
          'Water deeply but less frequently',
          'Adjust for weather and season',
        ],
      },
      {
        title: 'Water at the Base',
        description: 'Direct water to soil around roots, not leaves. This prevents disease and reduces evaporation.',
        tips: [
          'Use drip irrigation or soaker hoses',
          'Avoid overhead watering when possible',
          'Mulch to retain moisture',
        ],
      },
      {
        title: 'Provide Deep Watering',
        description: 'Water until soil is moist 6-8 inches deep. This encourages deep root growth.',
        tips: [
          'Most plants need 1-2 inches per week',
          'Water slowly to allow absorption',
          'Container plants need more frequent watering',
        ],
      },
    ],
    relatedPlants: ['vegetables', 'flowers', 'herbs'],
  },
];

export function getTutorialsByCategory(category: GardeningTutorial['category']): GardeningTutorial[] {
  return gardeningTutorials.filter(t => t.category === category);
}

export function getTutorialsByDifficulty(difficulty: GardeningTutorial['difficulty']): GardeningTutorial[] {
  return gardeningTutorials.filter(t => t.difficulty === difficulty);
}

export function getTutorialById(id: string): GardeningTutorial | undefined {
  return gardeningTutorials.find(t => t.id === id);
}
