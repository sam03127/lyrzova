import { useEffect, useMemo, useRef, useState } from 'react';
import type { LyricLine, LyricTheme, LyricTrack } from './lyric-types.js';
import { clamp01, findLineIndex, getStanzaIndex, wordProgress } from './lyric-sync.js';
import { getLyricMood, getMoodPalette } from './lyric-mood.js';
import { getLyricEmojis } from './styles/lyricEmoji.js';
import { STYLES, type StyleDef } from './styles/registry.js';
import type { Settings } from './settings.js';
import { getFontPalette, getStanzaFont } from './settings.js';
import type { GlowProfile, LiquidPreset } from './settings.js';
import { PremiumEffects } from './premium-effects.js';
import { LyricParticlesBackground } from './styles/lyric-particles-background.js';
import { Visualizer } from './styles/visualizer.js';
import { EdgeLight } from './edge-light.js';
import s from './app.module.css';
import ls from './styles/lyric-styles.module.css';

/** Props for {@link Stage}. */
export interface StageProps {
  style: StyleDef;
  track: LyricTrack;
  time: number;
  playing: boolean;
  theme: LyricTheme;
  /** Which of the mock displays are enabled. */
  displays: boolean[];
  settings: Settings;
  stanzaAdaptive?: boolean;
  coverPalette?: LyricTrack['palette'] | null;
  coverArtUrl?: string | null;
}

const COVER_INTRO_DURATION_MS = 3_000;
const COVER_INTRO_FADE_MS = 900;

interface StanzaPresentation {
  styleId: string;
  liquid: LiquidPreset;
  glow: GlowProfile;
  accent: string;
  size: number;
}

const STANZA_PRESENTATIONS: StanzaPresentation[] = [
  { styleId: 'cinematic', liquid: 'soft-underwater', glow: 'platinum', accent: '#c6ccd5', size: 48 },
  { styleId: 'ship', liquid: 'fluid-wave', glow: 'aurora', accent: '#afc0d3', size: 42 },
  { styleId: 'fisheye', liquid: 'chrome-ripple', glow: 'platinum', accent: '#d0d5dd', size: 52 },
  { styleId: 'codestyle', liquid: 'liquid-glass', glow: 'platinum', accent: '#b8c2ce', size: 38 },
  { styleId: 'branches', liquid: 'dream-distortion', glow: 'platinum', accent: '#c6ced8', size: 44 },
  { styleId: 'web', liquid: 'deep-liquid', glow: 'platinum', accent: '#bbc4ce', size: 40 },
  { styleId: 'constellation', liquid: 'soft-underwater', glow: 'aurora', accent: '#afc2d9', size: 43 },
];

const STYLES_BY_ID = new Map(STYLES.map((item) => [item.id, item]));

/**
 * A clean canvas with the lyric layer on it, one per enabled display.
 */
const FIXED_STYLE_IDS = new Set([
  'constellation', 'stack', 'rise', 'pop', 'karaoke', 'scatter',
  'three-d-roller', 'three-d-slice', 'three-d-orbit', 'three-d-shockwave', 'three-d-glass', 'three-d-stack',
]);

export function Stage({ style, track, time, playing = false, theme, displays, settings, stanzaAdaptive = false, coverPalette = null, coverArtUrl = null }: StageProps) {
  const lineIndex = findLineIndex(track, time);
  const activeLine = useMemo(
    () => track.lines.find((line) => line.index === lineIndex),
    [track, lineIndex],
  );
  const activeWord = activeLine?.words.find((word) => time >= word.start && time < word.end);
  const lyricProgress = activeWord ? wordProgress(activeWord, time) : 0;
  const stanzaIndex = useMemo(() => getStanzaIndex(track, lineIndex), [track, lineIndex]);
  const presentation = STANZA_PRESENTATIONS[stanzaIndex % STANZA_PRESENTATIONS.length];
  const adaptiveStyle = stanzaAdaptive && !FIXED_STYLE_IDS.has(style.id)
    ? STYLES_BY_ID.get(presentation.styleId) ?? style
    : style;
  const Style = adaptiveStyle.Component;
  const mood = useMemo(() => getLyricMood(activeLine?.text ?? ''), [activeLine]);
  const moodTheme = useMemo(() => settings.moodSync
    ? { ...theme, ...getMoodPalette(mood) }
    : theme, [mood, settings.moodSync, theme]);
  const font = stanzaAdaptive
    ? getStanzaFont(settings.fontId, stanzaIndex)
    : null;
  const fontPalette = font ? getFontPalette(font.id) : moodTheme;
  const adaptiveTheme: LyricTheme = useMemo(() => stanzaAdaptive
    ? {
        ...moodTheme,
        lyric: settings.moodSync
          ? `color-mix(in srgb, ${moodTheme.lyric} 52%, ${fontPalette.lyric} 48%)`
          : `color-mix(in srgb, ${fontPalette.lyric} 86%, ${presentation.accent} 14%)`,
        highlight: settings.moodSync
          ? `color-mix(in srgb, ${moodTheme.highlight} 52%, ${fontPalette.highlight} 48%)`
          : `color-mix(in srgb, ${fontPalette.highlight} 82%, ${presentation.accent} 18%)`,
        secondary: settings.moodSync
          ? `color-mix(in srgb, ${moodTheme.secondary} 58%, ${fontPalette.secondary} 42%)`
          : `color-mix(in srgb, ${fontPalette.secondary} 80%, ${presentation.accent} 20%)`,
        fontFamily: font?.family ?? moodTheme.fontFamily,
        fontSize: presentation.size,
      }
    : moodTheme, [font, fontPalette.highlight, fontPalette.lyric, fontPalette.secondary, moodTheme, presentation, settings.moodSync, stanzaAdaptive]);
  const adaptiveSettings: Settings = useMemo(() => stanzaAdaptive
    ? {
        ...settings,
        liquidPreset: presentation.liquid,
        glowProfile: presentation.glow,
      }
    : settings, [presentation, settings, stanzaAdaptive]);
  const active = useMemo(() => displays.map((on, i) => (on ? i : -1)).filter((i) => i >= 0), [displays]);
  return (
    <div className={s.displays} data-count={active.length}>
      {active.length === 0 && <div className={s.noDisplay}>All displays are off — turn one on in Settings.</div>}
      {active.map((i) => (
        <DisplayCanvas
          key={i}
          index={i}
          styleId={adaptiveStyle.id}
          style={Style}
          track={track}
          time={time}
          lineIndex={lineIndex}
          stanzaAdaptive={stanzaAdaptive}
          stanzaIndex={stanzaAdaptive ? stanzaIndex : 0}
          theme={adaptiveTheme}
          mood={mood}
          settings={adaptiveSettings}
          coverPalette={coverPalette}
          coverArtUrl={coverArtUrl}
          lyricProgress={lyricProgress}
          playing={playing}
        />
      ))}
    </div>
  );
}

interface DisplayCanvasProps {
  index: number;
  styleId: string;
  style: StyleDef['Component'];
  track: LyricTrack;
  time: number;
  playing: boolean;
  lineIndex: number;
  stanzaAdaptive: boolean;
  stanzaIndex: number;
  theme: LyricTheme;
  mood: ReturnType<typeof getLyricMood>;
  settings: Settings;
  coverPalette: LyricTrack['palette'] | null;
  coverArtUrl: string | null;
  lyricProgress: number;
}

interface LyricEmojiAccentsProps {
  track: LyricTrack;
  time: number;
  lineIndex: number;
}

function LyricEmojiAccents({ track, time, lineIndex }: LyricEmojiAccentsProps) {
  const position = track.lines.findIndex((line) => line.index === lineIndex);
  const currentLine = position >= 0 ? track.lines[position] : undefined;
  const previousLine = position > 0 ? track.lines[position - 1] : undefined;
  const candidates = useMemo(
    () => [previousLine, currentLine]
      .filter((line): line is LyricLine => line !== undefined)
      .map((line) => ({ line, emojis: getLyricEmojis(line.text, 2) })),
    [currentLine, previousLine],
  );

  if (candidates.every(({ emojis }) => emojis.length === 0)) return null;

  return (
    <div className={ls.lyricEmojiOverlay} aria-hidden="true">
      {candidates.flatMap(({ line, emojis }) => {
        const opacity = Math.min(
          clamp01((time - (line.start - 180)) / 240),
          clamp01((line.end + 360 - time) / 360),
        );
        const exiting = line.index !== lineIndex;
        return emojis.map((emoji, index) => (
          <span
            key={`${line.index}-${emoji}-${index}`}
            className={[
              ls.lyricEmojiAccent,
              opacity > 0 ? ls.lyricEmojiAccentVisible : '',
            ].filter(Boolean).join(' ')}
            data-position={index}
            data-exiting={exiting}
            style={{ opacity }}
          >
            {emoji}
          </span>
        ));
      })}
    </div>
  );
}

function DisplayCanvas({ index, styleId, style: Style, track, time, playing, lineIndex, stanzaAdaptive, stanzaIndex, theme, mood, settings, coverPalette, coverArtUrl, lyricProgress }: DisplayCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState('');
  const coverIntroVisible = !!coverArtUrl && !playing && time === 0;
  const showCoverIntro = !!coverArtUrl && time < COVER_INTRO_DURATION_MS + COVER_INTRO_FADE_MS;
  const liveMoodPalette = getMoodPalette(mood);
  const edgeMoodPalette: LyricTrack['palette'] | null = settings.moodSync
    ? [liveMoodPalette.lyric, liveMoodPalette.highlight, liveMoodPalette.secondary]
    : null;
  const lyricContent = (
    <div
      key={FIXED_STYLE_IDS.has(styleId) ? styleId : stanzaAdaptive ? stanzaIndex : lineIndex}
      className={ls.root}
      data-style={styleId}
      data-mood={mood}
      data-stanza={stanzaIndex % 7}
      style={{
        ['--fs' as string]: theme.fontSize,
        ['--scene-accent' as string]: theme.highlight,
        fontFamily: theme.fontFamily,
        color: theme.lyric,
      }}
    >
      <Style track={track} time={time} lineIndex={lineIndex} theme={theme} />
    </div>
  );

  useEffect(() => {
    const updateFullscreen = () => setIsFullscreen(document.fullscreenElement === canvasRef.current);
    document.addEventListener('fullscreenchange', updateFullscreen);
    return () => document.removeEventListener('fullscreenchange', updateFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    setFullscreenError('');
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      if (document.fullscreenElement === canvas) {
        await document.exitFullscreen();
      } else {
        if (typeof canvas.requestFullscreen !== 'function') {
          throw new Error('Fullscreen is not supported by this browser.');
        }
        await canvas.requestFullscreen();
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setFullscreenError(`Could not change fullscreen mode: ${reason}`);
    }
  };

  return (
    <div ref={canvasRef} className={s.desktop}>
      <div className={s.desktopTag}>Display {index + 1}</div>
      <button
        type="button"
        className={s.fullscreenButton}
        onClick={() => void toggleFullscreen()}
        aria-label={isFullscreen ? 'Exit lyrics fullscreen' : 'Show lyrics fullscreen'}
        aria-pressed={isFullscreen}
      >
        {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
      </button>
      {fullscreenError && <div className={s.fullscreenError} role="alert">{fullscreenError}</div>}
      {isFullscreen && (
        <EdgeLight settings={settings} trackPalette={track.palette} coverPalette={coverPalette} moodPalette={edgeMoodPalette} />
      )}
      <div className={ls.stage} data-audio-stage="" data-lyric-line={lineIndex}>
        <div
          className={ls.backdrop}
          data-audio-background=""
          data-style={styleId}
          data-mood={mood}
          data-stanza={stanzaIndex % 7}
          style={{
            ['--scene-accent' as string]: theme.highlight,
          }}
          aria-hidden="true"
        >
          {isFullscreen && <LyricParticlesBackground palette={liveMoodPalette} progress={lyricProgress} playing={playing} stage />}
          <Visualizer id={settings.visualizerId} color={theme.highlight} secondary={theme.secondary} playing={playing} />
        </div>
        {styleId === 'constellation' ? lyricContent : (
          <PremiumEffects
            id={`premium-liquid-${index}`}
            liquid={settings.liquidPreset}
            glow={settings.glowProfile}
            accent={theme.highlight}
            applyFilter={false}
            showAmbient={false}
          >
            {lyricContent}
          </PremiumEffects>
        )}
        {styleId !== 'constellation' && (
          <LyricEmojiAccents track={track} time={time} lineIndex={lineIndex} />
        )}
        {showCoverIntro && coverArtUrl && (
          <div
            className={ls.coverIntro}
            data-visible={coverIntroVisible}
            aria-hidden={!coverIntroVisible}
          >
            <img className={ls.coverIntroImage} src={coverArtUrl} alt="" />
            <div className={ls.coverIntroShade} />
            <div className={ls.coverIntroCopy}>
              <span>{track.artist}</span>
              <h2>{track.title}</h2>
            </div>
          </div>
        )}
        {!coverIntroVisible && coverArtUrl && (
          <div className={ls.coverCorner} aria-hidden="true">
            <img src={coverArtUrl} alt="" />
          </div>
        )}
      </div>
    </div>
  );
}
