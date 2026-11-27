import type { CSSProperties } from 'react';
import type { LyricTrack } from './lyric-types.js';
import type { Settings } from './settings.js';
import s from './app.module.css';

const FALLBACK_COLORS: [string, string] = ['#55aaff', '#9b7aff'];

export function getEdgeLightColors(
  settings: Settings,
  trackPalette: LyricTrack['palette'] | null,
  coverPalette: LyricTrack['palette'] | null,
  moodPalette?: LyricTrack['palette'] | null,
): [string, string] {
  if (settings.moodSync && moodPalette) {
    return [moodPalette[1], settings.edgeLightColorCount === 1 ? moodPalette[1] : moodPalette[2]];
  }
  if (settings.edgeLightColorSource === 'custom') {
    return [
      settings.edgeLightColorOne,
      settings.edgeLightColorCount === 1 ? settings.edgeLightColorOne : settings.edgeLightColorTwo,
    ];
  }

  const palette = coverPalette ?? trackPalette;
  if (!palette) return FALLBACK_COLORS;
  return [palette[1], settings.edgeLightColorCount === 1 ? palette[1] : palette[2]];
}

export interface EdgeLightProps {
  settings: Settings;
  trackPalette: LyricTrack['palette'] | null;
  coverPalette: LyricTrack['palette'] | null;
  moodPalette?: LyricTrack['palette'] | null;
}

/** Click-through glow confined to the browser viewport edges. */
export function EdgeLight({ settings, trackPalette, coverPalette, moodPalette = null }: EdgeLightProps) {
  if (settings.edgeLightMode === 'off') return null;

  const [colorOne, colorTwo] = getEdgeLightColors(settings, trackPalette, coverPalette, moodPalette);
  const style = {
    ['--edge-light-color-one' as string]: colorOne,
    ['--edge-light-color-two' as string]: colorTwo,
    ['--edge-light-thickness' as string]: `${settings.edgeLightThickness}px`,
    ['--edge-light-glow' as string]: `${settings.edgeLightGlow}px`,
  } as CSSProperties;

  return (
    <div
      className={s.edgeLight}
      data-mode={settings.edgeLightMode}
      data-style={settings.edgeLightStyle}
      data-audio-background=""
      style={style}
      aria-hidden="true"
    />
  );
}
