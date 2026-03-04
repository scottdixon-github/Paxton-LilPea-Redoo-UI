import { getCurrentLocation } from './locationService';

export interface Workshop {
  id: string;
  title: string;
  instructor: string;
  type: 'workshop' | 'webinar' | 'class';
  date: string;
  duration: number; // in minutes
  location: string;
  isOnline: boolean;
  price: number;
  maxParticipants: number;
  currentParticipants: number;
  description: string;
  topics: string[];
  skillLevel: 'beginner' | 'intermediate' | 'advanced' | 'all';
  zoneSpecific?: string[];
  imageUrl?: string;
}

// Mock data for demonstration
const MOCK_WORKSHOPS: Workshop[] = [
  {
    id: 'workshop_1',
    title: 'Spring Vegetable Gardening Basics',
    instructor: 'Master Gardener Sarah Johnson',
    type: 'workshop',
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    duration: 120,
    location: 'Green Thumb Garden Center',
    isOnline: false,
    price: 25,
    maxParticipants: 20,
    currentParticipants: 12,
    description: 'Learn the fundamentals of starting a spring vegetable garden. We\'ll cover soil preparation, seed starting, transplanting, and early season care.',
    topics: ['Soil Preparation', 'Seed Starting', 'Transplanting', 'Pest Prevention'],
    skillLevel: 'beginner',
    zoneSpecific: ['6a', '6b', '7a', '7b'],
  },
  {
    id: 'workshop_2',
    title: 'Companion Planting Strategies',
    instructor: 'Dr. Emily Chen',
    type: 'webinar',
    date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    duration: 90,
    location: 'Online via Zoom',
    isOnline: true,
    price: 0,
    maxParticipants: 100,
    currentParticipants: 67,
    description: 'Discover how to maximize your garden\'s potential through strategic companion planting. Learn which plants thrive together and natural pest control methods.',
    topics: ['Plant Combinations', 'Natural Pest Control', 'Soil Health', 'Biodiversity'],
    skillLevel: 'intermediate',
  },
  {
    id: 'workshop_3',
    title: 'Organic Pest Management Workshop',
    instructor: 'John Martinez, Certified Organic Grower',
    type: 'workshop',
    date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    duration: 180,
    location: 'Organic Seeds & Plants Co.',
    isOnline: false,
    price: 35,
    maxParticipants: 15,
    currentParticipants: 8,
    description: 'Hands-on workshop covering organic pest management techniques. Learn to identify common pests, create natural sprays, and implement integrated pest management strategies.',
    topics: ['Pest Identification', 'Natural Sprays', 'Beneficial Insects', 'IPM Strategies'],
    skillLevel: 'intermediate',
  },
  {
    id: 'workshop_4',
    title: 'Zone-Specific Perennial Selection',
    instructor: 'Lisa Thompson, Landscape Designer',
    type: 'webinar',
    date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    duration: 60,
    location: 'Online via Zoom',
    isOnline: true,
    price: 15,
    maxParticipants: 50,
    currentParticipants: 23,
    description: 'Learn how to choose the perfect perennials for your hardiness zone. We\'ll cover bloom times, maintenance requirements, and design principles.',
    topics: ['Hardiness Zones', 'Bloom Schedules', 'Low Maintenance Plants', 'Garden Design'],
    skillLevel: 'all',
    zoneSpecific: ['5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b'],
  },
  {
    id: 'workshop_5',
    title: 'Advanced Soil Science for Gardeners',
    instructor: 'Dr. Robert Kim, Soil Scientist',
    type: 'class',
    date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
    duration: 240,
    location: 'Community College Extension',
    isOnline: false,
    price: 50,
    maxParticipants: 25,
    currentParticipants: 15,
    description: 'Deep dive into soil chemistry, biology, and physics. Learn to conduct soil tests, interpret results, and amend soil for optimal plant health.',
    topics: ['Soil Testing', 'pH Management', 'Nutrient Cycles', 'Soil Amendments'],
    skillLevel: 'advanced',
  },
  {
    id: 'workshop_6',
    title: 'Container Gardening for Small Spaces',
    instructor: 'Maria Rodriguez',
    type: 'webinar',
    date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    duration: 75,
    location: 'Online via Zoom',
    isOnline: true,
    price: 0,
    maxParticipants: 75,
    currentParticipants: 42,
    description: 'Perfect for urban gardeners! Learn how to grow vegetables, herbs, and flowers in containers on balconies, patios, and small yards.',
    topics: ['Container Selection', 'Soil Mixes', 'Watering Systems', 'Vertical Gardening'],
    skillLevel: 'beginner',
  },
];

export async function getUpcomingWorkshops(filterByZone: boolean = false): Promise<Workshop[]> {
  try {
    let workshops = [...MOCK_WORKSHOPS];
    
    // Filter by upcoming dates
    const now = new Date();
    workshops = workshops.filter(w => new Date(w.date) > now);
    
    if (filterByZone) {
      const location = await getCurrentLocation();
      if (location?.hardinessZone) {
        workshops = workshops.filter(w => 
          !w.zoneSpecific || w.zoneSpecific.includes(location.hardinessZone!)
        );
      }
    }
    
    // Sort by date
    return workshops.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  } catch (error) {
    console.error('Failed to load workshops:', error);
    return [];
  }
}

export async function getWorkshopsByType(type: Workshop['type']): Promise<Workshop[]> {
  const workshops = await getUpcomingWorkshops();
  return workshops.filter(w => w.type === type);
}

export async function getWorkshopsBySkillLevel(level: Workshop['skillLevel']): Promise<Workshop[]> {
  const workshops = await getUpcomingWorkshops();
  return workshops.filter(w => w.skillLevel === level || w.skillLevel === 'all');
}

export function formatWorkshopDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.floor((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays < 7) return `In ${diffDays} days`;
  
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}

export function formatWorkshopTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true 
  });
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) return `${mins}min`;
  if (mins === 0) return `${hours}hr`;
  return `${hours}hr ${mins}min`;
}

export function getAvailabilityStatus(workshop: Workshop): { text: string; color: string } {
  const spotsLeft = workshop.maxParticipants - workshop.currentParticipants;
  const percentFull = (workshop.currentParticipants / workshop.maxParticipants) * 100;
  
  if (spotsLeft === 0) {
    return { text: 'Full', color: '#F44336' };
  }
  
  if (percentFull >= 80) {
    return { text: `${spotsLeft} spots left`, color: '#FF9800' };
  }
  
  return { text: 'Available', color: '#4CAF50' };
}

export function getTypeIcon(type: Workshop['type']): string {
  switch (type) {
    case 'workshop':
      return '🛠️';
    case 'webinar':
      return '💻';
    case 'class':
      return '📚';
    default:
      return '📅';
  }
}

export function getSkillLevelColor(level: Workshop['skillLevel']): string {
  switch (level) {
    case 'beginner':
      return '#4CAF50';
    case 'intermediate':
      return '#FF9800';
    case 'advanced':
      return '#F44336';
    case 'all':
      return '#2196F3';
    default:
      return '#9E9E9E';
  }
}
