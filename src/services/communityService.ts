import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentLocation } from './locationService';

const COMMUNITY_POSTS_KEY = '@garden_pea_community_posts';
const USER_PROFILE_KEY = '@garden_pea_user_profile';

export interface CommunityPost {
  id: string;
  authorName: string;
  authorZone: string;
  title: string;
  content: string;
  category: 'question' | 'tip' | 'success' | 'problem';
  tags: string[];
  timestamp: string;
  replies: Reply[];
  likes: number;
  imageUrl?: string;
}

export interface Reply {
  id: string;
  authorName: string;
  authorZone: string;
  content: string;
  timestamp: string;
  likes: number;
}

export interface UserProfile {
  name: string;
  zone: string;
  gardenType: string;
  experienceLevel: 'beginner' | 'intermediate' | 'expert';
}

// Mock data for demonstration - in production, this would connect to a backend
const MOCK_POSTS: CommunityPost[] = [
  {
    id: 'post_1',
    authorName: 'Sarah G.',
    authorZone: '7a',
    title: 'Best tomato varieties for hot summers?',
    content: 'I\'m in zone 7a and looking for heat-tolerant tomato varieties. What has worked well for you?',
    category: 'question',
    tags: ['tomatoes', 'heat-tolerant', 'vegetables'],
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    likes: 12,
    replies: [
      {
        id: 'reply_1',
        authorName: 'Mike T.',
        authorZone: '7b',
        content: 'Phoenix and Heatwave II have been great for me. They handle 95°F+ days really well.',
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        likes: 8,
      },
      {
        id: 'reply_2',
        authorName: 'Lisa M.',
        authorZone: '7a',
        content: 'Cherokee Purple is also heat-tolerant and has amazing flavor!',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        likes: 5,
      },
    ],
  },
  {
    id: 'post_2',
    authorName: 'John D.',
    authorZone: '6b',
    title: 'Success with companion planting!',
    content: 'Just wanted to share - planting basil next to my tomatoes has really helped with pest control. Highly recommend!',
    category: 'success',
    tags: ['companion-planting', 'tomatoes', 'basil', 'pest-control'],
    timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    likes: 24,
    replies: [
      {
        id: 'reply_3',
        authorName: 'Emma R.',
        authorZone: '6a',
        content: 'Great tip! I also plant marigolds around the edges for extra pest protection.',
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        likes: 10,
      },
    ],
  },
  {
    id: 'post_3',
    authorName: 'Carlos M.',
    authorZone: '9a',
    title: 'Dealing with aphids on peppers',
    content: 'My bell peppers are covered in aphids. I\'ve tried neem oil but they keep coming back. Any suggestions?',
    category: 'problem',
    tags: ['peppers', 'aphids', 'pest-control'],
    timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    likes: 6,
    replies: [
      {
        id: 'reply_4',
        authorName: 'Rachel K.',
        authorZone: '9b',
        content: 'Try spraying with a mix of water and dish soap. Also, ladybugs are natural aphid predators!',
        timestamp: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
        likes: 12,
      },
      {
        id: 'reply_5',
        authorName: 'Tom B.',
        authorZone: '8b',
        content: 'I release ladybugs in my garden every spring. Works great for aphid control.',
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        likes: 7,
      },
    ],
  },
];

export async function getCommunityPosts(filterByZone?: boolean): Promise<CommunityPost[]> {
  try {
    // In production, this would fetch from a backend API
    // For now, return mock data
    let posts = [...MOCK_POSTS];
    
    if (filterByZone) {
      const location = await getCurrentLocation();
      if (location?.hardinessZone) {
        const userZoneNumber = parseInt(location.hardinessZone);
        posts = posts.filter(post => {
          const postZoneNumber = parseInt(post.authorZone);
          return Math.abs(postZoneNumber - userZoneNumber) <= 1;
        });
      }
    }
    
    return posts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch (error) {
    console.error('Failed to load community posts:', error);
    return [];
  }
}

export async function createPost(post: Omit<CommunityPost, 'id' | 'timestamp' | 'replies' | 'likes'>): Promise<CommunityPost> {
  const newPost: CommunityPost = {
    ...post,
    id: `post_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    replies: [],
    likes: 0,
  };
  
  // In production, this would save to backend
  return newPost;
}

export async function addReply(postId: string, reply: Omit<Reply, 'id' | 'timestamp' | 'likes'>): Promise<Reply> {
  const newReply: Reply = {
    ...reply,
    id: `reply_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    likes: 0,
  };
  
  // In production, this would save to backend
  return newReply;
}

export async function getUserProfile(): Promise<UserProfile | null> {
  try {
    const stored = await AsyncStorage.getItem(USER_PROFILE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
    
    // Try to create profile from location
    const location = await getCurrentLocation();
    if (location?.hardinessZone) {
      return {
        name: 'Gardener',
        zone: location.hardinessZone,
        gardenType: 'mixed',
        experienceLevel: 'intermediate',
      };
    }
    
    return null;
  } catch (error) {
    console.error('Failed to load user profile:', error);
    return null;
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  try {
    await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
  } catch (error) {
    console.error('Failed to save user profile:', error);
  }
}

export function getCategoryIcon(category: CommunityPost['category']): string {
  switch (category) {
    case 'question':
      return '❓';
    case 'tip':
      return '💡';
    case 'success':
      return '🎉';
    case 'problem':
      return '🐛';
    default:
      return '📝';
  }
}

export function getCategoryColor(category: CommunityPost['category']): string {
  switch (category) {
    case 'question':
      return '#2196F3';
    case 'tip':
      return '#FF9800';
    case 'success':
      return '#4CAF50';
    case 'problem':
      return '#F44336';
    default:
      return '#9E9E9E';
  }
}
