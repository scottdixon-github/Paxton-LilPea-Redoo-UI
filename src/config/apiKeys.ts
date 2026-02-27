// API Configuration
// Add your API keys here to enable live data features

export const API_KEYS = {
  // Perenual Plant API - Get your free key at: https://perenual.com/docs/api
  // Free tier: 300 requests/day
  PERENUAL: process.env.EXPO_PUBLIC_PERENUAL_API_KEY ?? '',
  
  // OpenAI API - Get your key at: https://platform.openai.com/api-keys
  // Note: This is a paid API with usage-based pricing
  OPENAI: process.env.EXPO_PUBLIC_OPENAI_API_KEY ?? '',
};

// Feature flags - set to false to use fallback responses instead of API calls
export const FEATURES = {
  USE_LIVE_PLANT_DATA: Boolean(API_KEYS.PERENUAL), // Enable when you have a Perenual API key
  USE_OPENAI: Boolean(API_KEYS.OPENAI), // Enable when you have an OpenAI API key
};

// Instructions:
// 1. Sign up for a free Perenual API key at https://perenual.com/docs/api
// 2. (Optional) Get an OpenAI API key at https://platform.openai.com/api-keys
// 3. Replace the placeholder keys above with your actual keys
// 4. Set the feature flags to true to enable live data
// 5. The app will use intelligent fallback responses if APIs are unavailable
