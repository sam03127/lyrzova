import type { StyleProps } from '../lyric-types.js';
import { iconFor } from '../word-icons.js';
import { Word } from './word.js';
import s from './lyric-styles.module.css';

/** Props shared by the two code variants. */
export interface CodestyleProps extends StyleProps {
  /** Show an icon beside every word that has one. */
  icons?: boolean;
}

/**
 * Codestyle: the lyric typed out as code, under a blinking red cursor.
 */
export function Codestyle({ track, time, lineIndex, theme, icons = false }: CodestyleProps) {
  const lines = track.lines.filter((l) => l.index <= lineIndex && l.index >= lineIndex - 3);
  const empty = lines.length === 0;

  return (
    <div className={s.codeScene}>
      <div className={s.codeWindow}>
        <div className={s.codeBar}>
          <span className={s.dot} style={{ background: '#ff5f57' }} />
          <span className={s.dot} style={{ background: '#febc2e' }} />
          <span className={s.dot} style={{ background: '#28c840' }} />
          <span style={{ marginLeft: '0.6em' }}>
            {track.title.toLowerCase().replace(/\s+/g, '-')}.lyrics.ts
          </span>
        </div>
        <div className={s.codeBody}>
          {empty && (
            <div className={s.codeLine}>
              <span className={s.ln}>1</span>
              <span>
                <span className={s.cursor} />
              </span>
            </div>
          )}
          {lines.map((line) => {
            const active = line.index === lineIndex;
            const words = active ? line.words.filter((w) => time >= w.start) : line.words;
            return (
              <div key={line.index} className={`${s.codeLine} ${active ? '' : s.codeLineDim}`}>
                <span className={s.ln}>{line.index + 1}</span>
                <span>
                  <span className={s.kw}>sing</span>
                  <span className={s.punct}>(&quot;</span>
                  {words.map((w, i) => {
                    const icon = icons ? iconFor(w.text) : undefined;
                    return (
                      <span key={i}>
                        {i > 0 ? ' ' : ''}
                        <Word word={w} time={time} theme={theme} />
                        {icon && <span className={s.icon}> {icon}</span>}
                      </span>
                    );
                  })}
                  {active && <span className={s.cursor} />}
                  {!active && <span className={s.punct}>&quot;);</span>}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Codestyle Visual: Codestyle, with icons beside the words that have one.
 */
export function CodestyleVisual(props: StyleProps) {
  return <Codestyle {...props} icons />;
}
