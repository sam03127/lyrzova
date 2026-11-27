const ICONS: Record<string, string> = {
  neon: '✨',
  rivers: '🏞️',
  night: '🌙',
  midnight: '🌙',
  golden: '🌟',
  gold: '🪙',
  light: '💡',
  streetlamps: '🏮',
  hum: '🎼',
  song: '🎶',
  sky: '☁️',
  sings: '🎤',
  sing: '🎤',
  hold: '🤝',
  moment: '⏳',
  burn: '🔥',
  fire: '🔥',
  heartbeat: '❤️',
  love: '❤️',
  dancing: '💃',
  falling: '🍂',
  rain: '🌧️',
  stars: '⭐',
  lane: '🛤️',
  sea: '🌊',
  wave: '🌊',
  dream: '💭',
  silver: '🪩',
  sound: '🔊',
  lift: '🎈',
  ground: '🌍',
  sun: '☀️',
  rise: '🌅',
  city: '🏙️',
  road: '🛣️',
  echoes: '📣',
  music: '🎵',
  word: '💬',
  spark: '⚡',
};

/**
 * Look up an icon for a lyric word.
 * @param word - the sung word, punctuation allowed
 * @returns an emoji, or undefined when the word has no icon
 */
export function iconFor(word: string): string | undefined {
  return ICONS[word.toLowerCase().replace(/[^a-z]/g, '')];
}
