import type { CSSProperties } from 'react';
import type { LyricTheme, LyricWord } from '../lyric-types.js';
import { wordProgress } from '../lyric-sync.js';
import s from './lyric-styles.module.css';

/**
 * Plain colour for a word at a given time — used by SVG text.
 * Unsung words are dim, the word being sung is highlighted, sung words settle into the lyric colour.
 */
export function wordColor(word: LyricWord, time: number, theme: LyricTheme): string {
  if (time < word.start) return theme.secondary;
  if (time >= word.end) return theme.lyric;
  return theme.highlight;
}

/**
 * Inline style that lights a word the instant it is sung, sweeping the highlight across it.
 * @param word - the timed word
 * @param time - playback time in ms
 * @param theme - resolved colours
 */
export function wordStyle(word: LyricWord, time: number, theme: LyricTheme): CSSProperties {
  const pct = wordProgress(word, time) * 100;
  const featherStart = Math.max(0, pct - 7);
  const featherEnd = Math.min(100, pct + 2);
  return {
    backgroundImage: `linear-gradient(90deg, ${theme.highlight} 0%, ${theme.highlight} ${featherStart}%, ${theme.secondary} ${pct}%, transparent ${featherEnd}%, transparent 100%)`,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    color: 'transparent',
  };
}

/** Props for {@link Word}. */
export interface WordProps {
  word: LyricWord;
  time: number;
  theme: LyricTheme;
  className?: string;
}

/**
 * A single lyric word that lights up in time with the song.
 */
export function Word({ word, time, theme, className }: WordProps) {
  const active = time >= word.start && time < word.end;
  const classes = [s.word, className, active ? s.wordSinging : ''].filter(Boolean).join(' ');
  const color = time >= word.end ? theme.lyric : theme.secondary;
  const opacity = time < word.start ? 0.5 : 1;
  return (
    <span className={classes}>
      <span className={s.wordBase} style={{ color, opacity }}>{word.text}</span>
      {active && (
        <span className={s.wordIllumination} style={wordStyle(word, time, theme)} aria-hidden="true">
          {word.text}
        </span>
      )}
    </span>
  );
}
