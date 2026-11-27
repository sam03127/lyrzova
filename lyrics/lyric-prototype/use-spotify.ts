import { useCallback, useEffect, useRef, useState } from 'react';
import type { LyricTrack } from './lyric-types.js';
import { clearSession, handleRedirect, hasAuthRedirect, hasSession, startLogin } from './spotify-auth.js';
import { fetchNowPlaying, type NowPlaying } from './spotify-api.js';
import { fetchLyrics, type LyricsResult } from './lrclib.js';
import { paletteFromImage, type Palette } from './album-palette.js';
import { getClientId } from './spotify-config.js';

/** Where the Spotify connection stands. */
export type SpotifyStatus = 'needs-setup' | 'signed-out' | 'signing-in' | 'connected';

/** What happened when we looked for lyrics for the current song. */
export type LyricsState = 'idle' | 'loading' | 'synced' | 'unsynced' | 'none' | 'error';

/** Everything the UI needs from the Spotify connection. */
export interface SpotifyPlayback {
  status: SpotifyStatus;
  /** Message to show when something went wrong. */
  error: string | null;
  nowPlaying: NowPlaying | null;
  /** True when Spotify is open but nothing is playing. */
  idle: boolean;
  lyricsState: LyricsState;
  /** The track with synced lyrics, ready for the lyric styles. Null until lyrics are found. */
  track: LyricTrack | null;
  /** Live position in ms, ticking smoothly between Spotify polls. */
  time: number;
  /** Re-read the client ID after the owner saves one. */
  refreshConfig: () => void;
  connect: () => Promise<void>;
  disconnect: () => void;
}

const POLL_MS = 4000;
/** Spotify reports where it was a moment ago; assume this much extra delay on top of half the round trip. */
const BASE_LATENCY_MS = 120;
/** Drift smaller than this is smoothed away instead of making the words jump. */
const SNAP_MS = 350;

/**
 * Follow what the user is playing on Spotify and keep a smooth, drift-corrected playhead.
 * Polls every few seconds, interpolates between polls with the browser clock, and looks up
 * synced lyrics and the album palette whenever the song changes.
 * @param enabled - only talk to Spotify while the Spotify source is selected
 */
export function useSpotify(enabled: boolean): SpotifyPlayback {
  const [configured, setConfigured] = useState(() => getClientId() !== '');
  const [status, setStatus] = useState<SpotifyStatus>(() =>
    getClientId() === '' ? 'needs-setup' : hasSession() || hasAuthRedirect() ? 'signing-in' : 'signed-out',
  );
  const [error, setError] = useState<string | null>(null);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [idle, setIdle] = useState(false);
  const [lyricsState, setLyricsState] = useState<LyricsState>('idle');
  const [lyrics, setLyrics] = useState<LyricsResult | null>(null);
  const [palette, setPalette] = useState<Palette | null>(null);
  const [time, setTime] = useState(0);

  const anchor = useRef({ progress: 0, at: 0, playing: false, duration: 0 });
  const songId = useRef<string | null>(null);

  // Finish a login when Spotify sent the user back to the app.
  useEffect(() => {
    if (!configured) {
      setStatus('needs-setup');
      return;
    }
    if (hasAuthRedirect()) {
      handleRedirect()
        .then((ok) => setStatus(ok ? 'connected' : hasSession() ? 'connected' : 'signed-out'))
        .catch((e: unknown) => {
          setError(e instanceof Error ? e.message : 'Could not log in to Spotify.');
          setStatus('signed-out');
        });
    } else {
      setStatus(hasSession() ? 'connected' : 'signed-out');
    }
  }, [configured]);

  // Poll the player.
  useEffect(() => {
    if (!enabled || status !== 'connected') return undefined;
    let stopped = false;
    let timer: number | undefined;

    const schedule = (ms: number) => {
      if (!stopped) timer = window.setTimeout(poll, ms);
    };

    async function poll() {
      const sent = performance.now();
      const res = await fetchNowPlaying();
      if (stopped) return;
      const received = performance.now();

      if (res.kind === 'unauthorized') {
        clearSession();
        setError('Your Spotify session ended. Connect again to keep going.');
        setStatus('signed-out');
        return;
      }
      if (res.kind === 'rate') return schedule(res.retryMs);
      if (res.kind === 'error') {
        setError(res.message);
        return schedule(POLL_MS * 2);
      }
      setError(null);

      if (res.kind === 'idle') {
        setIdle(true);
        setNowPlaying(null);
        anchor.current.playing = false;
        return schedule(POLL_MS);
      }

      setIdle(false);
      const np = res.data;
      const reported = np.progressMs + (received - sent) / 2 + BASE_LATENCY_MS;
      const a = anchor.current;
      const predicted = a.playing && songId.current === np.id ? a.progress + (received - a.at) : -Infinity;
      // Keep our smooth prediction unless it has drifted far; then trust Spotify (seek, pause, skip).
      const progress = np.isPlaying && Math.abs(predicted - reported) < SNAP_MS ? predicted : reported;
      anchor.current = { progress, at: received, playing: np.isPlaying, duration: np.durationMs };

      if (songId.current !== np.id) {
        songId.current = np.id;
        setLyrics(null);
        setPalette(null);
        setLyricsState('loading');
      }
      setNowPlaying((cur) => (cur && cur.id === np.id && cur.isPlaying === np.isPlaying ? { ...cur, progressMs: np.progressMs } : np));

      // Poll right as the song ends so the next one starts without a gap.
      const remaining = np.durationMs - progress;
      schedule(np.isPlaying && remaining < POLL_MS ? Math.max(600, remaining + 400) : POLL_MS);
    }

    void poll();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [enabled, status]);

  // Look up lyrics and colours when the song changes.
  const currentId = nowPlaying?.id;
  const artUrl = nowPlaying?.artUrl;
  useEffect(() => {
    if (!nowPlaying) return undefined;
    let cancelled = false;
    fetchLyrics(nowPlaying)
      .then((res) => {
        if (cancelled) return;
        setLyrics(res);
        setLyricsState(res.kind === 'synced' ? 'synced' : res.kind === 'unsynced' ? 'unsynced' : 'none');
      })
      .catch(() => {
        if (!cancelled) setLyricsState('error');
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId]);

  useEffect(() => {
    if (!artUrl) return undefined;
    let cancelled = false;
    void paletteFromImage(artUrl).then((p) => {
      if (!cancelled) setPalette(p);
    });
    return () => {
      cancelled = true;
    };
  }, [artUrl]);

  // Smooth playhead between polls.
  useEffect(() => {
    if (!enabled) return undefined;
    let raf = 0;
    const tick = () => {
      const a = anchor.current;
      const t = a.playing ? a.progress + (performance.now() - a.at) : a.progress;
      setTime(Math.max(0, Math.min(t, a.duration || t)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);

  const connect = useCallback(async () => {
    setError(null);
    setStatus('signing-in');
    try {
      await startLogin();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the Spotify login.');
      setStatus('signed-out');
    }
  }, []);

  const disconnect = useCallback(() => {
    clearSession();
    songId.current = null;
    setNowPlaying(null);
    setLyrics(null);
    setLyricsState('idle');
    setStatus('signed-out');
  }, []);

  const refreshConfig = useCallback(() => setConfigured(getClientId() !== ''), []);

  const track: LyricTrack | null =
    nowPlaying && lyrics?.kind === 'synced'
      ? {
          title: nowPlaying.title,
          artist: nowPlaying.artist,
          album: nowPlaying.album,
          duration: nowPlaying.durationMs,
          palette: palette ?? ['#f1f3f6', '#b9c7d7', '#9aa2ad'],
          lines: lyrics.lines,
        }
      : null;

  return { status, error, nowPlaying, idle, lyricsState, track, time, refreshConfig, connect, disconnect };
}
