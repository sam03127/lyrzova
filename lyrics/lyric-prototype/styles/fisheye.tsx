import { useMemo } from 'react';
import type { StyleProps } from '../lyric-types.js';
import { currentFlatIndex, flattenWords } from '../lyric-sync.js';
import { iconFor } from '../word-icons.js';
import { Word } from './word.js';
import s from './lyric-styles.module.css';

const SCALE_X = [0.5, 0.78, 1.25, 0.78, 0.5];
const SCALE_Y = [0.4, 0.62, 1.25, 0.62, 0.4];
const OPACITY = [0, 0.55, 1, 0.55, 0];

/** Props shared by the two fisheye variants. */
export interface FisheyeProps extends StyleProps {
  /** Show an icon beside every word that has one. */
  icons?: boolean;
}

/**
 * Fisheye: a tight stack of three words, bulging through a lens.
 */
export function Fisheye({ track, time, theme, icons = false }: FisheyeProps) {
  const flat = useMemo(() => flattenWords(track), [track]);
  const center = Math.max(0, currentFlatIndex(flat, time));

  return (
    <div className={s.fishScene}>
      <div className={s.lens} />
      {[-2, -1, 0, 1, 2].map((o, slot) => {
        const idx = center + o;
        const word = flat[idx];
        if (!word) return null;
        const icon = icons ? iconFor(word.text) : undefined;
        const style = {
          transform: `translate(-50%, -50%) translateY(${o * 1.5}em) scale(${SCALE_X[slot]}, ${SCALE_Y[slot]})`,
          opacity: OPACITY[slot],
          filter: o === 0 ? 'none' : 'blur(0.8px)',
          transition: 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.35s ease',
        };
        return (
          <div key={idx} className={s.fishWord} style={style}>
            <Word word={word} time={time} theme={theme} />
            {icon && <span className={s.icon}>{icon}</span>}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Fisheye Visual: Fisheye, with icons beside the words that have one.
 */
export function FisheyeVisual(props: StyleProps) {
  return <Fisheye {...props} icons />;
}
