import type { LyricWord } from '../lyric-types.js';

export type ThreeDPreset = 'roller' | 'slice' | 'orbit' | 'shockwave' | 'glass' | 'stack';

export interface ThreeDTransform {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  s: number;
  o: number;
}

export function getActiveWordIndex(words: LyricWord[], time: number): number {
  const active = words.findIndex((word) => time >= word.start && time < word.end);
  if (active >= 0) return active;

  const upcoming = words.findIndex((word) => time < word.start);
  return upcoming >= 0 ? upcoming : words.length - 1;
}

export function getThreeDTarget(
  preset: ThreeDPreset,
  index: number,
  count: number,
  activeIndex: number,
  finalX: number,
  fitScale: number,
  entered: boolean,
): ThreeDTransform {
  if (preset === 'roller') {
    const diff = index - activeIndex;
    if (diff === 0) return { x: 0, y: 0, z: 1.15, rx: 0, ry: 0, rz: 0, s: fitScale * 1.4, o: 1 };
    if (diff === -1) return { x: 0, y: 1.2, z: -0.65, rx: -0.28, ry: 0, rz: 0, s: fitScale * 0.62, o: 0.72 };
    if (diff === 1) return { x: 0, y: -1.2, z: -0.65, rx: 0.28, ry: 0, rz: 0, s: fitScale * 0.6, o: 0.65 };
    return { x: 0, y: diff < 0 ? 2.35 : -2.35, z: -2.2, rx: diff < 0 ? -0.5 : 0.5, ry: 0, rz: 0, s: fitScale * 0.35, o: 0 };
  }

  if (!entered) {
    if (preset === 'slice') return { x: finalX, y: -1.35, z: -0.8, rx: 0.6, ry: 0, rz: 0, s: fitScale * 0.88, o: 0 };
    if (preset === 'orbit') {
      const angle = (index - (count - 1) / 2) * 0.48;
      return { x: Math.sin(angle) * 4.6, y: index % 2 === 0 ? 1.45 : -1.45, z: -3.6, rx: 0, ry: angle * 1.45, rz: 0, s: fitScale * 0.58, o: 0 };
    }
    if (preset === 'shockwave') {
      return { x: finalX * 1.38, y: index % 2 === 0 ? 1.85 : -1.85, z: 3.5, rx: 0, ry: 0, rz: index % 2 === 0 ? -0.2 : 0.2, s: fitScale * 1.75, o: 0 };
    }
    if (preset === 'glass') return { x: finalX, y: 0.35, z: -4.4, rx: 0, ry: 0, rz: 0, s: fitScale * 1.32, o: 0 };

    const stackY = ((count - 1) / 2 - index) * 0.78;
    return { x: 0, y: stackY - 0.95, z: -1.6, rx: -0.45, ry: 0, rz: 0, s: 0.85, o: 0 };
  }

  if (preset === 'stack') {
    const stackY = ((count - 1) / 2 - index) * 0.78;
    return { x: 0, y: stackY, z: 0.4 - index * 0.08, rx: 0, ry: 0, rz: 0, s: 1.05, o: 1 };
  }

  return { x: finalX, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: fitScale, o: 1 };
}
