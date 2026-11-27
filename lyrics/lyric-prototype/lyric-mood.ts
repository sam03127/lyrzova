export type LyricMood = 'fire' | 'water' | 'love' | 'night' | 'nature' | 'city' | 'dance' | 'ambient';
export interface MoodPalette {
  lyric: string;
  highlight: string;
  secondary: string;
}

const MOOD_PALETTES: Record<LyricMood, MoodPalette> = {
  fire: { lyric: '#fff0e2', highlight: '#f0a777', secondary: '#bd8d76' },
  water: { lyric: '#eef7ff', highlight: '#85c7ed', secondary: '#83aabd' },
  love: { lyric: '#fff0f2', highlight: '#e7a7b3', secondary: '#bd8c9a' },
  night: { lyric: '#f0efff', highlight: '#b0a8e8', secondary: '#928caf' },
  nature: { lyric: '#f0f7e9', highlight: '#a8c987', secondary: '#99ad83' },
  city: { lyric: '#eff6ff', highlight: '#8bb6e8', secondary: '#8fa4bf' },
  dance: { lyric: '#fff4e8', highlight: '#e6bf78', secondary: '#bfa87e' },
  ambient: { lyric: '#f1f3f6', highlight: '#bcc8d6', secondary: '#a2aab5' },
};

const MOOD_WORDS: Record<LyricMood, Set<string>> = {
  fire: new Set(['fire', 'fires', 'flame', 'flames', 'burn', 'burns', 'burned', 'burning', 'blaze', 'blazing', 'ash', 'smoke']),
  water: new Set(['water', 'rain', 'raining', 'ocean', 'sea', 'seas', 'wave', 'waves', 'river', 'tears', 'drown', 'tide', 'storm']),
  love: new Set(['love', 'loved', 'loving', 'heart', 'hearts', 'kiss', 'kisses', 'baby', 'darling', 'forever']),
  night: new Set(['night', 'nights', 'star', 'stars', 'moon', 'dark', 'midnight', 'dream', 'dreams', 'sky']),
  nature: new Set(['flower', 'flowers', 'bloom', 'blooming', 'garden', 'tree', 'trees', 'leaf', 'leaves', 'wind', 'grass', 'earth']),
  city: new Set(['city', 'cities', 'street', 'streets', 'neon', 'highway', 'traffic', 'downtown']),
  dance: new Set(['dance', 'danced', 'dancing', 'rhythm', 'beat', 'music', 'party', 'move', 'moving']),
  ambient: new Set(),
};

const MOOD_ORDER: LyricMood[] = ['fire', 'water', 'love', 'night', 'nature', 'city', 'dance'];

/** Choose a subtle scene treatment from imagery in the currently sung lyric line. */
export function getLyricMood(line: string): LyricMood {
  const words = new Set(line.toLowerCase().match(/[a-z]+/g) ?? []);
  return MOOD_ORDER.find((mood) => [...words].some((word) => MOOD_WORDS[mood].has(word))) ?? 'ambient';
}

/** Return the restrained lyric/UI colors associated with an inferred mood. */
export function getMoodPalette(mood: LyricMood): MoodPalette {
  return MOOD_PALETTES[mood];
}
