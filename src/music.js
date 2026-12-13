// Chooses what kind of music fits the current scene and time of day.
import { isNightTheme } from './pixelHelpers.js';

export const VIBES = {
  calm: { label: 'Calm', query: 'calm acoustic chill' },
  focused: { label: 'Focus', query: 'deep focus instrumental' },
  energetic: { label: 'Energetic', query: 'upbeat energetic' },
  cozy: { label: 'Cozy', query: 'cozy acoustic' },
  dreamy: { label: 'Dreamy', query: 'dreamy ambient chill' },
  melancholic: { label: 'Melancholic', query: 'melancholic indie' },
  playful: { label: 'Playful', query: 'happy feel good' },
  rainy: { label: 'Rainy', query: 'rainy day jazz lofi' },
  cafe: { label: 'Café', query: 'coffee shop jazz' },
  party: { label: 'Party', query: 'party hits' },
  city: { label: 'City', query: 'city night synthwave' }
};

export const TIMES = {
  morning: { label: 'Morning', words: 'morning' },
  afternoon: { label: 'Afternoon', words: 'afternoon' },
  evening: { label: 'Evening', words: 'evening' },
  night: { label: 'Night', words: 'late night' }
};

const CAFE_SCENES = new Set(['cafeInterior', 'cafe', 'diner', 'ramen', 'library']);
const PARTY_SCENES = new Set(['stadiumInterior', 'fairExtra', 'disneyInterior', 'fairground', 'themepark', 'boardwalk', 'arcade']);
const CITY_SCENES = new Set(['city', 'cityScene', 'subway', 'cybergrid', 'station']);

export function timeOfDay(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 22) return 'evening';
  return 'night';
}

export function vibeFor(theme) {
  if (!theme) return 'calm';
  if (theme.fx === 'rain') return 'rainy';
  if (CAFE_SCENES.has(theme.scene) || theme.category === 'cafes') return 'cafe';
  if (PARTY_SCENES.has(theme.scene) || theme.category === 'stadiums' || theme.category === 'fairs') return 'party';
  if (CITY_SCENES.has(theme.scene) || theme.category === 'cities') return 'city';
  if (theme.category === 'rooms') return 'cozy';
  if (VIBES[theme.mood]) return theme.mood;
  return isNightTheme(theme) ? 'dreamy' : 'calm';
}

export function musicQuery(vibe, time) {
  return `${TIMES[time].words} ${VIBES[vibe].query}`;
}
