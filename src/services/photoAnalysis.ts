import { API_KEYS } from '../config/apiKeys';

export interface PhotoAnalysisResult {
  description: string;
  plants: string[];
  health: 'healthy' | 'needsAttention' | 'unhealthy' | 'unknown';
  issues: string[];
  recommendations: string[];
  growingStage?: string;
  confidence: number;
}

const systemPrompt = `You are an expert gardening AI assistant analyzing garden photos. 

Provide a detailed analysis including:
1. A brief description of what you see
2. Identification of plants visible (common names)
3. Overall health assessment (healthy/needsAttention/unhealthy/unknown)
4. Any visible issues (pests, diseases, nutrient deficiencies, etc.)
5. Specific recommendations for care or improvement
6. Growing stage if applicable (seedling, vegetative, flowering, fruiting, etc.)

Respond in JSON format:
{
  "description": "string",
  "plants": ["string"],
  "health": "healthy|needsAttention|unhealthy|unknown",
  "issues": ["string"],
  "recommendations": ["string"],
  "growingStage": "string or null",
  "confidence": 0-100
}`;

export async function analyzeGardenPhoto(
  base64Image: string
): Promise<PhotoAnalysisResult | null> {
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEYS.OPENAI}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Analyze this garden photo and provide insights.' },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        max_tokens: 1500,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Photo analysis API error:', error);
      return null;
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      console.error('No content in analysis response');
      return null;
    }

    return JSON.parse(content) as PhotoAnalysisResult;
  } catch (error) {
    console.error('Error analyzing garden photo:', error);
    return null;
  }
}

export function getHealthEmoji(health: PhotoAnalysisResult['health']): string {
  switch (health) {
    case 'healthy':
      return '🌱';
    case 'needsAttention':
      return '⚠️';
    case 'unhealthy':
      return '🚨';
    default:
      return '❓';
  }
}

export function getHealthLabel(health: PhotoAnalysisResult['health']): string {
  switch (health) {
    case 'healthy':
      return 'Healthy';
    case 'needsAttention':
      return 'Needs Attention';
    case 'unhealthy':
      return 'Unhealthy';
    default:
      return 'Unknown';
  }
}

export function getHealthColor(health: PhotoAnalysisResult['health']): string {
  switch (health) {
    case 'healthy':
      return '#7ED321';
    case 'needsAttention':
      return '#F5A623';
    case 'unhealthy':
      return '#D0021B';
    default:
      return '#999999';
  }
}
