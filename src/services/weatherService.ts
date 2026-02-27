import { getCurrentLocation, LocationData } from './locationService';

export type WeatherCondition = 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'partly-cloudy';

export type WeatherData = {
  temperature: number;
  feelsLike: number;
  condition: WeatherCondition;
  description: string;
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  location: string;
  lastUpdated: Date;
};

export type ForecastDay = {
  date: string;
  high: number;
  low: number;
  condition: WeatherCondition;
  precipChance: number;
};

// Using Open-Meteo API (free, no API key required)
const WEATHER_API_BASE = 'https://api.open-meteo.com/v1';

async function fetchCurrentWeatherForCoords(
  latitude: number,
  longitude: number
): Promise<any> {
  const response = await fetch(
    `${WEATHER_API_BASE}/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto`
  );

  if (!response.ok) {
    throw new Error('Weather API request failed');
  }

  return response.json();
}

async function fetchForecastForCoords(
  latitude: number,
  longitude: number,
  days: number
): Promise<any> {
  const response = await fetch(
    `${WEATHER_API_BASE}/forecast?latitude=${latitude}&longitude=${longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=fahrenheit&timezone=auto&forecast_days=${days}`
  );

  if (!response.ok) {
    throw new Error('Forecast API request failed');
  }

  return response.json();
}

export async function getCurrentWeatherForLocation(location: LocationData): Promise<WeatherData | null> {
  try {
    const { latitude, longitude } = location;
    const data = await fetchCurrentWeatherForCoords(latitude, longitude);
    const current = data.current;

    const locationString = location.city && location.region
      ? `${location.city}, ${location.region}`
      : location.region || location.country || 'Unknown';

    return {
      temperature: Math.round(current.temperature_2m),
      feelsLike: Math.round(current.apparent_temperature),
      condition: mapWeatherCode(current.weather_code),
      description: getWeatherDescription(current.weather_code),
      humidity: current.relative_humidity_2m,
      windSpeed: Math.round(current.wind_speed_10m),
      uvIndex: current.uv_index || 0,
      location: locationString,
      lastUpdated: new Date(),
    };
  } catch (error) {
    console.error('Error fetching weather:', error);
    return null;
  }
}

export async function getWeatherForecastForLocation(
  location: LocationData,
  days: number = 7
): Promise<ForecastDay[]> {
  try {
    const { latitude, longitude } = location;
    const data = await fetchForecastForCoords(latitude, longitude, days);
    const daily = data.daily;

    return daily.time.map((date: string, index: number) => ({
      date,
      high: Math.round(daily.temperature_2m_max[index]),
      low: Math.round(daily.temperature_2m_min[index]),
      condition: mapWeatherCode(daily.weather_code[index]),
      precipChance: daily.precipitation_probability_max[index] || 0,
    }));
  } catch (error) {
    console.error('Error fetching forecast:', error);
    return [];
  }
}

export async function getCurrentWeather(): Promise<WeatherData | null> {
  try {
    const location = await getCurrentLocation();
    
    if (!location) {
      return null;
    }

    return getCurrentWeatherForLocation(location);
  } catch (error) {
    console.error('Error fetching weather:', error);
    return null;
  }
}

export async function getWeatherForecast(days: number = 7): Promise<ForecastDay[]> {
  try {
    const location = await getCurrentLocation();
    
    if (!location) {
      return [];
    }

    return getWeatherForecastForLocation(location, days);
  } catch (error) {
    console.error('Error fetching forecast:', error);
    return [];
  }
}

function mapWeatherCode(code: number): WeatherCondition {
  // WMO Weather interpretation codes
  if (code === 0) return 'sunny';
  if (code <= 3) return 'partly-cloudy';
  if (code <= 48) return 'cloudy';
  if (code <= 67) return 'rainy';
  if (code <= 77) return 'snowy';
  if (code <= 99) return 'rainy';
  return 'cloudy';
}

function getWeatherDescription(code: number): string {
  const descriptions: { [key: number]: string } = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
  };

  return descriptions[code] || 'Unknown';
}

export function getGardeningAdvice(weather: WeatherData): string {
  const { temperature, condition, uvIndex, windSpeed } = weather;

  const advice: string[] = [];

  // Temperature advice
  if (temperature < 32) {
    advice.push('⚠️ Frost warning! Protect tender plants with covers or bring them indoors.');
  } else if (temperature < 50) {
    advice.push('🌱 Good for cool-season crops like lettuce, spinach, and peas.');
  } else if (temperature > 85) {
    advice.push('☀️ Hot weather - water deeply in early morning. Provide shade for sensitive plants.');
  }

  // Condition advice
  if (condition === 'rainy') {
    advice.push('🌧️ Skip watering today. Good time for indoor tasks like seed starting.');
  } else if (condition === 'sunny' && temperature > 75) {
    advice.push('💧 Water plants thoroughly, especially containers and new transplants.');
  }

  // UV advice
  if (uvIndex > 7) {
    advice.push('🧴 High UV - wear sunscreen and a hat when gardening.');
  }

  // Wind advice
  if (windSpeed > 20) {
    advice.push('💨 Windy conditions - stake tall plants and delay spraying.');
  }

  return advice.length > 0 
    ? advice.join('\n\n') 
    : '🌿 Perfect gardening weather! Enjoy your time outdoors.';
}
