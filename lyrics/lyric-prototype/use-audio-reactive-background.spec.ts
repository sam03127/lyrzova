import { describe, expect, it } from 'vitest';
import { getAudioLevel, getBassSpectralFlux, getBeatIntensity, smoothAudioLevel } from './use-audio-reactive-background.js';

describe('audio-reactive background signal', () => {
  it('ignores silence and empty samples', () => {
    expect(getAudioLevel(new Uint8Array())).toBe(0);
    expect(getAudioLevel(new Uint8Array(64).fill(128))).toBe(0);
  });

  it('responds more strongly to louder samples', () => {
    const quiet = getAudioLevel(new Uint8Array(64).fill(132));
    const loud = getAudioLevel(new Uint8Array(64).fill(180));

    expect(loud).toBeGreaterThan(quiet);
  });

  it('smooths the signal instead of jumping to the target', () => {
    expect(smoothAudioLevel(0, 1)).toBeCloseTo(0.18);
    expect(smoothAudioLevel(0.5, 0)).toBeCloseTo(0.4775);
  });

  it('detects rising bass energy without reacting to higher frequencies', () => {
    const previous = new Uint8Array(16).fill(10);
    const current = new Uint8Array(16).fill(10);
    current[2] = 80;
    current[12] = 255;

    expect(getBassSpectralFlux(current, previous)).toBeCloseTo(8.75);
    expect(getBassSpectralFlux(previous, current)).toBe(0);
  });

  it('detects a bass onset but ignores high-frequency-only changes', () => {
    const previous = new Uint8Array(16).fill(10);
    const bassHit = new Uint8Array(previous);
    bassHit[2] = 80;
    const trebleHit = new Uint8Array(previous);
    trebleHit[12] = 255;

    expect(getBeatIntensity(bassHit, previous)).toBeGreaterThan(0.13);
    expect(getBeatIntensity(trebleHit, previous)).toBe(0);
    expect(getBeatIntensity(previous, previous)).toBe(0);
  });
});
