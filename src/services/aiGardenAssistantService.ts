import { getCurrentLocation } from './locationService';
import { getGardenStats } from './enhancedReminderService';
import { API_KEYS, FEATURES } from '../config/apiKeys';

export interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  type: 'text' | 'suggestion' | 'tip' | 'warning';
  context?: string[];
  actions?: ChatAction[];
}

export interface ChatAction {
  type: 'navigate' | 'create_reminder' | 'search' | 'learn_more';
  label: string;
  data?: any;
}

export interface ConversationContext {
  userLevel: 'beginner' | 'intermediate' | 'advanced';
  currentSeason: string;
  hardinessZone: string;
  gardenSize: string;
  activePlants: string[];
  recentTopics: string[];
  currentWeather?: {
    condition: string;
    temperature: number;
  };
}

const GARDEN_KNOWLEDGE_BASE = {
  problems: {
    'yellow leaves': {
      causes: ['overwatering', 'nutrient deficiency', 'pests', 'disease'],
      solutions: [
        'Check soil moisture - should be moist but not waterlogged',
        'Consider nitrogen deficiency - add balanced fertilizer',
        'Inspect for pests like aphids or spider mites',
        'Ensure proper drainage',
      ],
      prevention: [
        'Water deeply but infrequently',
        'Use well-draining soil',
        'Monitor for pests regularly',
        'Feed plants monthly during growing season',
      ],
    },
    'wilting': {
      causes: ['underwatering', 'overwatering', 'root rot', 'heat stress'],
      solutions: [
        'Check soil moisture - dry soil needs water, soggy soil needs drainage',
        'Water deeply in morning for best absorption',
        'Provide shade during extreme heat',
        'Check for root rot (mushy, smelly roots)',
      ],
      prevention: [
        'Maintain consistent watering schedule',
        'Mulch to retain moisture',
        'Choose heat-tolerant varieties',
        'Ensure proper drainage',
      ],
    },
    'pests': {
      causes: ['aphids', 'spider mites', 'whiteflies', 'caterpillars'],
      solutions: [
        'Identify specific pest for targeted treatment',
        'Use insecticidal soap for soft-bodied insects',
        'Introduce beneficial insects (ladybugs, lacewings)',
        'Remove affected leaves and dispose properly',
      ],
      prevention: [
        'Practice companion planting',
        'Keep garden clean and debris-free',
        'Monitor plants regularly',
        'Use row covers for vulnerable plants',
      ],
    },
  },
  seasons: {
    spring: {
      tasks: ['Start seeds indoors', 'Prepare garden beds', 'Plant cool-season crops', 'Apply compost'],
      tips: [
        'Wait until after last frost to plant tender crops',
        'Test soil pH and amend as needed',
        'Start hardening off seedlings',
        'Install supports for climbing plants',
      ],
    },
    summer: {
      tasks: ['Water regularly', 'Monitor for pests', 'Harvest regularly', 'Provide shade'],
      tips: [
        'Water deeply but less frequently',
        'Mulch to conserve moisture',
        'Harvest in morning for best flavor',
        'Watch for heat stress signs',
      ],
    },
    fall: {
      tasks: ['Plant fall crops', 'Clean up garden', 'Apply mulch', 'Plan for next year'],
      tips: [
        'Plant garlic and onions for next year',
        'Clean up debris to prevent pests',
        'Take notes on what worked well',
        'Cover crops to improve soil',
      ],
    },
    winter: {
      tasks: ['Plan garden layout', 'Order seeds', 'Maintain tools', 'Protect perennials'],
      tips: [
        'Review last year\'s garden journal',
        'Start planning crop rotation',
        'Clean and sharpen tools',
        'Protect tender plants from frost',
      ],
    },
  },
  plants: {
    tomatoes: {
      care: 'Full sun, consistent watering, support with cages or stakes',
      common_issues: 'Blossom end rot (calcium deficiency), cracking, hornworms',
      harvesting: 'When fully colored and slightly firm',
      companions: ['basil', 'marigolds', 'carrots'],
      avoid: ['cabbage', 'fennel'],
    },
    lettuce: {
      care: 'Cool weather, partial shade in heat, consistent moisture',
      common_issues: 'Bolting in heat, aphids, slugs',
      harvesting: 'Outer leaves first, or entire head',
      companions: ['carrots', 'radishes', 'strawberries'],
      avoid: ['cabbage family'],
    },
    peppers: {
      care: 'Full sun, warm soil, consistent watering',
      common_issues: 'Blossom drop, aphids, sunscald',
      harvesting: 'When fully colored and firm',
      companions: ['basil', 'onions', 'spinach'],
      avoid: ['fennel', 'beans'],
    },
  },
};

export class AIGardenAssistant {
  private conversationHistory: ChatMessage[] = [];
  private context: ConversationContext;

  constructor() {
    this.context = {
      userLevel: 'beginner',
      currentSeason: 'spring',
      hardinessZone: '7a',
      gardenSize: 'medium',
      activePlants: [],
      recentTopics: [],
    };
  }

  async initializeContext(): Promise<void> {
    try {
      const [stats, location] = await Promise.all([
        getGardenStats(),
        getCurrentLocation(),
      ]);

      this.context = {
        ...this.context,
        currentSeason: stats.currentSeason,
        hardinessZone: location?.hardinessZone || '7a',
        gardenSize: 'medium', // Would come from user profile
        activePlants: [], // Would come from garden data
      };
    } catch (error) {
      console.error('Failed to initialize AI context:', error);
    }
  }

  async processMessage(userMessage: string): Promise<ChatMessage> {
    const message: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      text: userMessage,
      sender: 'user',
      timestamp: new Date().toISOString(),
      type: 'text',
    };

    this.conversationHistory.push(message);

    // Update recent topics
    this.updateRecentTopics(userMessage);

    // Generate response
    const response = await this.generateResponse(userMessage);
    this.conversationHistory.push(response);

    return response;
  }

  private updateRecentTopics(message: string): void {
    const topics = this.extractTopics(message);
    this.context.recentTopics = [...new Set([...this.context.recentTopics, ...topics])].slice(-5);
  }

  private extractTopics(message: string): string[] {
    const topics: string[] = [];
    const lowerMessage = message.toLowerCase();

    // Check for problem keywords
    Object.keys(GARDEN_KNOWLEDGE_BASE.problems).forEach(problem => {
      if (lowerMessage.includes(problem)) {
        topics.push(problem);
      }
    });

    // Check for plant names
    Object.keys(GARDEN_KNOWLEDGE_BASE.plants).forEach(plant => {
      if (lowerMessage.includes(plant)) {
        topics.push(plant);
      }
    });

    // Check for seasonal keywords
    Object.keys(GARDEN_KNOWLEDGE_BASE.seasons).forEach(season => {
      if (lowerMessage.includes(season)) {
        topics.push(season);
      }
    });

    // Check for action keywords
    const actions = ['water', 'plant', 'harvest', 'fertilize', 'prune', 'pest', 'disease'];
    actions.forEach(action => {
      if (lowerMessage.includes(action)) {
        topics.push(action);
      }
    });

    return topics;
  }

  private async generateResponse(userMessage: string): Promise<ChatMessage> {
    const lowerMessage = userMessage.toLowerCase();

    // Check for greetings — always use local response for speed
    if (this.isGreeting(lowerMessage)) {
      return this.createGreetingResponse();
    }

    // Try OpenAI first if available
    if (FEATURES.USE_OPENAI && API_KEYS.OPENAI) {
      try {
        const aiResponse = await this.callOpenAI(userMessage);
        if (aiResponse) return aiResponse;
      } catch (error) {
        console.warn('OpenAI call failed, falling back to local:', error);
      }
    }

    // Fallback to local knowledge base
    return this.generateLocalResponse(lowerMessage);
  }

  private async callOpenAI(userMessage: string): Promise<ChatMessage | null> {
    const systemPrompt = `You are Li'l PeaPod, a friendly AI gardening assistant in the Paxton and Li'l Pea's Garden app.
You are an expert on plant care, pest control, composting, seasonal planting, companion planting, and sustainable gardening.

User context:
- Hardiness Zone: ${this.context.hardinessZone}
- Current Season: ${this.context.currentSeason}
- Experience Level: ${this.context.userLevel}
${this.context.currentWeather ? `- Weather: ${this.context.currentWeather.condition}, ${this.context.currentWeather.temperature}°F` : ''}
${this.context.recentTopics.length > 0 ? `- Recent topics: ${this.context.recentTopics.join(', ')}` : ''}

Rules:
- Keep responses concise (3-5 sentences max)
- Be warm, encouraging, and practical
- Use emoji sparingly for visual appeal
- When relevant, mention the user's zone or season
- Offer specific, actionable advice
- If asked about something outside gardening, gently redirect to garden topics`;

    // Build conversation history for context (last 8 messages)
    const historyMessages = this.conversationHistory
      .slice(-8)
      .map(msg => ({
        role: msg.sender === 'user' ? 'user' as const : 'assistant' as const,
        content: msg.text,
      }));

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...historyMessages,
      { role: 'user' as const, content: userMessage },
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEYS.OPENAI}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages,
        max_tokens: 250,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      console.warn('OpenAI API error:', response.status);
      return null;
    }

    const data = await response.json();
    const aiText = data.choices?.[0]?.message?.content?.trim();

    if (!aiText) return null;

    return {
      id: `response_${Date.now()}`,
      text: aiText,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'text',
      actions: this.suggestActions(userMessage),
    };
  }

  private suggestActions(userMessage: string): ChatAction[] {
    const lower = userMessage.toLowerCase();
    const actions: ChatAction[] = [];

    if (lower.includes('water')) {
      actions.push({ type: 'create_reminder', label: 'Set Watering Reminder' });
    }
    if (lower.includes('plant') || lower.includes('grow')) {
      actions.push({ type: 'navigate', label: 'Open Garden Planner', data: { screen: 'garden' } });
    }
    if (lower.includes('companion') || lower.includes('pair')) {
      actions.push({ type: 'navigate', label: 'Companion Planting Guide', data: { screen: 'companion-planting' } });
    }
    if (lower.includes('season') || lower.includes('when')) {
      actions.push({ type: 'navigate', label: 'Seasonal Guide', data: { screen: 'seasonal' } });
    }
    if (lower.includes('pest') || lower.includes('bug') || lower.includes('disease')) {
      actions.push({ type: 'learn_more', label: 'Learn about organic pest control' });
    }

    return actions.slice(0, 3); // Max 3 action buttons
  }

  private generateLocalResponse(lowerMessage: string): ChatMessage {
    // Check for specific problems
    for (const [problem, data] of Object.entries(GARDEN_KNOWLEDGE_BASE.problems)) {
      if (lowerMessage.includes(problem)) {
        return this.createProblemResponse(problem, data);
      }
    }

    // Check for plant-specific questions
    for (const [plant, data] of Object.entries(GARDEN_KNOWLEDGE_BASE.plants)) {
      if (lowerMessage.includes(plant)) {
        return this.createPlantResponse(plant, data);
      }
    }

    // Check for seasonal advice
    for (const [season, data] of Object.entries(GARDEN_KNOWLEDGE_BASE.seasons)) {
      if (lowerMessage.includes(season)) {
        return this.createSeasonResponse(season, data);
      }
    }

    if (lowerMessage.includes('water') || lowerMessage.includes('watering')) {
      return this.createWateringAdvice();
    }
    if (lowerMessage.includes('fertilize') || lowerMessage.includes('feed')) {
      return this.createFertilizingAdvice();
    }
    if (lowerMessage.includes('plant') || lowerMessage.includes('planting')) {
      return this.createPlantingAdvice();
    }
    if (lowerMessage.includes('harvest')) {
      return this.createHarvestingAdvice();
    }

    return this.createGeneralAdvice();
  }

  private isGreeting(message: string): boolean {
    const greetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'help'];
    return greetings.some(greeting => message.includes(greeting));
  }

  private createGreetingResponse(): ChatMessage {
    const season = this.context.currentSeason;
    const seasonEmoji = {
      spring: '🌸',
      summer: '☀️',
      fall: '🍂',
      winter: '❄️',
    }[season] || '🌱';

    return {
      id: `response_${Date.now()}`,
      text: `${seasonEmoji} Hello! I'm your AI Garden Assistant. I can help you with plant care advice, problem solving, seasonal tips, and garden planning. What would you like to know about your garden today?`,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'text',
      actions: [
        { type: 'learn_more', label: 'Seasonal Tips', data: { season } },
        { type: 'create_reminder', label: 'Set Watering Reminder' },
        { type: 'navigate', label: 'View Garden Stats', data: { screen: 'enhanced-reminders' } },
      ],
    };
  }

  private createProblemResponse(problem: string, data: any): ChatMessage {
    const response = `🔍 **${problem.charAt(0).toUpperCase() + problem.slice(1)} Issues**

**Common Causes:**
${data.causes.map((cause: string) => `• ${cause}`).join('\n')}

**Solutions:**
${data.solutions.slice(0, 3).map((solution: string) => `• ${solution}`).join('\n')}

**Prevention:**
${data.prevention.slice(0, 2).map((prevention: string) => `• ${prevention}`).join('\n')}`;

    return {
      id: `response_${Date.now()}`,
      text: response,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'suggestion',
      context: ['problem-solving', problem],
      actions: [
        { type: 'navigate', label: 'View Companion Plants', data: { screen: 'companion-planting' } },
        { type: 'create_reminder', label: 'Set Care Reminder' },
      ],
    };
  }

  private createPlantResponse(plant: string, data: any): ChatMessage {
    const response = `🌱 **${plant.charAt(0).toUpperCase() + plant.slice(1)} Care Guide**

**Care Requirements:**
${data.care}

**Common Issues:**
${data.common_issues}

**Harvesting:**
${data.harvesting}

**Great Companions:**
${data.companions.join(', ')}

**Avoid Planting Near:**
${data.avoid.join(', ')}`;

    return {
      id: `response_${Date.now()}`,
      text: response,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'tip',
      context: ['plant-care', plant],
      actions: [
        { type: 'navigate', label: 'Companion Planting', data: { screen: 'companion-planting' } },
        { type: 'create_reminder', label: `Set ${plant} Reminder` },
      ],
    };
  }

  private createSeasonResponse(season: string, data: any): ChatMessage {
    const emoji = {
      spring: '🌸',
      summer: '☀️',
      fall: '🍂',
      winter: '❄️',
    }[season] || '🌱';

    const response = `${emoji} **${season.charAt(0).toUpperCase() + season.slice(1)} Gardening**

**Key Tasks:**
${data.tasks.slice(0, 4).map((task: string) => `• ${task}`).join('\n')}

**Pro Tips:**
${data.tips.slice(0, 3).map((tip: string) => `• ${tip}`).join('\n')}`;

    return {
      id: `response_${Date.now()}`,
      text: response,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'tip',
      context: ['seasonal', season],
      actions: [
        { type: 'navigate', label: 'Seasonal Guide', data: { screen: 'seasonal' } },
        { type: 'create_reminder', label: 'Set Seasonal Reminder' },
      ],
    };
  }

  private createWateringAdvice(): ChatMessage {
    const response = `💧 **Watering Wisdom**

**Best Practices:**
• Water deeply but infrequently (1-2 inches per week)
• Water in the morning to reduce evaporation
• Check soil moisture before watering
• Adjust based on weather and season

**Signs of Overwatering:**
• Yellowing leaves
• Wilting despite wet soil
• Mold or fungus growth

**Signs of Underwatering:**
• Dry, crispy leaf edges
• Wilting that recovers at night
• Stunted growth

**Zone ${this.context.hardinessZone} Tips:**
• Water more during hot, dry spells
• Reduce watering during rainy periods
• Mulch to retain moisture`;

    return {
      id: `response_${Date.now()}`,
      text: response,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'tip',
      context: ['watering', 'care'],
      actions: [
        { type: 'create_reminder', label: 'Set Watering Schedule' },
        { type: 'navigate', label: 'Smart Reminders', data: { screen: 'enhanced-reminders' } },
      ],
    };
  }

  private createFertilizingAdvice(): ChatMessage {
    const response = `🌿 **Fertilizing Fundamentals**

**When to Fertilize:**
• At planting time (starter fertilizer)
• During active growth (every 4-6 weeks)
• Before flowering (bloom booster)
• Mid-season for heavy feeders

**Types of Fertilizer:**
• **Balanced (10-10-10)**: All-purpose feeding
• **High Nitrogen**: For leafy growth
• **High Phosphorus**: For flowers and fruits
• **Organic Options**: Compost, manure, fish emulsion

**Application Tips:**
• Water before fertilizing
• Follow package directions exactly
• Avoid getting fertilizer on leaves
• Stop fertilizing 6 weeks before first frost`;

    return {
      id: `response_${Date.now()}`,
      text: response,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'tip',
      context: ['fertilizing', 'care'],
      actions: [
        { type: 'create_reminder', label: 'Set Fertilizing Schedule' },
        { type: 'navigate', label: 'Planting Calendar', data: { screen: 'planting-calendar' } },
      ],
    };
  }

  private createPlantingAdvice(): ChatMessage {
    const season = this.context.currentSeason;
    const response = `🌱 **Planting Guidance for ${this.context.hardinessZone}**

**Current Season: ${season}**

**Good to Plant Now:**
${this.getSeasonalPlants(season).slice(0, 5).map(plant => `• ${plant}`).join('\n')}

**Planting Tips:**
• Check your hardiness zone (${this.context.hardinessZone})
• Prepare soil with compost
• Space plants properly for air circulation
• Water after planting
• Mulch to retain moisture

**Success Factors:**
• Right plant, right place
• Proper soil preparation
• Consistent care
• Patience!`;

    return {
      id: `response_${Date.now()}`,
      text: response,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'suggestion',
      context: ['planting', 'planning'],
      actions: [
        { type: 'navigate', label: 'Seasonal Guide', data: { screen: 'seasonal' } },
        { type: 'navigate', label: 'Planting Calendar', data: { screen: 'planting-calendar' } },
      ],
    };
  }

  private createHarvestingAdvice(): ChatMessage {
    const response = `🌾 **Harvesting Happiness**

**When to Harvest:**
• **Vegetables**: At peak size/color
• **Leafy greens**: Before flowering
• **Herbs**: Morning, after dew dries
• **Root vegetables**: When tops start dying back

**Harvesting Techniques:**
• Use clean, sharp tools
• Harvest in morning for best flavor
• Don't harvest when plants are stressed
• Leave some foliage to continue growth

**Post-Harvest Care:**
• Clean produce gently
• Store properly (cool, dark place)
• Enjoy fresh or preserve
• Save seeds for next year

**Continuous Harvest:**
• Plant succession crops
• Harvest regularly to encourage production
• Note what worked best for next season`;

    return {
      id: `response_${Date.now()}`,
      text: response,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'tip',
      context: ['harvesting', 'care'],
      actions: [
        { type: 'navigate', label: 'Photo Progress', data: { screen: 'photo-comparison' } },
        { type: 'create_reminder', label: 'Set Harvest Reminder' },
      ],
    };
  }

  private createGeneralAdvice(): ChatMessage {
    const response = `🌿 **General Garden Wisdom**

I can help you with:
• **Plant care** - Watering, fertilizing, pruning
• **Problem solving** - Pests, diseases, nutrient issues
• **Seasonal advice** - What to do each season
• **Plant selection** - What grows well in your area
• **Companion planting** - Plants that help each other
• **Garden planning** - Layout and crop rotation

**Quick Tips for Zone ${this.context.hardinessZone}:**
• Know your last frost date
• Choose plants suited to your zone
• Observe your garden daily
• Keep a garden journal
• Start small and learn as you grow

What specific aspect of gardening would you like help with?`;

    return {
      id: `response_${Date.now()}`,
      text: response,
      sender: 'assistant',
      timestamp: new Date().toISOString(),
      type: 'text',
      actions: [
        { type: 'navigate', label: 'Seasonal Guide', data: { screen: 'seasonal' } },
        { type: 'navigate', label: 'Companion Planting', data: { screen: 'companion-planting' } },
        { type: 'navigate', label: 'Smart Reminders', data: { screen: 'enhanced-reminders' } },
      ],
    };
  }

  private getSeasonalPlants(season: string): string[] {
    const seasonalPlants = {
      spring: ['lettuce', 'spinach', 'peas', 'radishes', 'carrots', 'broccoli'],
      summer: ['tomatoes', 'peppers', 'cucumbers', 'squash', 'beans', 'corn'],
      fall: ['kale', 'spinach', 'radishes', 'garlic', 'onions', 'brussels sprouts'],
      winter: ['garlic', 'onions', 'cover crops', 'planning for spring'],
    };
    return seasonalPlants[season as keyof typeof seasonalPlants] || seasonalPlants.spring;
  }

  getConversationHistory(): ChatMessage[] {
    return this.conversationHistory;
  }

  clearConversation(): void {
    this.conversationHistory = [];
  }

  getContext(): ConversationContext {
    return { ...this.context };
  }
}

export const aiGardenAssistant = new AIGardenAssistant();
