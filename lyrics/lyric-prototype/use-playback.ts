import { useCallback, useEffect, useRef, useState } from 'react';

/** Playback state and controls for the demo or an externally synchronized player. */
export interface Playback {
  /** Current position in ms. */
  time: number;
  playing: boolean;
  /** Increments every time the track wraps around, i.e. "the next song starts". */
  loops: number;
  toggle: () => void;
  play: () => void;
  pause: () => void;
  seek: (ms: number) => void;
}

/**
 * A requestAnimationFrame clock that loops over a track of the given duration.
 * @param duration - track length in ms
 * @param externallyDriven - true when a media player supplies the current position
 * @returns the current time, play state and controls
 */
export function usePlayback(duration: number, active = true, initiallyPlaying = true, externallyDriven = false): Playback {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(initiallyPlaying);
  const [loops, setLoops] = useState(0);
  const last = useRef<number | null>(null);

  useEffect(() => {
    if (!active || !playing || externallyDriven) {
      last.current = null;
      return undefined;
    }
    let raf = 0;
    const tick = (now: number) => {
      if (last.current === null) {
        last.current = now;
      } else if (now - last.current >= 1000 / 60) {
        const dt = now - last.current;
        last.current = now;
        setTime((t) => {
          const next = t + dt;
          if (duration > 0 && next >= duration) {
            const completedLoops = Math.floor(next / duration);
            setLoops((loops) => loops + completedLoops);
            return next % duration;
          }
          return next;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, externallyDriven, playing, duration]);

  const toggle = useCallback(() => setPlaying((p) => !p), []);
  const play = useCallback(() => setPlaying(true), []);
  const pause = useCallback(() => setPlaying(false), []);
  const seek = useCallback((ms: number) => setTime(ms), []);

  return { time, playing, loops, toggle, play, pause, seek };
}
