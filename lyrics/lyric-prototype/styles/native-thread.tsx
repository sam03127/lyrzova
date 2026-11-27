import type { StyleProps } from '../lyric-types.js';
import { Word } from './word.js';
import s from './lyric-styles.module.css';

/**
 * Native Design: the song as a message thread, a bubble for every line.
 */
export function NativeThread({ track, time, lineIndex, theme }: StyleProps) {
  const lines = track.lines.filter((l) => l.index <= lineIndex && l.index >= lineIndex - 3);
  const current = track.lines[lineIndex];
  const next = track.lines[lineIndex + 1];
  const typing = !!next && !!current && time >= current.end;

  return (
    <div className={s.threadScene}>
      <div className={s.thread}>
        <div className={s.threadHead}>
          {track.artist} · {track.title}
        </div>
        {lines.map((line) => {
          const right = line.index % 2 === 1;
          const active = line.index === lineIndex;
          const words = active ? line.words.filter((w) => time >= w.start) : line.words;
          return (
            <div key={line.index} className={`${s.bubbleRow} ${right ? s.bubbleRowRight : ''}`}>
              <div className={`${s.bubble} ${right ? s.bubbleRight : ''}`} style={{ opacity: active ? 1 : 0.7 }}>
                {words.map((w, i) => (
                  <Word key={i} word={w} time={time} theme={theme} />
                ))}
                {words.length === 0 && <span style={{ color: theme.secondary }}>…</span>}
              </div>
            </div>
          );
        })}
        {typing && (
          <div key={`t${next.index}`} className={`${s.bubbleRow} ${next.index % 2 === 1 ? s.bubbleRowRight : ''}`}>
            <div className={`${s.bubble} ${next.index % 2 === 1 ? s.bubbleRight : ''}`}>
              <span className={s.typing}>
                <span />
                <span />
                <span />
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
