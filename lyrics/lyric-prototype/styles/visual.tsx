import type { StyleProps } from '../lyric-types.js';
import { iconFor } from '../word-icons.js';
import { Word } from './word.js';
import s from './lyric-styles.module.css';

/**
 * Visual: a centred stack, with an icon for every word that has one.
 */
export function Visual({ track, time, lineIndex, theme }: StyleProps) {
  const line = track.lines[lineIndex];
  const prev = track.lines[lineIndex - 1];

  return (
    <div className={s.visualScene}>
      <div className={s.visualPrev} style={{ color: theme.secondary }}>
        {prev?.text}
      </div>
      {line && (
        <div key={line.index} className={s.visualLine}>
          {line.words.map((w, i) => {
            const icon = iconFor(w.text);
            return (
              <span key={i} className={s.visualWord}>
                <span className={`${s.visualIcon} ${icon && time >= w.start ? s.visualIconOn : ''}`}>{icon ?? ' '}</span>
                <Word word={w} time={time} theme={theme} />
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
