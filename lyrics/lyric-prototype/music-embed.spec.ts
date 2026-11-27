import { describe, expect, it } from 'vitest';
import { getMusicEmbedUrl, getMusicPageUrl, getYouTubeVideoId } from './music-embed.js';

describe('getMusicEmbedUrl', () => {
  it('creates Spotify and Apple Music embeds from share links', () => {
    expect(getMusicEmbedUrl('spotify', 'https://open.spotify.com/track/1AbCdEfGhIjKlMnOpQrStU?si=abc'))
      .toBe('https://open.spotify.com/embed/track/1AbCdEfGhIjKlMnOpQrStU');
    expect(getMusicEmbedUrl('apple', 'https://music.apple.com/us/album/song-name/123456789?i=987654321'))
      .toBe('https://embed.music.apple.com/us/album/song-name/123456789?i=987654321');
  });

  it('supports standard YouTube links and rejects unsupported or unsafe URLs', () => {
    expect(getMusicEmbedUrl('youtube', 'https://youtu.be/abcdefghijk'))
      .toBe('https://www.youtube.com/embed/abcdefghijk');
    expect(getYouTubeVideoId('https://www.youtube.com/watch?v=abcdefghijk&t=20'))
      .toBe('abcdefghijk');
    expect(getMusicEmbedUrl('youtube', 'javascript:alert(1)')).toBeNull();
    expect(getMusicEmbedUrl('spotify', 'https://example.com/track/123')).toBeNull();
  });

  it('returns a clean direct link for fallback playback', () => {
    expect(getMusicPageUrl('youtube', 'https://user:pass@youtu.be/abcdefghijk'))
      .toBe('https://youtu.be/abcdefghijk');
    expect(getMusicPageUrl('apple', 'https://example.com/song/123')).toBeNull();
  });
});
