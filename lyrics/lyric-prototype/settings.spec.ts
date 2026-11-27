import { describe, expect, it } from 'vitest';
import { LYRIC_FONT_OPTIONS, PROMO_FONT_OPTIONS, getFontPalette, getStanzaFont } from './settings.js';

describe('adaptive lyric typography', () => {
  it('cycles through every available font, starting with the selected font', () => {
    const startFont = 'midate';
    const fonts = Array.from(
      { length: LYRIC_FONT_OPTIONS.length },
      (_, stanzaIndex) => getStanzaFont(startFont, stanzaIndex).id,
    );

    expect(fonts[0]).toBe(startFont);
    expect(new Set(fonts)).toEqual(new Set(LYRIC_FONT_OPTIONS.map((font) => font.id)));
    expect(getStanzaFont(startFont, LYRIC_FONT_OPTIONS.length).id).toBe(startFont);
  });

  it('assigns a visibly distinct color palette to each font', () => {
    const palettes = LYRIC_FONT_OPTIONS.map((font) => getFontPalette(font.id));

    expect(new Set(palettes.map((palette) => palette.lyric)).size).toBe(LYRIC_FONT_OPTIONS.length);
    expect(new Set(palettes.map((palette) => palette.highlight)).size).toBe(LYRIC_FONT_OPTIONS.length);
    expect(new Set(palettes.map((palette) => palette.secondary)).size).toBe(LYRIC_FONT_OPTIONS.length);
  });

  it('keeps removed typefaces out of lyric rotation without removing Promo Studio choices', () => {
    const removedIds = [
      'sans', 'cinematic', 'geometric', 'editorial', 'serif', 'mono', 'rounded', 'display',
      'elegant', 'hand', 'instrument-serif', 'sf-pro', 'sf-rounded', 'condensed-pro',
      'modern-serif', 'luxury-sans',
    ];

    const lyricFontIds = new Set(LYRIC_FONT_OPTIONS.map((font) => font.id));
    for (const id of removedIds) {
      expect(lyricFontIds.has(id)).toBe(false);
    }
    expect(PROMO_FONT_OPTIONS.map((font) => font.id)).toEqual(expect.arrayContaining(removedIds));
  });
});
