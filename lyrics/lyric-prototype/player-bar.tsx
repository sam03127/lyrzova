import type { LyricTrack } from './lyric-types.js';
import type { PlayerSkin } from './settings.js';
import type { Playback } from './use-playback.js';
import s from './app.module.css';

/** Props for {@link PlayerBar}. */
export interface PlayerBarProps {
  track: LyricTrack;
  playback: Playback;
  coverArtUrl?: string | null;
  externalPlayback?: boolean;
  skin?: PlayerSkin;
}

function fmt(ms: number): string {
  const sec = Math.floor(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

/**
 * Playback progress for the demo/manual clock or a provider-driven video.
 */
export function PlayerBar({ track, playback, coverArtUrl = null, externalPlayback = false, skin = 'classic' }: PlayerBarProps) {
  return (
    <div className={s.player} data-skin={skin} data-playing={playback.playing}>
      {externalPlayback ? (
        <span className={s.externalStatus}>Synced to video</span>
      ) : (
        <button type="button" className={s.playBtn} onClick={playback.toggle} aria-label={playback.playing ? 'Pause' : 'Play'}>
          {playback.playing ? '❚❚' : '▶'}
        </button>
      )}
      {skin === 'cassette' && (
        <div className={s.cassetteDeck} aria-hidden="true">
          <div className={s.cassetteLabel}>{track.title}</div>
          <div className={s.cassetteReels}><i /><i /></div>
        </div>
      )}
      {skin === 'cd' && (
        <div className={s.cdDisc} aria-hidden="true"><i /></div>
      )}
      {skin === 'neon' && <span className={s.neonSign} aria-hidden="true">NOW PLAYING</span>}
      {coverArtUrl && <img className={s.playerArtwork} src={coverArtUrl} alt={`${track.title} album artwork`} decoding="async" />}
      <div className={s.trackInfo}>
        <b>{track.title}</b>
        <span>{track.artist}</span>
      </div>
      <span className={s.time}>{fmt(playback.time)}</span>
      <input
        className={s.scrub}
        type="range"
        min={0}
        max={track.duration}
        value={playback.time}
        onChange={(e) => playback.seek(Number(e.target.value))}
        aria-label="Seek"
        disabled={externalPlayback}
      />
      <span className={s.time}>{fmt(track.duration)}</span>
    </div>
  );
}
