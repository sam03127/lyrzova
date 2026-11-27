import type { FlatWord, LyricLine, LyricTrack, LyricWord } from './lyric-types.js';

/** Clamp a number into the 0..1 range. */
export function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

/**
 * Find the active line for a given time. A line becomes active slightly before its first word.
 * @param track - the track to search
 * @param time - playback time in ms
 * @returns the line index, or -1 before the first line
 */
export function findLineIndex(track: LyricTrack, time: number): number {
  let idx = -1;
  for (const line of track.lines) {
    if (line.start - 300 <= time) idx = line.index;
    else break;
  }
  return idx;
}

/**
 * Identify the visual stanza containing an active line.
 * A stanza starts after a clear timing gap or every four lyric lines.
 */
export function getStanzaIndex(track: LyricTrack, lineIndex: number): number {
  if (lineIndex < 0) return 0;
  let stanza = 0;
  let linesInStanza = 0;
  for (let i = 0; i < track.lines.length; i += 1) {
    const line = track.lines[i];
    if (i > 0) {
      const previous = track.lines[i - 1];
      const hasClearGap = line.start - previous.end >= 4_500;
      if (hasClearGap || linesInStanza >= 4) {
        stanza += 1;
        linesInStanza = 0;
      }
    }
    if (line.index === lineIndex) return stanza;
    linesInStanza += 1;
  }
  return stanza;
}

/**
 * How far through a word's sung duration the playhead is.
 * @returns 0 before the word, 1 after it
 */
export function wordProgress(word: LyricWord, time: number): number {
  return clamp01((time - word.start) / Math.max(1, word.end - word.start));
}

/**
 * Index of the last word in a line that has started, or -1.
 */
export function currentWordIndex(line: LyricLine, time: number): number {
  let idx = -1;
  line.words.forEach((w, i) => {
    if (time >= w.start) idx = i;
  });
  return idx;
}

/** Flatten every word of the track in order, remembering which line it came from. */
export function flattenWords(track: LyricTrack): FlatWord[] {
  return track.lines.flatMap((line) => line.words.map((w) => ({ ...w, lineIndex: line.index })));
}

/** Index of the last word in a flat list that has started, or -1. */
export function currentFlatIndex(words: FlatWord[], time: number): number {
  let idx = -1;
  for (let i = 0; i < words.length; i += 1) {
    if (words[i].start <= time) idx = i;
    else break;
  }
  return idx;
}

/**
 * Build a lyric line, spreading its duration over its words weighted by word length.
 * @param index - position of the line in the song
 * @param start - line start in ms
 * @param end - line end in ms (the last ~6% is left as a breath between lines)
 * @param text - the lyric text
 */
export function buildLine(index: number, start: number, end: number, text: string): LyricLine {
  const parts = text.split(/\s+/).filter(Boolean);
  const weights = parts.map((p) => p.replace(/[^\p{L}\p{N}]/gu, '').length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  const sung = (end - start) * 0.94;
  let cursor = start;
  const words = parts.map((part, i) => {
    const span = (sung * weights[i]) / total;
    const word = { text: part, start: Math.round(cursor), end: Math.round(cursor + span) };
    cursor += span;
    return word;
  });
  return { index, text, start, end, words };
}

/** Small deterministic random generator so star and web layouts stay stable between frames. */
export function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
