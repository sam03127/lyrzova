import { describe, expect, it } from 'vitest';
import { findAlbumArtwork } from './album-artwork.js';

describe('album artwork matching', () => {
  it('uses the artwork for the matching title and artist at a larger resolution', () => {
    expect(findAlbumArtwork('Midnight Signal', 'Greyfx', [{
      trackName: 'Midnight Signal',
      artistName: 'Greyfx',
      artworkUrl100: 'https://example.test/100x100bb.jpg',
    }])).toBe('https://example.test/600x600bb.jpg');
  });

  it('rejects same-title results from a different artist and invalid image URLs', () => {
    expect(findAlbumArtwork('Home', 'The North', [
      { trackName: 'Home', artistName: 'Another Artist', artworkUrl100: 'https://example.test/100x100bb.jpg' },
      { trackName: 'Home', artistName: 'The North', artworkUrl100: 'http://example.test/100x100bb.jpg' },
    ])).toBeNull();
  });
});
