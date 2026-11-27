import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchLyrics } from './lrclib.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('searchLyrics', () => {
  it('searches by trimmed title and artist and returns matching records', async () => {
    const records = [
      {
        trackName: 'Midnight Signal',
        artistName: 'Greyfx Demo',
        albumName: 'Preview',
        duration: 64,
        plainLyrics: null,
        syncedLyrics: '[00:01.00]Midnight Signal',
      },
    ];
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => records,
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(searchLyrics(' Midnight Signal ', ' Greyfx Demo ')).resolves.toEqual(records);
    expect(fetchMock).toHaveBeenCalledWith('https://lrclib.net/api/search?track_name=Midnight+Signal&artist_name=Greyfx+Demo', { signal: undefined });
  });

  it('surfaces lyric service errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 503, ok: false }));

    await expect(searchLyrics('Midnight Signal', '')).rejects.toThrow('Lyrics service answered 503');
  });
});
