import { describe, expect, it } from 'vitest';
import { getLyricMood } from './lyric-mood.js';

describe('getLyricMood', () => {
  it('recognizes imagery in the current lyric line', () => {
    expect(getLyricMood('We dance beneath the neon lights')).toBe('city');
    expect(getLyricMood('Your love is burning like a flame')).toBe('fire');
  });

  it('uses an ambient scene when no imagery matches', () => {
    expect(getLyricMood('I will remember what you said')).toBe('ambient');
  });
});
