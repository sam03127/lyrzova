export type MusicProvider = 'spotify' | 'apple' | 'youtube';

const SPOTIFY_TYPES = new Set(['track', 'album', 'playlist', 'episode', 'show']);

/** Get a video ID from a supported YouTube share link. */
export function getYouTubeVideoId(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (url.hostname === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  }
  if (url.hostname !== 'youtube.com' && url.hostname !== 'www.youtube.com' && url.hostname !== 'music.youtube.com') return null;
  const path = url.pathname.split('/').filter(Boolean);
  const id = url.pathname === '/watch' ? url.searchParams.get('v') : path[0] === 'embed' || path[0] === 'shorts' ? path[1] : null;
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

/** Convert a supported public music link into a safe provider embed URL. */
export function getMusicEmbedUrl(provider: MusicProvider, value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  if (url.protocol !== 'https:') return null;

  if (provider === 'spotify') {
    if (url.hostname !== 'open.spotify.com') return null;
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0]?.startsWith('intl-')) parts.shift();
    const [type, id] = parts;
    if (!type || !id || !SPOTIFY_TYPES.has(type) || !/^[A-Za-z0-9]+$/.test(id)) return null;
    return `https://open.spotify.com/embed/${type}/${id}`;
  }

  if (provider === 'apple') {
    if (url.hostname !== 'music.apple.com' && url.hostname !== 'embed.music.apple.com') return null;
    const parts = url.pathname.split('/').filter(Boolean);
    const country = parts[0];
    const kind = parts[1];
    if (!/^[a-z]{2}$/i.test(country ?? '') || !['album', 'song'].includes(kind ?? '')) return null;
    const id = parts[parts.length - 1];
    if (!id || !/^\d+$/.test(id)) return null;
    const path = parts.slice(1).join('/');
    const query = url.searchParams.toString();
    return `https://embed.music.apple.com/${country}/${path}${query ? `?${query}` : ''}`;
  }

  const videoId = getYouTubeVideoId(value);
  return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
}

/** Return the validated share link without credentials for opening outside the embed. */
export function getMusicPageUrl(provider: MusicProvider, value: string): string | null {
  if (!getMusicEmbedUrl(provider, value)) return null;
  const url = new URL(value.trim());
  url.username = '';
  url.password = '';
  url.port = '';
  return url.toString();
}
