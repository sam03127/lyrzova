import { describe, expect, it } from 'vitest';
import { getLyricEmojis } from './lyricEmoji.js';

describe('getLyricEmojis', () => {
  it('selects symbols from words in the lyric', () => {
    expect(getLyricEmojis('I still love you')).toEqual(['❤️', '💗']);
    expect(getLyricEmojis('Stars glow in the night sky')).toEqual(['⭐', '🌟']);
  });

  it('does not add symbols to unrelated lyrics or punctuation', () => {
    expect(getLyricEmojis('The quiet road is empty!')).toEqual([]);
  });

  it('respects the requested maximum and ignores invalid input', () => {
    expect(getLyricEmojis('I love the night', 1)).toEqual(['❤️']);
    expect(getLyricEmojis('', 2)).toEqual([]);
  });
});
