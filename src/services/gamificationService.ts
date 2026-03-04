import AsyncStorage from '@react-native-async-storage/async-storage';

const GAMIFICATION_KEY = '@garden_pea_gamification';

export interface UserProfile {
  level: number;
  experience: number;
  totalExperience: number;
  badges: Badge[];
  achievements: Achievement[];
  currentStreak: number;
  longestStreak: number;
  points: number;
  title: string;
  joinDate: string;
  lastActiveDate: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'planting' | 'harvesting' | 'community' | 'learning' | 'streak' | 'special';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  earnedAt: string;
  progress?: number;
  maxProgress?: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  points: number;
  icon: string;
  completedAt: string;
  category: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  type: 'daily' | 'weekly' | 'seasonal' | 'special';
  points: number;
  icon: string;
  requirements: ChallengeRequirement[];
  progress: number;
  maxProgress: number;
  expiresAt?: string;
  completed: boolean;
  completedAt?: string;
}

export interface ChallengeRequirement {
  type: 'water_plants' | 'harvest_crops' | 'post_forum' | 'complete_tutorial' | 'take_photo' | 'identify_plant';
  count: number;
  description: string;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  level: number;
  points: number;
  badges: number;
  rank: number;
  avatar?: string;
}

const BADGES_DATABASE = {
  // Planting Badges
  first_seed: {
    id: 'first_seed',
    name: 'First Seed',
    description: 'Plant your first seed',
    icon: '🌱',
    category: 'planting' as const,
    rarity: 'common' as const,
  },
  green_thumb: {
    id: 'green_thumb',
    name: 'Green Thumb',
    description: 'Successfully grow 10 different plants',
    icon: '🌿',
    category: 'planting' as const,
    rarity: 'rare' as const,
  },
  master_gardener: {
    id: 'master_gardener',
    name: 'Master Gardener',
    description: 'Grow 50 different plant varieties',
    icon: '👨‍🌾',
    category: 'planting' as const,
    rarity: 'epic' as const,
  },
  
  // Harvesting Badges
  first_harvest: {
    id: 'first_harvest',
    name: 'First Harvest',
    description: 'Harvest your first crop',
    icon: '🌾',
    category: 'harvesting' as const,
    rarity: 'common' as const,
  },
  bounty_hunter: {
    id: 'bounty_hunter',
    name: 'Bounty Hunter',
    description: 'Harvest 100 crops in one season',
    icon: '🏆',
    category: 'harvesting' as const,
    rarity: 'rare' as const,
  },
  
  // Community Badges
  helpful_neighbor: {
    id: 'helpful_neighbor',
    name: 'Helpful Neighbor',
    description: 'Answer 10 questions in the community forum',
    icon: '🤝',
    category: 'community' as const,
    rarity: 'common' as const,
  },
  community_star: {
    id: 'community_star',
    name: 'Community Star',
    description: 'Get 50 likes on your forum posts',
    icon: '⭐',
    category: 'community' as const,
    rarity: 'rare' as const,
  },
  
  // Learning Badges
  knowledge_seeker: {
    id: 'knowledge_seeker',
    name: 'Knowledge Seeker',
    description: 'Complete 5 tutorials',
    icon: '📚',
    category: 'learning' as const,
    rarity: 'common' as const,
  },
  plant_expert: {
    id: 'plant_expert',
    name: 'Plant Expert',
    description: 'Complete all advanced tutorials',
    icon: '🎓',
    category: 'learning' as const,
    rarity: 'epic' as const,
  },
  
  // Streak Badges
  week_warrior: {
    id: 'week_warrior',
    name: 'Week Warrior',
    description: 'Maintain a 7-day activity streak',
    icon: '🔥',
    category: 'streak' as const,
    rarity: 'common' as const,
  },
  month_master: {
    id: 'month_master',
    name: 'Month Master',
    description: 'Maintain a 30-day activity streak',
    icon: '💪',
    category: 'streak' as const,
    rarity: 'rare' as const,
  },
  
  // Special Badges
  early_bird: {
    id: 'early_bird',
    name: 'Early Bird',
    description: 'Join the app in the first month',
    icon: '🌅',
    category: 'special' as const,
    rarity: 'legendary' as const,
  },
  bug_squasher: {
    id: 'bug_squasher',
    name: 'Bug Squasher',
    description: 'Successfully identify and treat 5 plant problems',
    icon: '🐛',
    category: 'special' as const,
    rarity: 'rare' as const,
  },
};

const CHALLENGES_DATABASE = {
  // Daily Challenges
  daily_water: {
    id: 'daily_water',
    title: 'Daily Watering',
    description: 'Water your plants today',
    type: 'daily' as const,
    points: 10,
    icon: '💧',
    requirements: [
      {
        type: 'water_plants' as const,
        count: 1,
        description: 'Water at least one plant',
      },
    ],
    maxProgress: 1,
  },
  daily_photo: {
    id: 'daily_photo',
    title: 'Photo Memory',
    description: 'Take a photo of your garden',
    type: 'daily' as const,
    points: 15,
    icon: '📸',
    requirements: [
      {
        type: 'take_photo' as const,
        count: 1,
        description: 'Take one garden photo',
      },
    ],
    maxProgress: 1,
  },
  
  // Weekly Challenges
  weekly_harvest: {
    id: 'weekly_harvest',
    title: 'Weekly Harvest',
    description: 'Harvest 5 crops this week',
    type: 'weekly' as const,
    points: 50,
    icon: '🌾',
    requirements: [
      {
        type: 'harvest_crops' as const,
        count: 5,
        description: 'Harvest 5 crops',
      },
    ],
    maxProgress: 5,
  },
  weekly_community: {
    id: 'weekly_community',
    title: 'Community Helper',
    description: 'Help 3 fellow gardeners this week',
    type: 'weekly' as const,
    points: 75,
    icon: '💬',
    requirements: [
      {
        type: 'post_forum' as const,
        count: 3,
        description: 'Post 3 helpful responses',
      },
    ],
    maxProgress: 3,
  },
  
  // Seasonal Challenges
  spring_planting: {
    id: 'spring_planting',
    title: 'Spring Planting Marathon',
    description: 'Plant 20 different varieties this spring',
    type: 'seasonal' as const,
    points: 200,
    icon: '🌸',
    requirements: [
      {
        type: 'planting' as const,
        count: 20,
        description: 'Plant 20 different varieties',
      },
    ],
    maxProgress: 20,
  },
  summer_harvest: {
    id: 'summer_harvest',
    title: 'Summer Harvest Festival',
    description: 'Harvest 50 crops this summer',
    type: 'seasonal' as const,
    points: 300,
    icon: '☀️',
    requirements: [
      {
        type: 'harvest_crops' as const,
        count: 50,
        description: 'Harvest 50 crops',
      },
    ],
    maxProgress: 50,
  },
};

const LEVEL_THRESHOLDS = [
  { level: 1, experience: 0, title: 'Seedling' },
  { level: 2, experience: 100, title: 'Sprout' },
  { level: 3, experience: 250, title: 'Sapling' },
  { level: 4, experience: 500, title: 'Plant' },
  { level: 5, experience: 1000, title: 'Gardener' },
  { level: 6, experience: 2000, title: 'Expert Gardener' },
  { level: 7, experience: 4000, title: 'Master Gardener' },
  { level: 8, experience: 8000, title: 'Horticulturist' },
  { level: 9, experience: 16000, title: 'Botanist' },
  { level: 10, experience: 32000, title: 'Garden Legend' },
];

export class GamificationService {
  private static instance: GamificationService;
  private userProfile: UserProfile | null = null;

  static getInstance(): GamificationService {
    if (!GamificationService.instance) {
      GamificationService.instance = new GamificationService();
    }
    return GamificationService.instance;
  }

  async initializeProfile(): Promise<UserProfile> {
    try {
      const stored = await AsyncStorage.getItem(GAMIFICATION_KEY);
      
      if (stored) {
        this.userProfile = JSON.parse(stored);
      } else {
        // Create new profile
        this.userProfile = {
          level: 1,
          experience: 0,
          totalExperience: 0,
          badges: [],
          achievements: [],
          currentStreak: 0,
          longestStreak: 0,
          points: 0,
          title: 'Seedling',
          joinDate: new Date().toISOString(),
          lastActiveDate: new Date().toISOString(),
        };
        
        // Award early bird badge if joining in first month (mock check)
        await this.awardBadge('early_bird');
        
        await this.saveProfile();
      }
      
      return this.userProfile;
    } catch (error) {
      console.error('Failed to initialize gamification profile:', error);
      throw error;
    }
  }

  async addExperience(amount: number, reason: string): Promise<void> {
    if (!this.userProfile) return;

    this.userProfile.totalExperience += amount;
    this.userProfile.experience += amount;
    this.userProfile.points += amount;

    // Check for level up
    const newLevel = this.calculateLevel(this.userProfile.totalExperience);
    if (newLevel > this.userProfile.level) {
      this.userProfile.level = newLevel;
      this.userProfile.title = this.getTitleForLevel(newLevel);
      
      // Award level up badge
      await this.createAchievement(
        `level_${newLevel}`,
        `Reached Level ${newLevel}`,
        `Advanced to ${this.getTitleForLevel(newLevel)} level`,
        amount * 10,
        '🎯',
        'level'
      );
    }

    await this.saveProfile();
  }

  async updateStreak(): Promise<void> {
    if (!this.userProfile) return;

    const today = new Date().toDateString();
    const lastActive = new Date(this.userProfile.lastActiveDate).toDateString();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();

    if (today === lastActive) {
      // Already active today
      return;
    } else if (lastActive === yesterday) {
      // Continued streak
      this.userProfile.currentStreak++;
      if (this.userProfile.currentStreak > this.userProfile.longestStreak) {
        this.userProfile.longestStreak = this.userProfile.currentStreak;
      }
      
      // Award streak badges
      if (this.userProfile.currentStreak === 7) {
        await this.awardBadge('week_warrior');
      } else if (this.userProfile.currentStreak === 30) {
        await this.awardBadge('month_master');
      }
    } else {
      // Streak broken
      this.userProfile.currentStreak = 1;
    }

    this.userProfile.lastActiveDate = new Date().toISOString();
    await this.saveProfile();
  }

  async awardBadge(badgeId: string): Promise<boolean> {
    if (!this.userProfile) return false;

    // Check if already earned
    if (this.userProfile.badges.some(b => b.id === badgeId)) {
      return false;
    }

    const badgeData = BADGES_DATABASE[badgeId as keyof typeof BADGES_DATABASE];
    if (!badgeData) return false;

    const badge: Badge = {
      ...badgeData,
      earnedAt: new Date().toISOString(),
    };

    this.userProfile.badges.push(badge);
    await this.addExperience(50, `Earned badge: ${badge.name}`);
    await this.saveProfile();
    
    return true;
  }

  async createAchievement(
    id: string,
    name: string,
    description: string,
    points: number,
    icon: string,
    category: string
  ): Promise<void> {
    if (!this.userProfile) return;

    // Check if already completed
    if (this.userProfile.achievements.some(a => a.id === id)) {
      return;
    }

    const achievement: Achievement = {
      id,
      name,
      description,
      points,
      icon,
      category,
      completedAt: new Date().toISOString(),
    };

    this.userProfile.achievements.push(achievement);
    await this.addExperience(points, `Achievement: ${name}`);
    await this.saveProfile();
  }

  async updateChallengeProgress(challengeId: string, progress: number): Promise<void> {
    if (!this.userProfile) return;

    // This would update challenge progress
    // For now, we'll simulate completing challenges
    const challengeData = CHALLENGES_DATABASE[challengeId as keyof typeof CHALLENGES_DATABASE];
    if (challengeData && progress >= challengeData.maxProgress) {
      await this.createAchievement(
        `challenge_${challengeId}`,
        challengeData.title,
        challengeData.description,
        challengeData.points,
        challengeData.icon,
        challengeData.type
      );
    }
  }

  async getActiveChallenges(): Promise<Challenge[]> {
    const challenges: Challenge[] = [];
    const now = new Date();

    // Add daily challenges
    challenges.push({
      ...CHALLENGES_DATABASE.daily_water,
      id: `daily_water_${now.toDateString()}`,
      expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      progress: 0,
      completed: false,
    });

    challenges.push({
      ...CHALLENGES_DATABASE.daily_photo,
      id: `daily_photo_${now.toDateString()}`,
      expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      progress: 0,
      completed: false,
    });

    // Add weekly challenges
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    
    challenges.push({
      ...CHALLENGES_DATABASE.weekly_harvest,
      id: `weekly_harvest_${weekStart.toDateString()}`,
      expiresAt: new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      progress: 0,
      completed: false,
    });

    return challenges;
  }

  async getLeaderboard(): Promise<LeaderboardEntry[]> {
    // Mock leaderboard data
    const mockLeaderboard: LeaderboardEntry[] = [
      { userId: '1', username: 'GardenMaster', level: 8, points: 15420, badges: 23, rank: 1 },
      { userId: '2', username: 'PlantWhisperer', level: 7, points: 12350, badges: 19, rank: 2 },
      { userId: '3', username: 'GreenThumb', level: 6, points: 9890, badges: 15, rank: 3 },
      { userId: '4', username: 'HarvestKing', level: 5, points: 7650, badges: 12, rank: 4 },
      { userId: '5', username: 'BloomQueen', level: 5, points: 7230, badges: 11, rank: 5 },
    ];

    // Add current user if they have enough points
    if (this.userProfile && this.userProfile.points > 5000) {
      const userEntry: LeaderboardEntry = {
        userId: 'current',
        username: 'You',
        level: this.userProfile.level,
        points: this.userProfile.points,
        badges: this.userProfile.badges.length,
        rank: 6,
      };
      mockLeaderboard.push(userEntry);
    }

    return mockLeaderboard.sort((a, b) => b.points - a.points);
  }

  getProfile(): UserProfile | null {
    return this.userProfile;
  }

  private calculateLevel(totalExperience: number): number {
    for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
      if (totalExperience >= LEVEL_THRESHOLDS[i].experience) {
        return LEVEL_THRESHOLDS[i].level;
      }
    }
    return 1;
  }

  private getTitleForLevel(level: number): string {
    const threshold = LEVEL_THRESHOLDS.find(t => t.level === level);
    return threshold?.title || 'Gardener';
  }

  private async saveProfile(): Promise<void> {
    if (this.userProfile) {
      await AsyncStorage.setItem(GAMIFICATION_KEY, JSON.stringify(this.userProfile));
    }
  }

  // Helper methods for tracking actions
  async trackPlanting(plantCount: number = 1): Promise<void> {
    await this.addExperience(plantCount * 10, 'Planted crops');
    
    if (this.userProfile) {
      const totalPlants = this.userProfile.achievements
        .filter(a => a.category === 'planting')
        .reduce((sum, a) => sum + (parseInt(a.id.split('_')[1]) || 0), 0) + plantCount;
      
      if (totalPlants >= 1) {
        await this.awardBadge('first_seed');
      }
      if (totalPlants >= 10) {
        await this.awardBadge('green_thumb');
      }
      if (totalPlants >= 50) {
        await this.awardBadge('master_gardener');
      }
    }
  }

  async trackHarvesting(harvestCount: number = 1): Promise<void> {
    await this.addExperience(harvestCount * 15, 'Harvested crops');
    
    if (harvestCount >= 1) {
      await this.awardBadge('first_harvest');
    }
  }

  async trackCommunityActivity(action: 'post' | 'like', count: number = 1): Promise<void> {
    const points = action === 'post' ? 20 : 5;
    await this.addExperience(count * points, `Community ${action}`);
    
    if (action === 'post' && this.userProfile) {
      const totalPosts = this.userProfile.achievements
        .filter(a => a.category === 'community')
        .length + count;
      
      if (totalPosts >= 10) {
        await this.awardBadge('helpful_neighbor');
      }
    }
  }

  async trackLearning(tutorialCount: number = 1): Promise<void> {
    await this.addExperience(tutorialCount * 25, 'Completed tutorials');
    
    if (tutorialCount >= 5) {
      await this.awardBadge('knowledge_seeker');
    }
  }

  async trackPhotoTaking(photoCount: number = 1): Promise<void> {
    await this.addExperience(photoCount * 8, 'Took garden photos');
  }

  async trackProblemSolving(problemCount: number = 1): Promise<void> {
    await this.addExperience(problemCount * 30, 'Solved garden problems');
    
    if (problemCount >= 5) {
      await this.awardBadge('bug_squasher');
    }
  }
}

export const gamificationService = GamificationService.getInstance();
