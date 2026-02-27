import AsyncStorage from '@react-native-async-storage/async-storage';

export type JournalEntryType =
  | 'observation'
  | 'harvest'
  | 'problem'
  | 'milestone'
  | 'care'
  | 'planning'
  | 'reflection';

export type WeatherData = {
  temperature?: number;
  condition?: 'sunny' | 'cloudy' | 'rainy' | 'partly_cloudy' | 'stormy' | 'snowy';
  humidity?: number;
  notes?: string;
};

export type PhotoData = {
  id: string;
  uri: string;
  caption?: string;
};

export type JournalEntry = {
  id: string;
  date: string; // ISO date string
  title: string;
  content: string;
  type: JournalEntryType;
  mood?: 'happy' | 'peaceful' | 'excited' | 'grateful' | 'reflective' | 'concerned' | 'proud';
  tags?: string[];
  weather?: WeatherData;
  photos?: PhotoData[];
  location?: string;
  prompts?: string[]; // Reflection prompts that were used
  gardenSnapshot?: {
    gardenId: string;
    bedId: string;
    date: string;
    plantCount: number;
    plantsReadyForHarvest: number;
  };
  createdAt: number;
  updatedAt?: number;
  aiFeedback?: string;
};

const JOURNAL_STORAGE_KEY = '@garden_pea_journal_v2';

export const entryTypeLabels: Record<JournalEntryType, string> = {
  observation: '👀 Observation',
  harvest: '🌾 Harvest',
  problem: '⚠️ Problem',
  milestone: '🏆 Milestone',
  care: '💚 Care Activity',
  planning: '📋 Planning',
  reflection: '🤔 Reflection',
};

export const entryTypeColors: Record<JournalEntryType, string> = {
  observation: '#4A90E2',
  harvest: '#7ED321',
  problem: '#F5A623',
  milestone: '#BD10E0',
  care: '#50E3C2',
  planning: '#B8E986',
  reflection: '#9013FE',
};

export const reflectionPrompts = [
  "What changes did you notice in your garden today?",
  "What are you most grateful for in your garden right now?",
  "What challenge are you facing and how might you address it?",
  "What did you learn from your plants today?",
  "How does spending time in your garden make you feel?",
  "What are your goals for your garden this season?",
  "What connections do you see between your wellbeing and your garden's health?",
  "Describe a small moment of beauty you observed today.",
  "What would you tell a friend who wants to start gardening?",
  "How has your garden surprised you recently?",
  "What pests or problems have you encountered and how did you handle them?",
  "What plants are thriving and why do you think that is?",
  "How do the changing seasons affect your garden routine?",
  "What traditions or rituals have you developed around your garden?",
  "If your garden could talk, what would it say to you today?",
];

export const quickTemplates: Record<JournalEntryType, { title: string; content: string }> = {
  observation: {
    title: 'Garden Observation',
    content: 'Today I observed:\n\n- New growth on:\n- Changes in:\n- Weather conditions:\n- Wildlife visitors:\n\nMy thoughts:',
  },
  harvest: {
    title: 'Harvest Record',
    content: 'Harvested today:\n\n- Items:\n- Quantity:\n- Quality:\n- Time spent:\n\nPlans for harvest:\n\nNotes:',
  },
  problem: {
    title: 'Garden Issue',
    content: 'Issue identified:\n\n- Affected plants:\n- Symptoms:\n- Possible causes:\n- Research done:\n\nAction plan:\n\nFollow-up needed:',
  },
  milestone: {
    title: 'Garden Milestone',
    content: 'Milestone achieved! 🎉\n\n- What happened:\n- Date reached:\n- Plants involved:\n- Time invested:\n\nReflection:\n\nNext goals:',
  },
  care: {
    title: 'Care Activity',
    content: 'Garden care performed:\n\n- Activity type:\n- Plants cared for:\n- Time spent:\n- Supplies used:\n\nObservations during care:\n\nNext care needed:',
  },
  planning: {
    title: 'Garden Planning',
    content: 'Planning for:\n\n- Timeline:\n- Plants/seeds needed:\n- Space preparation:\n- Budget considerations:\n\nResearch notes:\n\nAction items:',
  },
  reflection: {
    title: 'Garden Reflection',
    content: 'Reflecting on my garden journey...\n\nCurrent feelings:\n\nLessons learned:\n\nConnections to wellness:\n\nGratitude moments:\n\nIntentions moving forward:',
  },
};

export async function getJournalEntries(): Promise<JournalEntry[]> {
  try {
    const data = await AsyncStorage.getItem(JOURNAL_STORAGE_KEY);
    if (!data) return [];
    const entries = JSON.parse(data) as JournalEntry[];
    return entries.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.error('Error loading journal entries:', error);
    return [];
  }
}

export async function getJournalEntriesByMonth(year: number, month: number): Promise<JournalEntry[]> {
  const entries = await getJournalEntries();
  return entries.filter(entry => {
    const date = new Date(entry.date);
    return date.getFullYear() === year && date.getMonth() === month;
  });
}

export async function getJournalEntryById(id: string): Promise<JournalEntry | null> {
  const entries = await getJournalEntries();
  return entries.find(e => e.id === id) || null;
}

export async function saveJournalEntry(
  entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>
): Promise<JournalEntry> {
  try {
    const entries = await getJournalEntries();
    const now = Date.now();
    const newEntry: JournalEntry = {
      ...entry,
      id: now.toString(),
      createdAt: now,
      updatedAt: now,
    };
    entries.push(newEntry);
    await AsyncStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(entries));
    return newEntry;
  } catch (error) {
    console.error('Error saving journal entry:', error);
    throw error;
  }
}

export async function updateJournalEntry(id: string, updates: Partial<JournalEntry>): Promise<void> {
  try {
    const entries = await getJournalEntries();
    const index = entries.findIndex(e => e.id === id);
    if (index === -1) throw new Error('Entry not found');

    entries[index] = {
      ...entries[index],
      ...updates,
      updatedAt: Date.now(),
    };
    await AsyncStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(entries));
  } catch (error) {
    console.error('Error updating journal entry:', error);
    throw error;
  }
}

export async function deleteJournalEntry(id: string): Promise<void> {
  try {
    const entries = await getJournalEntries();
    const filtered = entries.filter(e => e.id !== id);
    await AsyncStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Error deleting journal entry:', error);
    throw error;
  }
}

export async function exportJournalEntries(): Promise<string> {
  const entries = await getJournalEntries();
  const exportData = {
    exportDate: new Date().toISOString(),
    appName: "Paxton and Li'l Pea's Garden",
    version: '1.0',
    entries,
  };
  return JSON.stringify(exportData, null, 2);
}

export async function getJournalStats(): Promise<{
  total: number;
  streak: number;
  thisMonth: number;
  thisYear: number;
  byType: Record<JournalEntryType, number>;
}> {
  const entries = await getJournalEntries();
  const now = new Date();

  const thisMonth = entries.filter(e => {
    const d = new Date(e.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const thisYear = entries.filter(e => {
    const d = new Date(e.date);
    return d.getFullYear() === now.getFullYear();
  }).length;

  // Calculate streak
  let streak = 0;
  if (entries.length > 0) {
    const dates = [...new Set(entries.map(e => new Date(e.date).toDateString()))]
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    if (dates.length > 0) {
      streak = 1;
      for (let i = 1; i < dates.length; i++) {
        const prev = new Date(dates[i - 1]);
        const curr = new Date(dates[i]);
        const diff = Math.floor((prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24));
        if (diff === 1) {
          streak++;
        } else {
          break;
        }
      }
    }
  }

  const byType: Record<JournalEntryType, number> = {
    observation: 0,
    harvest: 0,
    problem: 0,
    milestone: 0,
    care: 0,
    planning: 0,
    reflection: 0,
  };

  entries.forEach(e => {
    if (e.type) {
      byType[e.type]++;
    }
  });

  return { total: entries.length, streak, thisMonth, thisYear, byType };
}

export function getRandomPrompt(): string {
  return reflectionPrompts[Math.floor(Math.random() * reflectionPrompts.length)];
}

// AI Insight Functions
export interface JournalInsights {
  totalEntries: number;
  moodDistribution: Record<string, number>;
  mostProductiveMonth: string | null;
  seasonalPatterns: {
    spring: number;
    summer: number;
    fall: number;
    winter: number;
  };
  commonThemes: string[];
  streakAnalysis: {
    currentStreak: number;
    longestStreak: number;
    averageEntriesPerWeek: number;
  };
  gardenCorrelation?: {
    entriesDuringGrowingSeason: number;
    harvestReflections: number;
  };
}

export async function getJournalInsights(): Promise<JournalInsights> {
  const entries = await getJournalEntries();
  
  if (entries.length === 0) {
    return {
      totalEntries: 0,
      moodDistribution: {},
      mostProductiveMonth: null,
      seasonalPatterns: { spring: 0, summer: 0, fall: 0, winter: 0 },
      commonThemes: [],
      streakAnalysis: { currentStreak: 0, longestStreak: 0, averageEntriesPerWeek: 0 },
    };
  }

  // Mood distribution
  const moodDistribution: Record<string, number> = {};
  entries.forEach(e => {
    if (e.mood) {
      moodDistribution[e.mood] = (moodDistribution[e.mood] || 0) + 1;
    }
  });

  // Most productive month
  const monthCounts: Record<string, number> = {};
  entries.forEach(e => {
    const month = new Date(e.date).toLocaleString('en-US', { month: 'long' });
    monthCounts[month] = (monthCounts[month] || 0) + 1;
  });
  const mostProductiveMonth = Object.entries(monthCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  // Seasonal patterns
  const seasonalPatterns = { spring: 0, summer: 0, fall: 0, winter: 0 };
  entries.forEach(e => {
    const month = new Date(e.date).getMonth();
    if (month >= 2 && month <= 4) seasonalPatterns.spring++;
    else if (month >= 5 && month <= 7) seasonalPatterns.summer++;
    else if (month >= 8 && month <= 10) seasonalPatterns.fall++;
    else seasonalPatterns.winter++;
  });

  // Extract common themes from tags
  const tagCounts: Record<string, number> = {};
  entries.forEach(e => {
    e.tags?.forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  const commonThemes = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag]) => tag);

  // Streak analysis
  const dates = [...new Set(entries.map(e => new Date(e.date).toDateString()))]
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  
  for (let i = 0; i < dates.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prev = new Date(dates[i - 1]);
      const curr = new Date(dates[i]);
      const diff = Math.floor((prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24));
      if (diff === 1) {
        tempStreak++;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
      }
    }
  }
  longestStreak = Math.max(longestStreak, tempStreak);
  currentStreak = tempStreak;

  // Average entries per week
  const firstDate = new Date(entries[entries.length - 1].date);
  const lastDate = new Date(entries[0].date);
  const weeksDiff = Math.max(1, Math.floor((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24 * 7)));
  const averageEntriesPerWeek = entries.length / weeksDiff;

  return {
    totalEntries: entries.length,
    moodDistribution,
    mostProductiveMonth,
    seasonalPatterns,
    commonThemes,
    streakAnalysis: {
      currentStreak,
      longestStreak,
      averageEntriesPerWeek: Math.round(averageEntriesPerWeek * 10) / 10,
    },
  };
}

export function generateAIInsight(insights: JournalInsights): string {
  const parts: string[] = [];

  // Entry count insight
  if (insights.totalEntries < 5) {
    parts.push("You're just beginning your journaling journey. Each entry plants a seed for self-reflection.");
  } else if (insights.totalEntries < 20) {
    parts.push(`You've written ${insights.totalEntries} entries. You're building a meaningful record of your garden and wellness journey.`);
  } else {
    parts.push(`Impressive! You've documented ${insights.totalEntries} moments. Your journal has become a rich tapestry of growth.`);
  }

  // Mood insight
  const moods = Object.entries(insights.moodDistribution);
  if (moods.length > 0) {
    const dominantMood = moods.sort((a, b) => b[1] - a[1])[0];
    const moodLabels: Record<string, string> = {
      happy: 'joy',
      peaceful: 'peace',
      excited: 'enthusiasm',
      grateful: 'gratitude',
      reflective: 'reflection',
      concerned: 'awareness',
      proud: 'pride',
    };
    parts.push(`Your entries often carry ${moodLabels[dominantMood[0]] || dominantMood[0]}—this emotional thread weaves through your garden story.`);
  }

  // Seasonal insight
  const seasonEntries = Object.entries(insights.seasonalPatterns);
  const peakSeason = seasonEntries.sort((a, b) => b[1] - a[1])[0];
  if (peakSeason[1] > insights.totalEntries * 0.4) {
    parts.push(`You journal most during ${peakSeason[0]}—perhaps this season resonates deeply with your inner gardener.`);
  }

  // Streak insight
  if (insights.streakAnalysis.longestStreak >= 7) {
    parts.push(`Your longest streak was ${insights.streakAnalysis.longestStreak} days. That consistency shows dedication to mindful living.`);
  }

  // Themes insight
  if (insights.commonThemes.length > 0) {
    parts.push(`Common themes in your writing: ${insights.commonThemes.slice(0, 3).join(', ')}. These reflect what matters most to you right now.`);
  }

  return parts.join('\n\n');
}
