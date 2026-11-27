import type { StyleProps } from '../lyric-types.js';
import { clamp01 } from '../lyric-sync.js';
import { wordColor } from './word.js';
import s from './lyric-styles.module.css';

const CX = 500;
const CY = 250;
const RX = 250;
const RY = 150;
const RINGS = [0.34, 0.62, 0.9];

/**
 * Web: each line spun into a spider's web, a strand for every word.
 */
export function Web({ track, time, lineIndex, theme }: StyleProps) {
  const line = track.lines[lineIndex];
  if (!line) return <div className={s.svgRoot} />;

  const n = line.words.length;
  const m = Math.max(n, 6);
  const fs = theme.fontSize * 0.65;
  const started = time >= line.start - 300;

  const strands = Array.from({ length: m }, (_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / m;
    const word = line.words[i];
    const growth = word
      ? clamp01((time - word.start + 80) / Math.max(180, (word.end - word.start) * 0.6))
      : started
        ? 1
        : 0;
    return { angle, word, growth, cos: Math.cos(angle), sin: Math.sin(angle) };
  });

  const at = (i: number, r: number) => ({
    x: CX + strands[i].cos * RX * r,
    y: CY + strands[i].sin * RY * r,
  });

  return (
    <div className={s.svgRoot}>
      <svg key={line.index} className={s.svg} viewBox="0 0 1000 500">
        {strands.map((st, i) => {
          const end = at(i, st.growth);
          return (
            <line
              key={`s${i}`}
              x1={CX}
              y1={CY}
              x2={end.x}
              y2={end.y}
              stroke={st.word ? theme.highlight : theme.secondary}
              strokeOpacity={st.word ? 0.9 : 0.3}
              strokeWidth={st.word ? 2.5 : 1.2}
              style={st.word ? { filter: `drop-shadow(0 0 4px ${theme.highlight})` } : undefined}
            />
          );
        })}
        {RINGS.flatMap((r) =>
          strands.map((st, i) => {
            const j = (i + 1) % m;
            const nx = strands[j];
            if (Math.min(st.growth, nx.growth) < r) return null;
            const a = at(i, r);
            const b = at(j, r);
            const mid = { x: CX + ((a.x + b.x) / 2 - CX) * 0.88, y: CY + ((a.y + b.y) / 2 - CY) * 0.88 };
            const lit = !!st.word && !!nx.word;
            return (
              <path
                key={`r${r}-${i}`}
                d={`M ${a.x} ${a.y} Q ${mid.x} ${mid.y} ${b.x} ${b.y}`}
                fill="none"
                stroke={lit ? theme.highlight : theme.secondary}
                strokeOpacity={lit ? 0.6 : 0.25}
                strokeWidth={1.3}
              />
            );
          }),
        )}
        {strands.map((st, i) => {
          if (!st.word || time < st.word.start) return null;
          const tip = at(i, 1.12);
          const anchor = st.cos > 0.3 ? 'start' : st.cos < -0.3 ? 'end' : 'middle';
          const dy = st.sin > 0.3 ? fs * 0.8 : st.sin < -0.3 ? -4 : fs * 0.3;
          return (
            <text
              key={`t${i}`}
              x={tip.x}
              y={tip.y + dy}
              textAnchor={anchor}
              fontSize={fs}
              className={s.svgText}
              fill={wordColor(st.word, time, theme)}
            >
              {st.word.text}
            </text>
          );
        })}
        <circle cx={CX} cy={CY} r={5} fill={theme.highlight} />
      </svg>
    </div>
  );
}
