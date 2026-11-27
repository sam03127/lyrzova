import { Word } from './word.js';
import type { StyleProps } from '../lyric-types.js';
import { seededRandom } from '../lyric-sync.js';
import s from './lyric-styles.module.css';

/** Four recent lyric lines settle into a readable stack. */
export function Stack({ track, time, lineIndex, theme }: StyleProps) {
  const lines = track.lines.filter((line) => line.index >= lineIndex - 3 && line.index <= lineIndex);
  return (
    <div className={s.stackScene}>
      {lines.map((line) => (
        <p key={line.index} className={line.index === lineIndex ? s.stackActive : s.stackPast}>
          {line.words.map((word, index) => (
            <span key={`${line.index}-${index}`}>
              {index > 0 && ' '}
              <Word word={word} time={time} theme={theme} />
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

/** Current words rise into view while preserving their source timing. */
export function Rise({ track, time, lineIndex, theme }: StyleProps) {
  const line = track.lines[lineIndex];
  if (!line) return <div className={s.riseScene} />;
  return (
    <div className={s.riseScene} key={line.index}>
      <p>
        {line.words.map((word, index) => (
          <span key={index}>
            {index > 0 && ' '}
            <Word word={word} time={time} theme={theme} className={s.riseWord} />
          </span>
        ))}
      </p>
    </div>
  );
}

/** The active word receives a small, typography-only scale accent. */
export function Pop({ track, time, lineIndex, theme }: StyleProps) {
  const line = track.lines[lineIndex];
  if (!line) return <div className={s.popScene} />;
  return (
    <div className={s.popScene} key={line.index}>
      <p>
        {line.words.map((word, index) => (
          <span key={index}>
            {index > 0 && ' '}
            <Word
              word={word}
              time={time}
              theme={theme}
              className={time >= word.start && time < word.end ? s.popWordActive : s.popWord}
            />
          </span>
        ))}
      </p>
    </div>
  );
}

/** A karaoke-style text sweep using the existing word timestamps. */
export function Karaoke({ track, time, lineIndex, theme }: StyleProps) {
  const line = track.lines[lineIndex];
  if (!line) return <div className={s.karaokeScene} />;
  return (
    <div className={s.karaokeScene} key={line.index}>
      <div className={s.karaokeTrack} aria-hidden="true" />
      <p>
        {line.words.map((word, index) => (
          <span key={index}>
            {index > 0 && ' '}
            <Word word={word} time={time} theme={theme} className={s.karaokeWord} />
          </span>
        ))}
      </p>
    </div>
  );
}

/** Words take stable, seeded positions around the current line. */
export function Scatter({ track, time, lineIndex, theme }: StyleProps) {
  const line = track.lines[lineIndex];
  if (!line) return <div className={s.scatterScene} />;
  const random = seededRandom(line.index + 581);
  const positions = line.words.map(() => ({
    x: 16 + random() * 68,
    y: 22 + random() * 56,
    rotation: (random() - 0.5) * 12,
  }));
  return (
    <div className={s.scatterScene} key={line.index}>
      {line.words.map((word, index) => (
        <span
          key={index}
          className={s.scatterWord}
          style={{
            left: `${positions[index].x}%`,
            top: `${positions[index].y}%`,
            transform: `translate(-50%, -50%) rotate(${positions[index].rotation}deg)`,
          }}
        >
          <Word word={word} time={time} theme={theme} />
        </span>
      ))}
    </div>
  );
}
