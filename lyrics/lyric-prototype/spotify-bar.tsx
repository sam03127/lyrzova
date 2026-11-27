import type { SpotifyPlayback } from './use-spotify.js';
import s from './app.module.css';

/** Props for {@link SpotifyBar}. */
export interface SpotifyBarProps {
  spotify: SpotifyPlayback;
}

function fmt(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

/**
 * Now-playing bar for Spotify: cover, title, a live progress line and a disconnect button.
 */
export function SpotifyBar({ spotify }: SpotifyBarProps) {
  const np = spotify.nowPlaying;
  const pct = np ? Math.min(100, (spotify.time / np.durationMs) * 100) : 0;

  return (
    <div className={s.player}>
      {np?.artUrl ? <img className={s.cover} src={np.artUrl} alt="" /> : <div className={s.cover} />}
      <div className={s.trackInfo}>
        <b>{np ? np.title : 'Nothing playing'}</b>
        <span>{np ? np.artist : spotify.status === 'connected' ? 'Start a song in Spotify' : 'Spotify is not connected'}</span>
      </div>
      <span className={s.time}>{fmt(np ? spotify.time : 0)}</span>
      <div className={s.progress} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Song progress">
        <i style={{ width: `${pct}%` }} />
      </div>
      <span className={s.time}>{fmt(np?.durationMs ?? 0)}</span>
      {spotify.status === 'connected' && (
        <button type="button" className={s.ghostBtn} onClick={spotify.disconnect}>
          Disconnect
        </button>
      )}
    </div>
  );
}
