import type { StyleProps } from '../lyric-types.js';
import { wordProgress } from '../lyric-sync.js';
import { Word } from './word.js';
import s from './lyric-styles.module.css';

/**
 * Cinematic: large editorial type with masked word reveals, depth and a timed light sweep.
 */
export function Cinematic({ track, time, lineIndex, theme }: StyleProps) {
  const line = track.lines[lineIndex];
  const previous = track.lines[lineIndex - 1];
  const next = track.lines[lineIndex + 1];

  if (!line) {
    return (
      <div className={s.cinematicScene}>
        <div className={s.cinematicTopLine}>{track.artist}</div>
        <div className={s.cinematicTitle}>{track.title}</div>
      </div>
    );
  }

  const activeIndex = line.words.findIndex((word) => time >= word.start && time < word.end);
  const activeWord = activeIndex >= 0 ? line.words[activeIndex] : null;
  const progress = activeWord
    ? Math.round(wordProgress(activeWord, time) * 100)
    : time >= line.end ? 100 : 0;

  return (
    <div className={s.cinematicScene}>
      <div className={s.cinematicTopLine}>
        <span>{track.artist}</span>
        <span>{track.album}</span>
      </div>
      {previous && <div className={s.cinematicPrevious}>{previous.text}</div>}
      <div key={line.index} className={s.cinematicFrame} style={{ ['--line-progress' as string]: `${progress}%` }}>
        <div className={s.cinematicKicker}>Now playing</div>
        <div className={s.cinematicLine}>
          {line.words.map((word, index) => (
            <span
              key={`${line.index}-${index}`}
              className={s.cinematicWordWrap}
              style={{ ['--word-index' as string]: index }}
            >
              <span className={`${s.cinematicMask} ${time >= word.start ? s.cinematicMaskOpen : ''}`}>
                <Word word={word} time={time} theme={theme} className={s.cinematicWord} />
              </span>
            </span>
          ))}
        </div>
        <div className={s.cinematicProgress} aria-hidden="true">
          <i />
        </div>
      </div>
      {next && <div className={s.cinematicNext}>{next.text}</div>}
    </div>
  );
}
