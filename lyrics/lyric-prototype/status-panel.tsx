import { useState } from 'react';
import type { SpotifyPlayback } from './use-spotify.js';
import s from './app.module.css';

/** Props for {@link StatusPanel}. */
export interface StatusPanelProps {
  /** Live Spotify connection. */
  spotify: SpotifyPlayback;
  /** Lyric shift in ms; negative shows lyrics earlier, positive later. */
  offset: number;
  onOffset: (ms: number) => void;
}

interface Check {
  label: string;
  ok: boolean;
}

/**
 * Spotify and Apple Music each get a dot. Click one for a checklist of why lyrics may be missing,
 * plus a control to shift the lyrics earlier or later for the song that is playing.
 */
export function StatusPanel({ spotify, offset, onOffset }: StatusPanelProps) {
  const [open, setOpen] = useState<'spotify' | 'apple' | null>(null);
  const connected = spotify.status === 'connected';
  const playing = connected && !!spotify.nowPlaying;
  const dot = playing ? s.dotGreen : connected ? s.dotAmber : s.dotGrey;

  const checks: Check[] = [
    { label: 'Spotify is connected', ok: connected },
    { label: playing ? `Playing: ${spotify.nowPlaying?.title}` : 'A song is playing', ok: playing },
    { label: 'Synced lyrics found', ok: spotify.lyricsState === 'synced' },
  ];

  return (
    <div className={s.status}>
      <button type="button" className={s.dotBtn} onClick={() => setOpen(open === 'spotify' ? null : 'spotify')} aria-expanded={open === 'spotify'}>
        <i className={dot} /> Spotify
      </button>
      <button type="button" className={s.dotBtn} onClick={() => setOpen(open === 'apple' ? null : 'apple')} aria-expanded={open === 'apple'}>
        <i className={s.dotGrey} /> Apple Music
      </button>
      {open === 'apple' && (
        <div className={s.popover} role="dialog" aria-label="Apple Music">
          <strong>Apple Music</strong>
          <p className={s.popNote}>Apple Music support is coming. Spotify works today.</p>
        </div>
      )}
      {open === 'spotify' && (
        <div className={s.popover} role="dialog" aria-label="Lyrics checklist">
          <strong>Spotify</strong>
          <ul>
            {checks.map((c) => (
              <li key={c.label}>
                <span className={c.ok ? s.ok : s.bad}>{c.ok ? '✓' : '✕'}</span> {c.label}
              </li>
            ))}
          </ul>
          <div className={s.offsetRow}>
            <span>Lyric timing</span>
            <button type="button" onClick={() => onOffset(offset - 100)} aria-label="Lyrics earlier">
              − 0.1s
            </button>
            <b>{offset === 0 ? '0s' : `${offset > 0 ? '+' : ''}${(offset / 1000).toFixed(1)}s`}</b>
            <button type="button" onClick={() => onOffset(offset + 100)} aria-label="Lyrics later">
              + 0.1s
            </button>
          </div>
          <p className={s.popNote}>Words late? Press − to show them earlier. Resets on the next song.</p>
        </div>
      )}
    </div>
  );
}
