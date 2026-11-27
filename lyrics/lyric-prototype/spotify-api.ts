import { getAccessToken } from './spotify-auth.js';

/** What Spotify says is playing right now. */
export interface NowPlaying {
  id: string;
  title: string;
  /** All artists, joined for display. */
  artist: string;
  /** First artist, used to look lyrics up. */
  primaryArtist: string;
  album: string;
  durationMs: number;
  progressMs: number;
  isPlaying: boolean;
  artUrl?: string;
}

/** Result of one poll of the player. */
export type PlayerResult =
  | { kind: 'ok'; data: NowPlaying }
  | { kind: 'idle' }
  | { kind: 'unauthorized' }
  | { kind: 'rate'; retryMs: number }
  | { kind: 'error'; message: string };

interface SpotifyTrackItem {
  id: string | null;
  type: string;
  name: string;
  duration_ms: number;
  is_local?: boolean;
  artists: Array<{ name: string }>;
  album: { name: string; images: Array<{ url: string; width: number }> };
}

interface CurrentlyPlaying {
  progress_ms: number | null;
  is_playing: boolean;
  item: SpotifyTrackItem | null;
}

/**
 * Ask Spotify what the user is listening to.
 */
export async function fetchNowPlaying(): Promise<PlayerResult> {
  const token = await getAccessToken();
  if (!token) return { kind: 'unauthorized' };
  try {
    const res = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 204) return { kind: 'idle' };
    if (res.status === 401) return { kind: 'unauthorized' };
    if (res.status === 429) return { kind: 'rate', retryMs: (Number(res.headers.get('Retry-After')) || 5) * 1000 };
    if (!res.ok) return { kind: 'error', message: `Spotify answered ${res.status}.` };
    const body = (await res.json()) as CurrentlyPlaying;
    const item = body.item;
    if (!item || item.type !== 'track' || item.is_local) return { kind: 'idle' };
    const artists = item.artists.map((a) => a.name);
    const art = [...item.album.images].sort((a, b) => a.width - b.width).find((i) => i.width >= 120) ?? item.album.images[0];
    return {
      kind: 'ok',
      data: {
        id: item.id ?? `${item.name}-${item.duration_ms}`,
        title: item.name,
        artist: artists.join(', '),
        primaryArtist: artists[0] ?? '',
        album: item.album.name,
        durationMs: item.duration_ms,
        progressMs: body.progress_ms ?? 0,
        isPlaying: body.is_playing,
        artUrl: art?.url,
      },
    };
  } catch {
    return { kind: 'error', message: 'Cannot reach Spotify. Check your connection.' };
  }
}
