import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from './settings.js';
import { getEdgeLightColors } from './edge-light.js';
import type { LyricTrack } from './lyric-types.js';

const trackPalette: LyricTrack['palette'] = ['#eeeeee', '#3366aa', '#bb5533'];
const coverPalette: LyricTrack['palette'] = ['#eeeeee', '#22aa88', '#cc8844'];

describe('getEdgeLightColors', () => {
  it('uses the two artwork accents and reduces to one when requested', () => {
    expect(getEdgeLightColors(DEFAULT_SETTINGS, trackPalette, coverPalette)).toEqual(['#22aa88', '#cc8844']);
    expect(getEdgeLightColors(
      { ...DEFAULT_SETTINGS, edgeLightColorCount: 1 },
      trackPalette,
      coverPalette,
    )).toEqual(['#22aa88', '#22aa88']);
  });

  it('uses custom colors when selected', () => {
    expect(getEdgeLightColors({
      ...DEFAULT_SETTINGS,
      edgeLightColorSource: 'custom',
      edgeLightColorOne: '#123456',
      edgeLightColorTwo: '#abcdef',
    }, trackPalette, coverPalette)).toEqual(['#123456', '#abcdef']);
  });

  it('switches to the active lyric mood palette when mood sync is enabled', () => {
    const moodPalette: LyricTrack['palette'] = ['#eef7ff', '#85c7ed', '#83aabd'];
    expect(getEdgeLightColors({
      ...DEFAULT_SETTINGS,
      moodSync: true,
      edgeLightColorSource: 'custom',
    }, trackPalette, coverPalette, moodPalette)).toEqual(['#85c7ed', '#83aabd']);
  });
});
