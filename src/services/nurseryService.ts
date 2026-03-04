import { getCurrentLocation } from './locationService';

export interface Nursery {
  id: string;
  name: string;
  address: string;
  distance: number;
  phone: string;
  website?: string;
  specialties: string[];
  rating: number;
  hours: string;
  availability: PlantAvailability[];
}

export interface PlantAvailability {
  plantName: string;
  category: string;
  inStock: boolean;
  price: number;
  quantity?: number;
  lastUpdated: string;
}

// Mock data for demonstration - in production, this would connect to nursery APIs
const MOCK_NURSERIES: Nursery[] = [
  {
    id: 'nursery_1',
    name: 'Green Thumb Garden Center',
    address: '123 Garden Way, Your City',
    distance: 2.3,
    phone: '(555) 123-4567',
    website: 'https://greenthumb.example.com',
    specialties: ['Vegetables', 'Herbs', 'Native Plants'],
    rating: 4.8,
    hours: 'Mon-Sat 8am-6pm, Sun 9am-5pm',
    availability: [
      {
        plantName: 'Tomato - Cherokee Purple',
        category: 'Vegetable',
        inStock: true,
        price: 4.99,
        quantity: 15,
        lastUpdated: new Date().toISOString(),
      },
      {
        plantName: 'Basil - Genovese',
        category: 'Herb',
        inStock: true,
        price: 3.49,
        quantity: 25,
        lastUpdated: new Date().toISOString(),
      },
      {
        plantName: 'Pepper - Bell',
        category: 'Vegetable',
        inStock: false,
        price: 4.49,
        lastUpdated: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
  },
  {
    id: 'nursery_2',
    name: 'Hometown Plant Nursery',
    address: '456 Oak Street, Your City',
    distance: 4.7,
    phone: '(555) 234-5678',
    specialties: ['Perennials', 'Shrubs', 'Trees'],
    rating: 4.5,
    hours: 'Daily 9am-6pm',
    availability: [
      {
        plantName: 'Lavender - English',
        category: 'Perennial',
        inStock: true,
        price: 12.99,
        quantity: 8,
        lastUpdated: new Date().toISOString(),
      },
      {
        plantName: 'Rosemary',
        category: 'Herb',
        inStock: true,
        price: 8.99,
        quantity: 12,
        lastUpdated: new Date().toISOString(),
      },
    ],
  },
  {
    id: 'nursery_3',
    name: 'Organic Seeds & Plants Co.',
    address: '789 Maple Avenue, Your City',
    distance: 6.1,
    phone: '(555) 345-6789',
    website: 'https://organicseeds.example.com',
    specialties: ['Organic Seeds', 'Heirloom Varieties', 'Vegetables'],
    rating: 4.9,
    hours: 'Tue-Sat 10am-5pm',
    availability: [
      {
        plantName: 'Tomato - Brandywine',
        category: 'Vegetable',
        inStock: true,
        price: 5.99,
        quantity: 10,
        lastUpdated: new Date().toISOString(),
      },
      {
        plantName: 'Lettuce - Buttercrunch',
        category: 'Vegetable',
        inStock: true,
        price: 2.99,
        quantity: 30,
        lastUpdated: new Date().toISOString(),
      },
      {
        plantName: 'Cucumber - Marketmore',
        category: 'Vegetable',
        inStock: true,
        price: 3.99,
        quantity: 18,
        lastUpdated: new Date().toISOString(),
      },
    ],
  },
];

export async function getNearbyNurseries(maxDistance: number = 10): Promise<Nursery[]> {
  try {
    // In production, this would use the user's location to find actual nearby nurseries
    const location = await getCurrentLocation();
    
    // Filter by distance and sort by proximity
    return MOCK_NURSERIES
      .filter(nursery => nursery.distance <= maxDistance)
      .sort((a, b) => a.distance - b.distance);
  } catch (error) {
    console.error('Failed to load nearby nurseries:', error);
    return [];
  }
}

export async function searchPlantAvailability(plantName: string): Promise<{ nursery: Nursery; plant: PlantAvailability }[]> {
  try {
    const nurseries = await getNearbyNurseries();
    const results: { nursery: Nursery; plant: PlantAvailability }[] = [];
    
    nurseries.forEach(nursery => {
      nursery.availability.forEach(plant => {
        if (plant.plantName.toLowerCase().includes(plantName.toLowerCase()) && plant.inStock) {
          results.push({ nursery, plant });
        }
      });
    });
    
    return results.sort((a, b) => a.nursery.distance - b.nursery.distance);
  } catch (error) {
    console.error('Failed to search plant availability:', error);
    return [];
  }
}

export function formatDistance(distance: number): string {
  return `${distance.toFixed(1)} mi`;
}

export function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

export function getStockStatus(plant: PlantAvailability): { text: string; color: string } {
  if (!plant.inStock) {
    return { text: 'Out of Stock', color: '#F44336' };
  }
  
  if (plant.quantity && plant.quantity < 5) {
    return { text: 'Low Stock', color: '#FF9800' };
  }
  
  return { text: 'In Stock', color: '#4CAF50' };
}
