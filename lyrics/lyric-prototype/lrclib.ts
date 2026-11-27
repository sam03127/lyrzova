import type { LyricLine } from './lyric-types.js';
import { buildLine } from './lyric-sync.js';
import type { NowPlaying } from './spotify-api.js';

const BASE = 'https://lrclib.net/api';

/** Outcome of a lyrics lookup. */
export type LyricsResult = { kind: 'synced'; lines: LyricLine[] } | { kind: 'unsynced' } | { kind: 'none' };

export interface LrcRecord {
  trackName: string;
  artistName: string;
  albumName: string | null;
  duration: number;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

/** One timestamped row of an .lrc file; empty text marks an instrumental gap. */
export interface LrcEntry {
  time: number;
  text: string;
}

const cache = new Map<string, LyricsResult>();

/**
 * Parse synced lyrics in LRC format ("[01:23.45] text").
 * @param text - the raw .lrc content
 * @returns timestamped rows sorted by time
 */
export function parseLrc(text: string): LrcEntry[] {
  const out: LrcEntry[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (stamps.length === 0) continue;
    const body = raw.replace(/\[[^\]]*\]/g, '').replace(/<[^>]*>/g, '').trim();
    for (const m of stamps) out.push({ time: (Number(m[1]) * 60 + Number(m[2])) * 1000, text: body });
  }
  return out.sort((a, b) => a.time - b.time);
}

/**
 * Turn LRC rows into lyric lines with a timing for every word.
 * A line's sung length follows how long it is, capped by the gap to the next line, and is
 * shared between its words by word length — so words land inside the line, not all at once.
 * @param entries - parsed LRC rows
 * @param durationMs - song length, used to end the last line
 */
export function buildLines(entries: LrcEntry[], durationMs: number): LyricLine[] {
  const lines: LyricLine[] = [];
  entries.forEach((entry, i) => {
    if (!entry.text) return;
    const nextStart = entries[i + 1]?.time ?? durationMs;
    const gap = Math.max(400, nextStart - entry.time);
    const chars = entry.text.replace(/\s/g, '').length;
    const sung = Math.min(gap * 0.92, chars * 95 + 700);
    lines.push(buildLine(lines.length, entry.time, entry.time + sung / 0.94, entry.text));
  });
  return lines;
}

/** Drop suffixes like "- Remastered 2011", "- Live" and "(feat. X)" that stop lyrics from matching. */
export function cleanTitle(title: string): string {
  return title
    .replace(/\s*[-–]\s*(\d{4}\s*)?(remaster(ed)?|live|mono|stereo|radio edit|single version|deluxe)[^-]*$/i, '')
    .replace(/\s*\((feat|with|ft)\.?[^)]*\)/gi, '')
    .trim();
}

async function getJson<T>(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<T | null> {
  const res = await fetch(`${BASE}/${path}?${new URLSearchParams(params).toString()}`, { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Lyrics service answered ${res.status}`);
  return (await res.json()) as T;
}

/** Search LRCLIB for lyrics matching a song title and optional artist. */
export async function searchLyrics(trackName: string, artistName: string, signal?: AbortSignal): Promise<LrcRecord[]> {
  const params: Record<string, string> = { track_name: trackName.trim() };
  if (artistName.trim()) params.artist_name = artistName.trim();
  return (await getJson<LrcRecord[]>('search', params, signal)) ?? [];
}

/**
 * Find synced lyrics for a song, matching on title, artist, album and exact length.
 * Falls back to a cleaned title, then to a search that prefers the closest duration.
 * @param np - the song Spotify is playing
 */
export async function fetchLyrics(np: NowPlaying): Promise<LyricsResult> {
  const hit = cache.get(np.id);
  if (hit) return hit;

  const duration = String(Math.round(np.durationMs / 1000));
  const clean = cleanTitle(np.title);
  let record = await getJson<LrcRecord>('get', {
    track_name: np.title,
    artist_name: np.primaryArtist,
    album_name: np.album,
    duration,
  });

  if (!record?.syncedLyrics) {
    const second = await getJson<LrcRecord>('get', { track_name: clean, artist_name: np.primaryArtist, duration });
    if (second?.syncedLyrics) record = second;
  }

  if (!record?.syncedLyrics) {
    const list = (await getJson<LrcRecord[]>('search', { track_name: clean, artist_name: np.primaryArtist })) ?? [];
    const target = np.durationMs / 1000;
    const best = list
      .filter((r) => r.syncedLyrics && Math.abs(r.duration - target) <= 15)
      .sort((a, b) => Math.abs(a.duration - target) - Math.abs(b.duration - target))[0];
    if (best) record = best;
    else if (!record) record = list.find((r) => r.plainLyrics) ?? null;
  }

  let result: LyricsResult = { kind: 'none' };
  if (record?.syncedLyrics) {
    const lines = buildLines(parseLrc(record.syncedLyrics), np.durationMs);
    if (lines.length > 0) result = { kind: 'synced', lines };
  } else if (record?.plainLyrics) {
    result = { kind: 'unsynced' };
  }
  cache.set(np.id, result);
  return result;
}
