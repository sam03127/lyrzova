import type { StyleProps } from '../lyric-types.js';
import { clamp01, currentWordIndex, wordProgress } from '../lyric-sync.js';
import { wordColor } from './word.js';
import s from './lyric-styles.module.css';

/**
 * Branches: a line draws itself, and each word lights a node on it.
 */
export function Branches({ track, time, lineIndex, theme }: StyleProps) {
  const line = track.lines[lineIndex];
  if (!line) return <div className={s.svgRoot} />;

  const n = line.words.length;
  const span = Math.max(1, n - 1);
  const pts = line.words.map((_, i) => ({
    x: 100 + (800 * i) / span,
    y: 250 + Math.sin(i * 1.3 + line.index) * 70,
  }));

  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < n; i += 1) {
    const mx = (pts[i - 1].x + pts[i].x) / 2;
    d += ` C ${mx} ${pts[i - 1].y}, ${mx} ${pts[i].y}, ${pts[i].x} ${pts[i].y}`;
  }

  const ci = currentWordIndex(line, time);
  const progress =
    ci < 0 ? 0 : n === 1 ? 1 : clamp01((ci + wordProgress(line.words[ci], time)) / span);
  const fs = theme.fontSize * 0.8;

  return (
    <div className={s.svgRoot}>
      <svg key={line.index} className={s.svg} viewBox="0 0 1000 500">
        <path d={d} fill="none" stroke={theme.secondary} strokeOpacity={0.3} strokeWidth={3} strokeLinecap="round" />
        <path
          d={d}
          pathLength={1}
          fill="none"
          stroke={theme.highlight}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray="1"
          strokeDashoffset={1 - progress}
          style={{ filter: `drop-shadow(0 0 6px ${theme.highlight})` }}
        />
        {line.words.map((w, i) => {
          const lit = time >= w.start;
          const above = i % 2 === 0;
          const ly = pts[i].y + (above ? -34 : 34 + fs * 0.7);
          return (
            <g key={i}>
              {lit && (
                <line
                  x1={pts[i].x}
                  y1={pts[i].y}
                  x2={pts[i].x}
                  y2={ly + (above ? 12 : -fs * 0.8)}
                  stroke={theme.highlight}
                  strokeOpacity={0.5}
                />
              )}
              <circle
                cx={pts[i].x}
                cy={pts[i].y}
                r={lit ? 11 : 6}
                fill={lit ? theme.highlight : theme.secondary}
                style={{ transition: 'r 0.2s ease', filter: lit ? `drop-shadow(0 0 8px ${theme.highlight})` : undefined }}
              />
              <text
                x={pts[i].x}
                y={ly}
                textAnchor="middle"
                fontSize={fs}
                className={s.svgText}
                fill={wordColor(w, time, theme)}
                opacity={lit ? 1 : 0.35}
              >
                {w.text}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
