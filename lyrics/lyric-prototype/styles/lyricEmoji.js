import emojiMap from './emojiMap.json';

export function getLyricEmojis(lyric, max = 2) {
  if (!lyric || typeof lyric !== 'string') return [];
  const normalized = lyric.toLowerCase();
  const matches = [];

  for (const [keyword, emojis] of Object.entries(emojiMap)) {
    const pattern = new RegExp(`\\b${keyword}(?:s|ed|ing)?\\b`, 'i');
    if (pattern.test(normalized)) matches.push(...emojis);
  }

  return [...new Set(matches)].slice(0, Math.max(0, max));
}

export { emojiMap };
