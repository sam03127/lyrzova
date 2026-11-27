import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { LyricLine, LyricTrack } from './lyric-types.js';
import { buildLine, findLineIndex } from './lyric-sync.js';
import { buildLines, parseLrc, searchLyrics, type LrcRecord } from './lrclib.js';
import { lookupAlbumArtwork } from './album-artwork.js';
import { getMusicEmbedUrl, getMusicPageUrl, getYouTubeVideoId, type MusicProvider } from './music-embed.js';
import type { Playback } from './use-playback.js';
import { YouTubePlayer } from './youtube-player.js';
import s from './app.module.css';

const DEFAULT_DURATION_MS = 180_000;
const DEFAULT_PALETTE: LyricTrack['palette'] = ['#eef1f5', '#b9c7d7', '#8f9aa8'];

export interface SearchPanelProps {
  track: LyricTrack | null;
  playback: Playback;
  offset: number;
  onLoad: (track: LyricTrack) => void;
  onCoverArtChange: (url: string | null) => void;
  onOffsetChange: (offset: number) => void;
  onPlaybackModeChange: (isVideoSynced: boolean) => void;
  compact?: boolean;
}

function toTrack(title: string, artist: string, album: string, duration: number, lines: LyricLine[]): LyricTrack {
  return {
    title: title.trim() || 'Untitled track',
    artist: artist.trim() || 'Unknown artist',
    album: album.trim() || 'Lyric search',
    duration,
    palette: DEFAULT_PALETTE,
    lines,
  };
}

function approximateLines(text: string, duration: number): LyricLine[] {
  const rows = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const lineDuration = duration / Math.max(1, rows.length);
  return rows.map((line, index) => {
    const start = index * lineDuration;
    return buildLine(index, start, Math.min(duration, start + lineDuration * 0.94), line);
  });
}

function fromLrcOrPlain(text: string, duration: number): { lines: LyricLine[]; synced: boolean } {
  const entries = parseLrc(text);
  if (entries.length > 0) {
    const trackDuration = Math.max(duration, entries[entries.length - 1].time + 5_000);
    const lines = buildLines(entries, trackDuration);
    if (lines.length > 0) return { lines, synced: true };
  }
  return { lines: approximateLines(text, duration), synced: false };
}

function playerSearchUrl(player: 'spotify' | 'apple' | 'youtube', query: string): string {
  const encoded = encodeURIComponent(query);
  if (player === 'spotify') return `https://open.spotify.com/search/${encoded}`;
  if (player === 'apple') return `https://music.apple.com/search?term=${encoded}`;
  return `https://www.youtube.com/results?search_query=${encoded}`;
}

function isMusicProvider(value: string): value is MusicProvider {
  return value === 'spotify' || value === 'apple' || value === 'youtube';
}

async function getCoverArtUrl(provider: MusicProvider, shareUrl: string, title: string, artist: string, signal: AbortSignal): Promise<string | null> {
  if (provider === 'youtube') {
    const videoId = getYouTubeVideoId(shareUrl);
    return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
  }
  if (provider === 'apple') return lookupAlbumArtwork(title, artist, signal);

  const response = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(shareUrl)}`, { signal });
  if (!response.ok) throw new Error(`Spotify artwork lookup failed (${response.status}).`);
  const result: unknown = await response.json();
  if (
    typeof result === 'object' &&
    result !== null &&
    'thumbnail_url' in result &&
    typeof result.thumbnail_url === 'string' &&
    result.thumbnail_url.startsWith('https://')
  ) {
    return result.thumbnail_url;
  }
  return null;
}

/** Search lyrics and sync them to YouTube playback or a manually controlled external player. */
export function SearchPanel({ track, playback, offset, onLoad, onCoverArtChange, onOffsetChange, onPlaybackModeChange, compact = false }: SearchPanelProps) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [album, setAlbum] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(String(DEFAULT_DURATION_MS / 1000));
  const [lyricsText, setLyricsText] = useState('');
  const [results, setResults] = useState<LrcRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [musicProvider, setMusicProvider] = useState<MusicProvider>('youtube');
  const [musicUrl, setMusicUrl] = useState('');
  const [embedUrl, setEmbedUrl] = useState('');
  const [musicPageUrl, setMusicPageUrl] = useState('');
  const [embedProvider, setEmbedProvider] = useState<MusicProvider>('youtube');
  const [embedVideoId, setEmbedVideoId] = useState<string | null>(null);
  const [embedError, setEmbedError] = useState('');
  const [artworkMessage, setArtworkMessage] = useState('');
  const request = useRef<AbortController | null>(null);
  const artworkRequest = useRef(0);
  const artworkAbort = useRef<AbortController | null>(null);

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
    artworkAbort.current?.abort();
    artworkAbort.current = null;
    artworkRequest.current += 1;
  }, []);

  const startArtworkLookup = (
    lookup: (signal: AbortSignal) => Promise<string | null>,
    noArtworkMessage: string,
  ) => {
    artworkAbort.current?.abort();
    const controller = new AbortController();
    artworkAbort.current = controller;
    const artworkRequestId = ++artworkRequest.current;
    onCoverArtChange(null);
    setArtworkMessage('Looking for album artwork…');
    void lookup(controller.signal)
      .then((url) => {
        if (artworkRequest.current !== artworkRequestId) return;
        onCoverArtChange(url);
        setArtworkMessage(url
          ? 'Album artwork loaded and sampled for the edge lighting.'
          : noArtworkMessage);
      })
      .catch((reason: unknown) => {
        if (artworkRequest.current !== artworkRequestId || (reason instanceof Error && reason.name === 'AbortError')) return;
        setArtworkMessage(
          `Could not load album artwork: ${reason instanceof Error ? reason.message : String(reason)} Edge lighting uses the track colors.`,
        );
      });
  };

  const search = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Enter a song title to search.');
      return;
    }

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    setMessage('');
    setResults([]);
    try {
      const matches = await searchLyrics(title, artist, controller.signal);
      setResults(matches);
      setMessage(matches.length ? `Choose a lyric match for “${title.trim()}”.` : 'No matches found. Paste or upload lyrics below.');
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') return;
      setError(reason instanceof Error ? reason.message : 'Could not search lyrics. Check your connection and try again.');
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  };

  const useRecord = (record: LrcRecord) => {
    const duration = Math.max(1, Math.round(record.duration * 1000));
    const lyrics = record.syncedLyrics || record.plainLyrics || '';
    const parsed = fromLrcOrPlain(lyrics, duration);
    if (!parsed.lines.length) {
      setError('This result has no usable lyrics. Try another match or paste lyrics.');
      return;
    }
    setTitle(record.trackName);
    setArtist(record.artistName);
    setAlbum(record.albumName ?? '');
    setDurationSeconds(String(Math.round(duration / 1000)));
    setLyricsText(lyrics);
    setError('');
    setMessage(parsed.synced ? 'Synced lyrics loaded.' : 'Plain lyrics loaded with approximate timing. Adjust the sync controls while listening.');
    onLoad(toTrack(record.trackName, record.artistName, record.albumName ?? '', duration, parsed.lines));
    startArtworkLookup(
      (signal) => lookupAlbumArtwork(record.trackName, record.artistName, signal),
      'No matching album artwork was found; edge lighting uses the track colors.',
    );
  };

  const applyManualLyrics = () => {
    const seconds = Number(durationSeconds);
    const duration = (Number.isFinite(seconds) ? Math.min(3600, Math.max(10, seconds)) : DEFAULT_DURATION_MS / 1000) * 1000;
    const parsed = fromLrcOrPlain(lyricsText, duration);
    if (!parsed.lines.length) {
      setError('Paste lyrics or choose a text/LRC file before loading.');
      return;
    }
    setError('');
    setMessage(parsed.synced ? 'Timed LRC lyrics loaded.' : 'Lyrics loaded with approximate timing. Use the sync controls while listening.');
    onLoad(toTrack(title, artist, album, duration, parsed.lines));
    if (title.trim()) {
      startArtworkLookup(
        (signal) => lookupAlbumArtwork(title, artist, signal),
        'No matching album artwork was found; edge lighting uses the track colors.',
      );
    } else {
      artworkAbort.current?.abort();
      artworkRequest.current += 1;
      onCoverArtChange(null);
      setArtworkMessage('Add a song title and artist to find matching album artwork.');
    }
  };

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      setLyricsText(await file.text());
      setError('');
      setMessage(`Loaded ${file.name}. Review the lyrics and press “Use these lyrics”.`);
    } catch {
      setError(`Could not read ${file.name}. Try another text or LRC file.`);
    } finally {
      input.value = '';
    }
  };

  const query = [title.trim(), artist.trim()].filter(Boolean).join(' ');
  const loadMusicPlayer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextEmbed = getMusicEmbedUrl(musicProvider, musicUrl);
    if (!nextEmbed) {
      setEmbedError(`Enter a valid ${musicProvider === 'apple' ? 'Apple Music' : musicProvider === 'youtube' ? 'YouTube' : 'Spotify'} share link.`);
      setEmbedUrl('');
      setMusicPageUrl('');
      setEmbedVideoId(null);
      onPlaybackModeChange(false);
      return;
    }
    setEmbedError('');
    setEmbedUrl(nextEmbed);
    setMusicPageUrl(getMusicPageUrl(musicProvider, musicUrl) ?? '');
    setEmbedProvider(musicProvider);
    setEmbedVideoId(musicProvider === 'youtube' ? getYouTubeVideoId(musicUrl) : null);
    setEmbedError('');
    onPlaybackModeChange(musicProvider === 'youtube');
    startArtworkLookup(
      (signal) => getCoverArtUrl(musicProvider, musicUrl, title, artist, signal),
      'Artwork is unavailable for this player link; edge lighting uses the track colors.',
    );
  };
  const handleYouTubeError = (reason: string) => {
    setEmbedError(reason);
    playback.pause();
    onPlaybackModeChange(false);
  };
  const activeLine = track ? findLineIndex(track, playback.time - offset) : -1;
  const seekLine = (index: number) => {
    if (!track?.lines.length) return;
    const line = track.lines[Math.max(0, Math.min(index, track.lines.length - 1))];
    playback.seek(Math.max(0, Math.min(track.duration, line.start + offset)));
  };

  return (
    <section className={compact ? s.compactSearchPanel : s.searchPanel} aria-label={compact ? 'External music player' : 'Search song lyrics'}>
      {embedUrl && (
        <div className={compact ? s.compactAudio : s.embedPlayer} data-provider={embedProvider}>
          {embedProvider === 'youtube' && embedVideoId ? (
            <YouTubePlayer
              videoId={embedVideoId}
              onTimeChange={(time) => playback.seek(time)}
              onPlayingChange={(playing) => playing ? playback.play() : playback.pause()}
              onError={handleYouTubeError}
            />
          ) : (
            <iframe
              title={`${embedProvider === 'apple' ? 'Apple Music' : 'Spotify'} audio player`}
              src={embedUrl}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          )}
        </div>
      )}
      <form className={s.searchForm} onSubmit={(event) => void search(event)}>
        <label className={s.searchField}>
          Song title
          <input className={s.textInput} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Track name" />
        </label>
        <label className={s.searchField}>
          Artist
          <input className={s.textInput} value={artist} onChange={(event) => setArtist(event.target.value)} placeholder="Artist name (optional)" />
        </label>
        <button type="submit" className={s.primaryBtn} disabled={loading}>
          {loading ? 'Searching…' : 'Search lyrics'}
        </button>
      </form>

      <p className={s.searchHint}>Lyrics are fetched from LRCLIB. Music services may require their own login or subscription.</p>

      <div className={s.externalPlayers} aria-label="Open song in a music player">
        <span>Find song:</span>
        {(['spotify', 'apple', 'youtube'] as const).map((player) => (
          <a key={player} className={s.ghostBtn} href={playerSearchUrl(player, query)} target="_blank" rel="noreferrer" aria-disabled={!query} onClick={(event) => !query && event.preventDefault()}>
            {player === 'apple' ? 'Apple Music' : player === 'youtube' ? 'YouTube' : 'Spotify'}
          </a>
        ))}
      </div>
      <form className={s.embedForm} onSubmit={loadMusicPlayer}>
        <label className={s.searchField}>
          Music service
          <select className={s.textInput} value={musicProvider} onChange={(event) => {
            if (isMusicProvider(event.target.value)) setMusicProvider(event.target.value);
          }}>
            <option value="youtube">YouTube</option>
            <option value="spotify">Spotify</option>
            <option value="apple">Apple Music</option>
          </select>
        </label>
        <label className={s.searchField}>
          Paste the song&apos;s share link
          <input className={s.textInput} type="url" value={musicUrl} onChange={(event) => setMusicUrl(event.target.value)} placeholder="https://…" />
        </label>
        <button type="submit" className={s.primaryBtn}>Load audio</button>
      </form>
      {embedError && <p className={s.errorText} role="alert">{embedError}</p>}
      {artworkMessage && <p className={s.searchHint} role="status">{artworkMessage}</p>}
      {embedUrl && (
        <a className={s.ghostBtn} href={musicPageUrl} target="_blank" rel="noreferrer">
          If no sound, open in {embedProvider === 'apple' ? 'Apple Music' : embedProvider === 'youtube' ? 'YouTube' : 'Spotify'}
        </a>
      )}
      <p className={s.searchHint}>{embedProvider === 'youtube' && embedVideoId ? 'Lyrics follow YouTube playback automatically. Use the video controls to play, pause or seek.' : 'For Spotify or Apple Music, start audio above and use the Play and sync controls below.'} Spotify or Apple Music may require a subscription, and YouTube videos must allow embedding.</p>
      {embedUrl && <p className={s.searchHint}>If the player says your browser can&apos;t play the media, open LYRZOVA in a desktop browser with media codecs enabled or use the music service&apos;s app.</p>}

      {message && <p className={s.searchMessage} role="status">{message}</p>}
      {error && <p className={s.errorText} role="alert">{error}</p>}
      {results.length > 0 && (
        <div className={s.searchResults} aria-label="Lyric search results">
          {results.map((result, index) => (
            <button type="button" className={s.searchResult} key={`${result.trackName}-${result.artistName}-${result.duration}-${index}`} onClick={() => useRecord(result)}>
              <span><b>{result.trackName}</b><small>{result.artistName}{result.albumName ? ` · ${result.albumName}` : ''}</small></span>
              <span className={s.resultBadge}>{result.syncedLyrics ? 'Synced' : result.plainLyrics ? 'Plain lyrics' : 'No lyrics'}</span>
            </button>
          ))}
        </div>
      )}

      <details className={s.manualLyrics} open={!track || undefined}>
        <summary>Paste or upload lyrics</summary>
        <div className={s.manualFields}>
          <label className={s.searchField}>
            Track length (seconds; used for plain lyrics)
            <input className={s.textInput} type="number" min="10" max="3600" value={durationSeconds} onChange={(event) => setDurationSeconds(event.target.value)} />
          </label>
          <label className={s.searchField}>
            Lyrics (.lrc or plain text)
            <textarea className={s.lyricsInput} value={lyricsText} onChange={(event) => setLyricsText(event.target.value)} placeholder={'[00:04.00]First lyric line\n[00:08.50]Second lyric line'} rows={5} />
          </label>
          <div className={s.manualActions}>
            <label className={s.fileButton}>
              Upload .lrc/.txt
              <input type="file" accept=".lrc,.txt,text/plain" onChange={(event) => void loadFile(event)} />
            </label>
            <button type="button" className={s.primaryBtn} onClick={applyManualLyrics} disabled={!lyricsText.trim()}>
              Use these lyrics
            </button>
          </div>
        </div>
      </details>

      <div className={s.syncControls} role="group" aria-label="Manual lyric synchronization">
        <span>{activeLine >= 0 ? `Line ${activeLine + 1} of ${track?.lines.length ?? 0}` : 'Lyric sync'}</span>
        <button type="button" className={s.ghostBtn} onClick={() => seekLine(activeLine - 1)} disabled={!track?.lines.length} aria-label="Previous lyric line">Previous line</button>
        <button type="button" className={s.ghostBtn} onClick={() => seekLine(activeLine + 1)} disabled={!track?.lines.length} aria-label="Next lyric line">Next line</button>
        <button type="button" className={s.ghostBtn} onClick={() => onOffsetChange(offset - 100)} aria-label="Lyrics earlier">− 0.1s</button>
        <span className={s.offsetValue}>{offset === 0 ? '0s' : `${offset > 0 ? '+' : ''}${(offset / 1000).toFixed(1)}s`}</span>
        <button type="button" className={s.ghostBtn} onClick={() => onOffsetChange(offset + 100)} aria-label="Lyrics later">+ 0.1s</button>
      </div>
    </section>
  );
}
