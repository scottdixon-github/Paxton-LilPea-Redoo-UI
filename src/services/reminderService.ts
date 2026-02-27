import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentLocation, getPlantingAdviceByZone } from './locationService';

const REMINDERS_STORAGE_KEY = '@garden_pea_reminders';

export type ReminderType = 'planting' | 'watering' | 'harvesting' | 'fertilizing' | 'pruning' | 'pest_check';

export interface GardenReminder {
  id: string;
  type: ReminderType;
  plantName: string;
  title: string;
  message: string;
  scheduledDate: string; // ISO date
  notificationId?: string;
  completed: boolean;
  recurring?: 'daily' | 'weekly' | 'monthly';
  zoneSpecific?: boolean;
}

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  return finalStatus === 'granted';
}

export async function getReminders(): Promise<GardenReminder[]> {
  try {
    const stored = await AsyncStorage.getItem(REMINDERS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load reminders:', error);
    return [];
  }
}

export async function saveReminder(reminder: Omit<GardenReminder, 'id'>): Promise<GardenReminder> {
  const reminders = await getReminders();
  const newReminder: GardenReminder = {
    ...reminder,
    id: `reminder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  };
  
  // Schedule notification
  const hasPermission = await requestNotificationPermissions();
  if (hasPermission) {
    const notificationId = await scheduleNotification(newReminder);
    newReminder.notificationId = notificationId;
  }
  
  reminders.push(newReminder);
  await AsyncStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(reminders));
  return newReminder;
}

export async function deleteReminder(id: string): Promise<void> {
  const reminders = await getReminders();
  const reminder = reminders.find(r => r.id === id);
  
  if (reminder?.notificationId) {
    await Notifications.cancelScheduledNotificationAsync(reminder.notificationId);
  }
  
  const updated = reminders.filter(r => r.id !== id);
  await AsyncStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(updated));
}

export async function completeReminder(id: string): Promise<void> {
  const reminders = await getReminders();
  const index = reminders.findIndex(r => r.id === id);
  
  if (index !== -1) {
    reminders[index].completed = true;
    await AsyncStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(reminders));
  }
}

async function scheduleNotification(reminder: GardenReminder): Promise<string> {
  const scheduledDate = new Date(reminder.scheduledDate);
  const now = new Date();
  
  if (scheduledDate <= now) {
    scheduledDate.setDate(scheduledDate.getDate() + 1);
  }
  
  const trigger = scheduledDate;
  
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: reminder.title,
      body: reminder.message,
      data: { reminderId: reminder.id, type: reminder.type },
      sound: true,
    },
    trigger,
  });
  
  return notificationId;
}

export async function generateZoneBasedReminders(plantName: string): Promise<Omit<GardenReminder, 'id'>[]> {
  const location = await getCurrentLocation();
  const reminders: Omit<GardenReminder, 'id'>[] = [];
  
  if (!location?.hardinessZone) {
    return reminders;
  }
  
  const zone = location.hardinessZone;
  const advice = getPlantingAdviceByZone(zone);
  
  // Generate planting reminder based on zone
  const now = new Date();
  const currentMonth = now.getMonth();
  
  // Spring planting (March-May for most zones)
  if (currentMonth < 2 || currentMonth > 10) {
    const springDate = new Date(now.getFullYear(), 2, 15); // March 15
    if (springDate < now) {
      springDate.setFullYear(springDate.getFullYear() + 1);
    }
    
    reminders.push({
      type: 'planting',
      plantName,
      title: `🌱 Time to plant ${plantName}`,
      message: `Based on your zone ${zone}, it's a good time to start planting. ${advice}`,
      scheduledDate: springDate.toISOString(),
      completed: false,
      zoneSpecific: true,
    });
  }
  
  // Weekly watering reminder
  const nextWeek = new Date(now);
  nextWeek.setDate(nextWeek.getDate() + 7);
  
  reminders.push({
    type: 'watering',
    plantName,
    title: `💧 Water your ${plantName}`,
    message: 'Check soil moisture and water if needed. Most plants need 1-2 inches per week.',
    scheduledDate: nextWeek.toISOString(),
    completed: false,
    recurring: 'weekly',
  });
  
  return reminders;
}

export async function getUpcomingReminders(days: number = 7): Promise<GardenReminder[]> {
  const reminders = await getReminders();
  const now = new Date();
  const futureDate = new Date(now);
  futureDate.setDate(futureDate.getDate() + days);
  
  return reminders
    .filter(r => !r.completed)
    .filter(r => {
      const reminderDate = new Date(r.scheduledDate);
      return reminderDate >= now && reminderDate <= futureDate;
    })
    .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());
}
