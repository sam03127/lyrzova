import type { StyleProps } from '../lyric-types.js';
import { Word } from './word.js';
import s from './lyric-styles.module.css';

/**
 * Ship: words land one by one on a wall that drifts in 3D.
 */
export function Ship({ track, time, lineIndex, theme }: StyleProps) {
  const lines = track.lines.filter((l) => l.index >= lineIndex - 3 && l.index <= lineIndex + 1);

  return (
    <div className={s.shipScene}>
      <div className={s.shipWall}>
        {lines.map((line) => {
          const rel = line.index - lineIndex;
          const opacity = rel > 0 ? 1 : [1, 0.55, 0.28, 0][-rel];
          const side = line.index % 2 === 0 ? -1 : 1;
          const transform = `translateY(calc(-50% + ${rel * 1.55}em)) translateX(${side * (rel === 0 ? 0 : 3)}%) translateZ(${
            rel * -140
          }px) rotateZ(${side * (rel === 0 ? 0 : 1.5)}deg)`;
          return (
            <div key={line.index} className={s.shipLine} style={{ transform, opacity }}>
              {line.words.map((w, i) => (
                <span key={i} className={`${s.shipWord} ${time >= w.start ? s.landed : ''}`}>
                  <Word word={w} time={time} theme={theme} />
                </span>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
