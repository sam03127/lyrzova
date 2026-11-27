interface ArtworkResult {
  trackName?: string;
  artistName?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
}

function isArtworkResult(value: unknown): value is ArtworkResult {
  return typeof value === 'object' && value !== null;
}

function getSearchResults(value: unknown): unknown[] | null {
  if (typeof value !== 'object' || value === null || !('results' in value) || !Array.isArray(value.results)) return null;
  return value.results;
}

function normalizeName(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

export function findAlbumArtwork(title: string, artist: string, results: unknown[]): string | null {
  const wantedTitle = normalizeName(title);
  const wantedArtist = normalizeName(artist);
  if (!wantedTitle) return null;

  const match = results.find((value): value is ArtworkResult => {
    if (!isArtworkResult(value) || typeof value.trackName !== 'string' || typeof value.artistName !== 'string') return false;
    const candidateTitle = normalizeName(value.trackName);
    const candidateArtist = normalizeName(value.artistName);
    if (!candidateTitle) return false;
    const titleMatches = candidateTitle === wantedTitle || candidateTitle.includes(wantedTitle) || wantedTitle.includes(candidateTitle);
    const artistMatches = !wantedArtist || wantedArtist === 'unknownartist'
      || candidateArtist === wantedArtist
      || (candidateArtist !== '' && (candidateArtist.includes(wantedArtist) || wantedArtist.includes(candidateArtist)));
    return titleMatches && artistMatches && Boolean(value.artworkUrl100 || value.artworkUrl60);
  });

  if (!match) return null;
  const image = match.artworkUrl100 || match.artworkUrl60;
  if (!image || !image.startsWith('https://')) return null;
  return image.replace(/\/\d+x\d+bb(?=\.)/, '/600x600bb');
}

export async function lookupAlbumArtwork(title: string, artist: string, signal?: AbortSignal): Promise<string | null> {
  if (!title.trim()) return null;
  const term = [title.trim(), artist.trim()].filter(Boolean).join(' ');
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=10`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Album artwork lookup failed (${response.status}).`);

  const result: unknown = await response.json();
  const results = getSearchResults(result);
  return results ? findAlbumArtwork(title, artist, results) : null;
}
