import { describe, expect, it } from 'vitest';
import { createConstellationConnections } from './constellation-layout.js';

describe('createConstellationConnections', () => {
  it('anchors paths just outside measured word boxes', () => {
    const bounds = [
      { left: 80, right: 180, top: 100, bottom: 140 },
      { left: 320, right: 430, top: 260, bottom: 300 },
    ];
    const [connection] = createConstellationConnections(bounds, 1);
    const inside = (point: { x: number; y: number }, box: typeof bounds[number]) =>
      point.x > box.left && point.x < box.right && point.y > box.top && point.y < box.bottom;

    expect(connection).toBeDefined();
    expect(inside(connection.start, bounds[connection.from])).toBe(false);
    expect(inside(connection.end, bounds[connection.to])).toBe(false);
    expect(connection.path.startsWith('M ')).toBe(true);
    const control = connection.path.match(/Q (-?[\d.]+) (-?[\d.]+)/);
    expect(control).not.toBeNull();
    expect(Number(control?.[1])).not.toBeCloseTo((connection.start.x + connection.end.x) / 2);
  });

  it('keeps paths clear of unrelated lyric boxes', () => {
    const bounds = [
      { left: 100, right: 180, top: 200, bottom: 260 },
      { left: 820, right: 900, top: 200, bottom: 260 },
      { left: 480, right: 560, top: 100, bottom: 170 },
      { left: 480, right: 560, top: 300, bottom: 370 },
    ];
    const connections = createConstellationConnections(bounds, 7);

    for (const connection of connections) {
      const control = connection.path.match(/Q (-?[\d.]+) (-?[\d.]+)/);
      expect(control).not.toBeNull();
      const point = { x: Number(control?.[1]), y: Number(control?.[2]) };
      for (let step = 1; step < 32; step += 1) {
        const t = step / 32;
        const inverse = 1 - t;
        const sample = {
          x: inverse * inverse * connection.start.x + 2 * inverse * t * point.x + t * t * connection.end.x,
          y: inverse * inverse * connection.start.y + 2 * inverse * t * point.y + t * t * connection.end.y,
        };
        for (let index = 0; index < bounds.length; index += 1) {
          if (index === connection.from || index === connection.to) continue;
          const box = bounds[index];
          expect(sample.x > box.left - 5 && sample.x < box.right + 5 && sample.y > box.top - 5 && sample.y < box.bottom + 5).toBe(false);
        }
      }
    }
  });

  it('returns no disconnected line for a single lyric word', () => {
    expect(createConstellationConnections([{ left: 20, right: 80, top: 20, bottom: 50 }], 0)).toEqual([]);
  });
});
