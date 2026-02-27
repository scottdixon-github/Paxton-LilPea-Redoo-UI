import AsyncStorage from '@react-native-async-storage/async-storage';

export type MindfulActivityId =
  | 'breath'
  | 'stretch'
  | 'hydrate'
  | 'garden_walk'
  | 'journal'
  | 'gratitude';

export type MindfulActivity = {
  id: MindfulActivityId;
  title: string;
  detail: string;
  xp: number;
  icon: string;
};

export type BadgeId = 'first_checkin' | 'streak_3' | 'streak_7' | 'xp_250';

export type MindfulState = {
  version: 1;
  completedByDay: Record<string, Partial<Record<MindfulActivityId, boolean>>>;
  totalXp: number;
  lastCompletedDay: string | null;
  streak: number;
  badges: Partial<Record<BadgeId, boolean>>;
};

const STORAGE_KEY = 'garden_pea.mindful.v1';

export const MINDFUL_ACTIVITIES: MindfulActivity[] = [
  {
    id: 'breath',
    title: 'Breathing',
    detail: '2 minutes of slow breathing',
    xp: 10,
    icon: '🫁',
  },
  {
    id: 'stretch',
    title: 'Stretch',
    detail: 'Loosen shoulders + hips',
    xp: 10,
    icon: '🧘',
  },
  {
    id: 'hydrate',
    title: 'Hydrate',
    detail: 'Drink a glass of water',
    xp: 5,
    icon: '💧',
  },
  {
    id: 'garden_walk',
    title: 'Garden Walk',
    detail: 'Observe plants with intention',
    xp: 15,
    icon: '🌿',
  },
  {
    id: 'journal',
    title: 'Journal',
    detail: 'One sentence about today',
    xp: 15,
    icon: '📓',
  },
  {
    id: 'gratitude',
    title: 'Gratitude',
    detail: 'Name 1 thing you appreciate',
    xp: 10,
    icon: '✨',
  },
];

export function todayKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map((v) => Number(v));
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return todayKey(dt);
}

function isYesterday(prevDay: string, currentDay: string): boolean {
  return addDays(prevDay, 1) === currentDay;
}

export function levelForXp(totalXp: number): { level: number; xpIntoLevel: number; xpForNext: number } {
  const thresholds = [0, 50, 120, 220, 360, 540, 760, 1020, 1320, 1660];
  let level = 1;
  for (let i = 0; i < thresholds.length; i += 1) {
    if (totalXp >= thresholds[i]) {
      level = i + 1;
    }
  }
  const currentFloor = thresholds[level - 1] ?? 0;
  const nextFloor = thresholds[level] ?? currentFloor + 500;
  return {
    level,
    xpIntoLevel: Math.max(0, totalXp - currentFloor),
    xpForNext: Math.max(1, nextFloor - currentFloor),
  };
}

export function createDefaultMindfulState(): MindfulState {
  return {
    version: 1,
    completedByDay: {},
    totalXp: 0,
    lastCompletedDay: null,
    streak: 0,
    badges: {},
  };
}

export async function loadMindfulState(): Promise<MindfulState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return createDefaultMindfulState();

  try {
    const parsed = JSON.parse(raw) as MindfulState;
    if (!parsed || parsed.version !== 1) return createDefaultMindfulState();
    return parsed;
  } catch {
    return createDefaultMindfulState();
  }
}

export async function saveMindfulState(state: MindfulState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Error saving mindful state:', error);
  }
}

export async function getMindfulProgress(): Promise<{ streak: number; level: number; xp: number }> {
  const state = await loadMindfulState();
  const level = levelForXp(state.totalXp).level;
  return {
    streak: state.streak,
    level,
    xp: state.totalXp,
  };
}

function awardBadges(state: MindfulState): MindfulState {
  const badges = { ...state.badges };
  if (state.streak >= 1) badges.first_checkin = true;
  if (state.streak >= 3) badges.streak_3 = true;
  if (state.streak >= 7) badges.streak_7 = true;
  if (state.totalXp >= 250) badges.xp_250 = true;
  return { ...state, badges };
}

export function toggleActivityForToday(
  state: MindfulState,
  activityId: MindfulActivityId,
  now: Date = new Date()
): { next: MindfulState; deltaXp: number } {
  const day = todayKey(now);
  const todayMap = { ...(state.completedByDay[day] ?? {}) };
  const currentlyCompleted = Boolean(todayMap[activityId]);
  const nextCompleted = !currentlyCompleted;
  todayMap[activityId] = nextCompleted;

  const completedByDay = { ...state.completedByDay, [day]: todayMap };

  const activity = MINDFUL_ACTIVITIES.find((a) => a.id === activityId);
  const xp = activity?.xp ?? 0;
  const deltaXp = nextCompleted ? xp : -xp;

  const totalXp = Math.max(0, state.totalXp + deltaXp);

  const anyCompletedToday = Object.values(todayMap).some(Boolean);
  const hadAnyCompletedTodayBefore = Object.values(state.completedByDay[day] ?? {}).some(Boolean);

  let streak = state.streak;
  let lastCompletedDay = state.lastCompletedDay;

  if (anyCompletedToday && !hadAnyCompletedTodayBefore) {
    if (!state.lastCompletedDay) {
      streak = 1;
    } else if (state.lastCompletedDay === day) {
      streak = state.streak;
    } else if (isYesterday(state.lastCompletedDay, day)) {
      streak = state.streak + 1;
    } else {
      streak = 1;
    }
    lastCompletedDay = day;
  }

  if (!anyCompletedToday && hadAnyCompletedTodayBefore) {
    if (state.lastCompletedDay === day) {
      const previousDay = addDays(day, -1);
      const previousMap = state.completedByDay[previousDay] ?? {};
      const anyCompletedYesterday = Object.values(previousMap).some(Boolean);
      if (anyCompletedYesterday) {
        lastCompletedDay = previousDay;
      } else {
        lastCompletedDay = null;
        streak = 0;
      }
    }
  }

  const next: MindfulState = awardBadges({
    ...state,
    completedByDay,
    totalXp,
    streak,
    lastCompletedDay,
  });

  return { next, deltaXp };
}

export function completedCountForDay(state: MindfulState, day: string): number {
  const map = state.completedByDay[day] ?? {};
  return Object.values(map).filter(Boolean).length;
}
