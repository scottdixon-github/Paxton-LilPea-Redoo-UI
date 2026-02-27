import { API_KEYS, FEATURES } from '../config/apiKeys';
import { getCurrentLocation, getPlantingAdviceByZone, LocationData } from './locationService';
import { searchPlants, getPlantDetails } from './plantApi';
import { JournalEntry } from './journalStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AI_INSIGHT_CACHE_KEY = '@garden_pea_ai_insight_cache';
const AI_INSIGHT_TIMESTAMP_KEY = '@garden_pea_ai_insight_timestamp';

// OpenAI API configuration
const OPENAI_API_KEY = API_KEYS.OPENAI;
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

type ConversationMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

const SYSTEM_PROMPT = `You are a helpful AI gardening and wellness assistant for the Paxton and Li'l Pea's Garden app. 
You provide expert advice on:
- Plant care and gardening techniques
- Soil health and composting
- Pest control and disease prevention
- Seasonal planting schedules
- Health benefits of gardening
- Mindfulness and wellness practices related to gardening

You have access to the user's location for personalized planting suggestions based on their climate and hardiness zone.
Keep responses concise (2-3 sentences), friendly, and actionable. When users ask about specific plants, 
provide detailed care instructions. Focus on organic and sustainable gardening practices.`;

export async function getAIResponse(
  userMessage: string,
  conversationHistory: ConversationMessage[] = []
): Promise<string> {
  let locationDetails: LocationData | null = null;
  let locationContext = 'Location unavailable';
  let zoneAdvice = '';

  try {
    // Debug logging
    console.log('AI Service Debug:');
    console.log('EXPO_PUBLIC_PERENUAL_API_KEY exists:', !!process.env.EXPO_PUBLIC_PERENUAL_API_KEY);
    console.log('EXPO_PUBLIC_OPENAI_API_KEY exists:', !!process.env.EXPO_PUBLIC_OPENAI_API_KEY);
    console.log('FEATURES.USE_LIVE_PLANT_DATA:', FEATURES.USE_LIVE_PLANT_DATA);
    console.log('FEATURES.USE_OPENAI:', FEATURES.USE_OPENAI);
    console.log('OPENAI_API_KEY exists:', !!OPENAI_API_KEY);
    
    if (!FEATURES.USE_LIVE_PLANT_DATA && !FEATURES.USE_OPENAI) {
      return 'Live API mode is disabled. Set EXPO_PUBLIC_PERENUAL_API_KEY and/or EXPO_PUBLIC_OPENAI_API_KEY, then restart the dev server.';
    }

    // Get location context for personalized planting advice (respects user preference)
    try {
      const locationResult = await Promise.race([
        getCurrentLocation(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000))
      ]);

      if (locationResult) {
        locationDetails = locationResult;
        locationContext = formatLocationLabel(locationResult);
        if (locationResult.hardinessZone) {
          zoneAdvice = getPlantingAdviceByZone(locationResult.hardinessZone);
        }
      }
    } catch (error) {
      console.log('Location unavailable:', error);
    }

    // Check if user is asking about a specific plant and feature is enabled
    if (FEATURES.USE_LIVE_PLANT_DATA) {
      const plantQuery = extractPlantQuery(userMessage);
      
      if (plantQuery) {
        const plantInfo = await getPlantInformation(plantQuery);
        if (plantInfo) {
          // Add location context to plant information
          if (locationDetails && locationContext !== 'Location unavailable') {
            const zoneSnippet = locationDetails.hardinessZone ? ` (Zone ${locationDetails.hardinessZone})` : '';
            const adviceSnippet = zoneAdvice ? ` ${zoneAdvice}` : '';
            return `${plantInfo} Based on your location in ${locationContext}${zoneSnippet}, tailor watering and planting times accordingly.${adviceSnippet ? ` ${adviceSnippet}` : ''}`;
          }
          return plantInfo;
        }
      }
    }

    // Use OpenAI for general gardening advice if enabled
    if (FEATURES.USE_OPENAI) {
      if (!OPENAI_API_KEY) {
        return 'OpenAI is disabled (missing EXPO_PUBLIC_OPENAI_API_KEY). Add it and restart the dev server.';
      }
      
      let enhancedMessage = userMessage;
      if (locationContext && locationContext !== 'Location unavailable') {
        const zoneSnippet = locationDetails?.hardinessZone ? ` (Zone ${locationDetails.hardinessZone})` : '';
        const adviceSnippet = zoneAdvice ? `\nLocal planting insight: ${zoneAdvice}` : '';
        enhancedMessage = `${userMessage}\n\nUser location: ${locationContext}${zoneSnippet}${adviceSnippet}`;
      }
      
      const messages: ConversationMessage[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...conversationHistory,
        { role: 'user', content: enhancedMessage },
      ];

      const response = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: messages,
          max_tokens: 150,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error('OpenAI API request failed');
      }

      const data = await response.json();
      return data.choices[0]?.message?.content || getFallbackResponse(userMessage, locationContext, zoneAdvice);
    }
    
    // Use fallback responses if APIs are not enabled
    return getFallbackResponse(userMessage, locationContext, zoneAdvice);
  } catch (error) {
    console.error('AI Service error:', error);
    return getFallbackResponse(userMessage, locationContext, zoneAdvice);
  }
}

export async function getJournalAIInsight(entries: JournalEntry[]): Promise<string | null> {
  if (!FEATURES.USE_OPENAI || !OPENAI_API_KEY) {
    return null;
  }

  if (!entries.length) {
    return 'No journal entries yet. Start logging observations and emotions to receive personalized reflections.';
  }

  // Check if we have a cached insight that's less than 24 hours old
  try {
    const cachedInsight = await AsyncStorage.getItem(AI_INSIGHT_CACHE_KEY);
    const cachedTimestamp = await AsyncStorage.getItem(AI_INSIGHT_TIMESTAMP_KEY);
    
    if (cachedInsight && cachedTimestamp) {
      const lastUpdate = parseInt(cachedTimestamp, 10);
      const now = Date.now();
      const hoursSinceUpdate = (now - lastUpdate) / (1000 * 60 * 60);
      
      if (hoursSinceUpdate < 24) {
        console.log(`Using cached AI insight (${Math.round(hoursSinceUpdate)} hours old)`);
        return cachedInsight;
      }
    }
  } catch (error) {
    console.warn('Failed to check AI insight cache:', error);
  }

  // Fetch new insight from OpenAI
  const recentEntries = entries
    .slice(-5)
    .map((entry) => `${entry.date}: ${entry.title} — ${entry.content.substring(0, 160)}${entry.content.length > 160 ? '…' : ''}`)
    .join('\n');

  const payload: ConversationMessage[] = [
    {
      role: 'system',
      content:
        "You are Lil' Pea, a mindful gardening companion. Review journal entries and offer three bullet feedback points combining gardening care reminders and emotional support. Keep it warm, under 90 words.",
    },
    {
      role: 'user',
      content: `Here are recent journal entries:\n${recentEntries}\n\nPlease provide observations, care tips, and encouragement.`,
    },
  ];

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: payload,
      max_tokens: 170,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    console.warn('OpenAI journal insight failed');
    return null;
  }

  const data = await response.json();
  const newInsight = data.choices[0]?.message?.content?.trim() || null;

  // Cache the new insight with current timestamp
  if (newInsight) {
    try {
      await AsyncStorage.setItem(AI_INSIGHT_CACHE_KEY, newInsight);
      await AsyncStorage.setItem(AI_INSIGHT_TIMESTAMP_KEY, Date.now().toString());
      console.log('Cached new AI insight');
    } catch (error) {
      console.warn('Failed to cache AI insight:', error);
    }
  }

  return newInsight;
}

function extractPlantQuery(message: string): string | null {
  // Check for plant-specific queries
  const plantPatterns = [
    /(?:how to|care for|grow|plant)\s+(?:a\s+)?(\w+(?:\s+\w+)?)/i,
    /(?:about|information on)\s+(\w+(?:\s+\w+)?)/i,
    /(\w+(?:\s+\w+)?)\s+(?:care|growing|planting)/i,
  ];

  for (const pattern of plantPatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      const query = match[1].trim();
      // Filter out common non-plant words
      const excludeWords = ['how', 'what', 'when', 'where', 'my', 'the', 'a', 'an'];
      if (!excludeWords.includes(query.toLowerCase())) {
        return query;
      }
    }
  }

  return null;
}

async function getPlantInformation(plantName: string): Promise<string | null> {
  try {
    const plants = await searchPlants(plantName);
    
    if (plants.length === 0) {
      return null;
    }

    const plant = plants[0];
    const details = await getPlantDetails(plant.id);
    
    if (!details) {
      // Return basic info from search results
      return `${plant.common_name} requires ${plant.watering} watering and prefers ${plant.sunlight.join(', ')} sunlight. It's a ${plant.cycle} plant. Would you like more specific care instructions?`;
    }

    // Return detailed care information
    let response = `${details.common_name}: `;
    
    if (details.description) {
      response += `${details.description.substring(0, 100)}... `;
    }
    
    response += `Care: ${details.care_level || 'moderate'} difficulty. `;
    response += `Water: ${details.watering}. `;
    response += `Light: ${details.sunlight.join(', ')}. `;
    
    if (details.soil && details.soil.length > 0) {
      response += `Soil: ${details.soil.join(', ')}.`;
    }

    return response;
  } catch (error) {
    console.error('Plant information error:', error);
    return null;
  }
}

function getFallbackResponse(userMessage: string, locationContext?: string, zoneAdvice?: string): string {
  const message = userMessage.toLowerCase();
  
  // Add location-specific advice if available
  const locationSuffix = locationContext && locationContext !== 'Location unavailable' 
    ? ` For your area (${locationContext}), ${zoneAdvice || 'consult local planting calendars.'}` 
    : '';
  
  // Fallback responses when API is unavailable
  if (message.includes('water')) {
    return `Most plants need consistent watering - about 1-2 inches per week. Water deeply but less frequently to encourage strong root growth. Check soil moisture before watering.${locationSuffix}`;
  }
  if (message.includes('soil') || message.includes('compost')) {
    return `Healthy soil is key! Add organic compost regularly to improve soil structure and nutrients. Test your soil pH annually - most vegetables prefer slightly acidic soil (pH 6.0-7.0).${locationSuffix}`;
  }
  if (message.includes('pest') || message.includes('bug')) {
    return `For natural pest control, encourage beneficial insects like ladybugs. Try companion planting - marigolds near tomatoes help repel aphids. Inspect plants regularly for early detection.${locationSuffix}`;
  }
  if (message.includes('health') || message.includes('wellness')) {
    return `Gardening is wonderful exercise that burns 200-400 calories per hour! It reduces stress, improves mental health, and provides fresh, nutritious produce. Garden for 20-30 minutes daily for best benefits.`;
  }
  if (message.includes('mindful') || message.includes('stress')) {
    return `Practice mindful gardening by focusing on sensations - soil texture, plant scents, nature sounds. Use gardening as meditation, focusing on your breath while working. This cultivates patience and presence.`;
  }
  
  // Location-specific planting advice
  if (locationContext && locationContext !== 'Location unavailable') {
    if (message.includes('when to plant') || message.includes('planting time') || message.includes('season')) {
      return `Planting times vary by location. Since you're in ${locationContext}, plan around your last frost date and growing season length. ${zoneAdvice || 'Check with local extension offices for exact timing.'}`;
    }
    if (message.includes('what to plant') || message.includes('plant')) {
      return `Great choice to start gardening! For your area (${locationContext}), consider easy-to-grow vegetables like lettuce, radishes, and beans. Check with local nurseries for varieties that thrive in your specific climate.`;
    }
    return `Harvest crops when fully ripe and immediately store or preserve them. Track your harvest dates to plan next year's planting schedule.${locationSuffix}`;
  }
  
  return `Gardening is a journey! Rotate crops each season, build soil with compost, and observe your plants daily. ${locationSuffix}`;
}

function formatLocationLabel(location?: LocationData | null): string {
  if (!location) return 'Location unavailable';

  if (location.city && location.region) {
    return `${location.city}, ${location.region}`;
  }
  if (location.region) {
    return location.region;
  }
  if (location.country) {
    return location.country;
  }
  return `Lat ${location.latitude.toFixed(2)}, Lng ${location.longitude.toFixed(2)}`;
}

export function buildConversationHistory(messages: Array<{ text: string; isUser: boolean }>): ConversationMessage[] {
  return messages
    .slice(-6) // Keep last 6 messages for context
    .map(msg => ({
      role: msg.isUser ? 'user' as const : 'assistant' as const,
      content: msg.text,
    }));
}
