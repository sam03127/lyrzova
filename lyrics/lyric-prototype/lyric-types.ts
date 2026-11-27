/** A single sung word with its timing, in milliseconds from the start of the track. */
export interface LyricWord {
  text: string;
  start: number;
  end: number;
}

/** A lyric line made of individually timed words. */
export interface LyricLine {
  index: number;
  text: string;
  start: number;
  end: number;
  words: LyricWord[];
}

/** A track with word-level lyric timings and an album palette. */
export interface LyricTrack {
  title: string;
  artist: string;
  album: string;
  /** Total length in milliseconds. */
  duration: number;
  /** Three colours pulled from the (imaginary) album cover: lyric, highlight, secondary. */
  palette: [string, string, string];
  lines: LyricLine[];
}

/** Resolved visual theme handed to every lyric style. */
export interface LyricTheme {
  lyric: string;
  highlight: string;
  secondary: string;
  fontFamily: string;
  /** Slider value, roughly the lyric size in px on a 1000px wide screen. */
  fontSize: number;
}

/** Props every lyric style receives. */
export interface StyleProps {
  track: LyricTrack;
  /** Playback time in ms, already shifted by the sync offset. */
  time: number;
  /** Index of the active line, or -1 before the first line. */
  lineIndex: number;
  theme: LyricTheme;
}

/** A word together with the line it belongs to. */
export interface FlatWord extends LyricWord {
  lineIndex: number;
}
