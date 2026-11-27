/** Lyric, highlight and secondary colours. */
export type Palette = [string, string, string];

function hslToHex(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

/**
 * Pull three readable colours from an album cover: a bright accent for the word being sung,
 * a soft tint for sung words, and a second hue for the words still to come.
 * @param url - cover image URL
 * @returns the palette, or null when the image cannot be read
 */
export async function paletteFromImage(url: string): Promise<Palette | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    await img.decode();
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const buckets = Array.from({ length: 12 }, () => ({ weight: 0, sat: 0 }));
    for (let i = 0; i < data.length; i += 4) {
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      if (s < 0.25 || l < 0.15 || l > 0.9) continue;
      const b = buckets[Math.floor(h / 30) % 12];
      b.weight += s * (1 - Math.abs(l - 0.5));
      b.sat += s;
    }
    const ranked = buckets
      .map((b, i) => ({ ...b, hue: i * 30 + 15 }))
      .filter((b) => b.weight > 0)
      .sort((a, b) => b.weight - a.weight);
    if (ranked.length === 0) return null;

    const main = ranked[0];
    const second = ranked.find((b) => b !== main && b.weight > main.weight * 0.25);
    return [
      hslToHex(main.hue, 0.35, 0.93),
      hslToHex(main.hue, 0.85, 0.62),
      hslToHex(second ? second.hue : (main.hue + 40) % 360, 0.45, 0.68),
    ];
  } catch {
    return null;
  }
}
