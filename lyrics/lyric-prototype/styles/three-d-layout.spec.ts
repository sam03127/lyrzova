import { describe, expect, it } from 'vitest';
import { getActiveWordIndex, getThreeDTarget } from './three-d-layout.js';

const words = [
  { text: 'first', start: 120, end: 380 },
  { text: 'second', start: 640, end: 920 },
];

describe('3D lyric timing and layouts', () => {
  it('follows word timestamps, including gaps and the end of a line', () => {
    expect(getActiveWordIndex(words, 200)).toBe(0);
    expect(getActiveWordIndex(words, 500)).toBe(1);
    expect(getActiveWordIndex(words, 1000)).toBe(1);
  });

  it('keeps the active roller word prominent and the adjacent word in perspective', () => {
    expect(getThreeDTarget('roller', 1, 3, 1, 0, 1, false)).toEqual({
      x: 0, y: 0, z: 1.15, rx: 0, ry: 0, rz: 0, s: 1.4, o: 1,
    });
    expect(getThreeDTarget('roller', 2, 3, 1, 0, 1, false)).toEqual({
      x: 0, y: -1.2, z: -0.65, rx: 0.28, ry: 0, rz: 0, s: 0.6, o: 0.65,
    });
  });

  it('reveals phrase presets only when each word reaches its timestamp', () => {
    expect(getThreeDTarget('slice', 0, 2, 0, -1, 0.8, false).o).toBe(0);
    expect(getThreeDTarget('slice', 0, 2, 0, -1, 0.8, true)).toEqual({
      x: -1, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 0.8, o: 1,
    });
  });
});
