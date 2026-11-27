import { useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_TRACK } from './demo-track.js';
import { DEFAULT_SETTINGS, LYRIC_FONT_OPTIONS, resolveTheme, type Settings, type WidgetId } from './settings.js';
import { usePlayback } from './use-playback.js';
import { useAudioReactiveBackground } from './use-audio-reactive-background.js';
import { useWakeLock } from './use-wake-lock.js';
import { findLineIndex, wordProgress } from './lyric-sync.js';
import { getLyricMood, getMoodPalette } from './lyric-mood.js';
import { STYLES } from './styles/registry.js';
import { Stage } from './stage.js';
import { StylePicker } from './style-picker.js';
import { SettingsPanel } from './settings-panel.js';
import { PlayerBar } from './player-bar.js';
import { SearchPanel } from './search-panel.js';
import type { LyricTrack } from './lyric-types.js';
import { DEFAULT_PROMO_PROJECT, PromoStudio, type PromoProject } from './promo-studio.js';
import { LyricParticlesBackground } from './styles/lyric-particles-background.js';
import { paletteFromImage, type Palette } from './album-palette.js';
import { EdgeLight } from './edge-light.js';
import { CursorTrail, WidgetDock } from './experience-widgets.js';
import logoUrl from './lyrzova-logo.jpg';
import s from './app.module.css';

type Source = 'search' | 'demo';
const WIDGET_IDS = new Set<WidgetId>(['now-playing', 'stats', 'calendar', 'weather', 'system', 'disk']);

function normalizeSettings(value: Partial<Settings>): Settings {
  const displays = Array.isArray(value.displays) && value.displays.every((display) => typeof display === 'boolean')
    ? value.displays
    : DEFAULT_SETTINGS.displays;
  const widgets = Array.isArray(value.widgets)
    ? value.widgets.filter((widget): widget is WidgetId => WIDGET_IDS.has(widget))
    : DEFAULT_SETTINGS.widgets;
  return {
    ...DEFAULT_SETTINGS,
    ...value,
    fontId: LYRIC_FONT_OPTIONS.some((font) => font.id === value.fontId) ? value.fontId : DEFAULT_SETTINGS.fontId,
    displays: [...displays],
    widgets: [...widgets],
  };
}

/**
 * LYRZOVA: search lyrics, follow YouTube playback automatically or sync other players
 * manually, and preview every style on a built-in track.
 */
export function LyricPrototype() {
  const appRef = useRef<HTMLDivElement>(null);
  const audioReactive = useAudioReactiveBackground(appRef);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'LYRZOVA';
    return () => {
      document.title = previousTitle;
    };
  }, []);
  const [source, setSource] = useState<Source>('search');
  const [viewMode, setViewMode] = useState<'lyrics' | 'promo'>('lyrics');
  const isDemo = source === 'demo';
  const [searchTrack, setSearchTrack] = useState<LyricTrack | null>(null);
  const [coverArtUrl, setCoverArtUrl] = useState<string | null>(null);
  const [coverPalette, setCoverPalette] = useState<Palette | null>(null);
  const [promoProject, setPromoProject] = useState<PromoProject>(DEFAULT_PROMO_PROJECT);
  const [youtubeSync, setYoutubeSync] = useState(false);
  const demo = usePlayback(DEMO_TRACK.duration, isDemo || (viewMode === 'promo' && !searchTrack));
  const searchPlayback = usePlayback(searchTrack?.duration ?? 180_000, !isDemo && !!searchTrack, false, youtubeSync);
  const [styleId, setStyleId] = useState(STYLES[0].id);
  const [pinned, setPinned] = useState<string[]>(['cinematic', 'ship', 'fisheye', 'native', 'constellation']);
  const [storedSettings, setStoredSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const settings = useMemo(() => normalizeSettings(storedSettings), [storedSettings]);
  const [tab, setTab] = useState<'styles' | 'settings'>('styles');
  const [offset, setOffset] = useState(0);

  const track = isDemo ? DEMO_TRACK : searchTrack;
  const playback = isDemo ? demo : searchPlayback;
  const isPromo = viewMode === 'promo';
  const promoTrack = track ?? DEMO_TRACK;
  const promoPlayback = track ? playback : demo;
  const playerTrack = isPromo ? promoTrack : track;
  const songKey = isDemo ? `demo-${demo.loops}` : searchTrack ? `${searchTrack.title}-${searchTrack.artist}` : null;

  useEffect(() => setOffset(0), [songKey]);

  useEffect(() => {
    if (!coverArtUrl) {
      setCoverPalette(null);
      return undefined;
    }

    let cancelled = false;
    setCoverPalette(null);
    void paletteFromImage(coverArtUrl).then((palette) => {
      if (!cancelled) setCoverPalette(palette);
    });
    return () => {
      cancelled = true;
    };
  }, [coverArtUrl]);

  const style = STYLES.find((st) => st.id === styleId) ?? STYLES[0];
  const theme = useMemo(() => resolveTheme(settings, track ?? DEMO_TRACK), [settings, track]);
  const activePlaybackTrack = track ?? DEMO_TRACK;
  const activeLineIndex = findLineIndex(activePlaybackTrack, playback.time - offset);
  const activeLine = activePlaybackTrack.lines.find((line) => line.index === activeLineIndex);
  const activeWord = activeLine?.words.find((word) => playback.time - offset >= word.start && playback.time - offset < word.end);
  const lyricProgress = activeWord ? wordProgress(activeWord, playback.time - offset) : 0;
  const liveMood = getLyricMood(activeLine?.text ?? '');
  const liveMoodPalette = getMoodPalette(liveMood);
  const uiAccent = settings.moodSync ? liveMoodPalette.highlight : theme.highlight;
  const moodEdgePalette: LyricTrack['palette'] | null = settings.moodSync
    ? [liveMoodPalette.lyric, liveMoodPalette.highlight, liveMoodPalette.secondary]
    : null;
  const patch = (p: Partial<Settings>) => setStoredSettings((cur) => ({ ...normalizeSettings(cur), ...p }));
  const togglePin = (id: string) => setPinned((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const showSearch = () => {
    demo.pause();
    setYoutubeSync(false);
    setSource('search');
    setViewMode('lyrics');
  };
  const showDemo = () => {
    searchPlayback.pause();
    setYoutubeSync(false);
    setSource('demo');
    setCoverArtUrl(null);
  };

  useWakeLock(settings.keepAwake && !!track && playback.playing);

  return (
    <div
      ref={appRef}
      className={`${s.app} ${isPromo ? s.promoApp : ''}`}
      data-mood-sync={settings.moodSync}
      style={{ ['--accent' as string]: uiAccent }}
    >
      <EdgeLight settings={settings} trackPalette={track?.palette ?? null} coverPalette={coverPalette} moodPalette={moodEdgePalette} />
      {!isPromo && <LyricParticlesBackground palette={liveMoodPalette} progress={lyricProgress} playing={playback.playing} />}
      <CursorTrail enabled={settings.cursorTrail} color={uiAccent} />
      <header className={s.top}>
        <div className={s.brand}>
          <img className={s.brandLogo} src={logoUrl} alt="LYRZOVA" />
          <small>search any song · no account needed</small>
        </div>
        <nav className={s.headerPlayers} aria-label="Music players">
          <a href="https://open.spotify.com/" target="_blank" rel="noreferrer">Spotify</a>
          <a href="https://music.apple.com/" target="_blank" rel="noreferrer">Apple Music</a>
          <a href="https://www.youtube.com/" target="_blank" rel="noreferrer">YouTube</a>
        </nav>
      </header>

      <aside className={s.side}>
        <div className={s.tabs} role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'styles'} className={`${s.tab} ${tab === 'styles' ? s.tabOn : ''}`} onClick={() => setTab('styles')}>
            Styles
          </button>
          <button type="button" role="tab" aria-selected={tab === 'settings'} className={`${s.tab} ${tab === 'settings' ? s.tabOn : ''}`} onClick={() => setTab('settings')}>
            Settings
          </button>
        </div>
        {tab === 'styles' ? (
          <StylePicker selectedId={styleId} pinned={pinned} onSelect={setStyleId} onTogglePin={togglePin} />
        ) : (
          <SettingsPanel settings={settings} onChange={patch} audioReactive={audioReactive} />
        )}
      </aside>

      <main className={s.main}>
        <div className={s.nowRow}>
          <div className={s.sourceSwitch} role="group" aria-label="Studio mode">
            <button type="button" className={`${s.sourceBtn} ${!isPromo ? s.sourceBtnOn : ''}`} aria-pressed={!isPromo} onClick={() => setViewMode('lyrics')}>
              Lyrics
            </button>
            <button type="button" className={`${s.sourceBtn} ${isPromo ? s.sourceBtnOn : ''}`} aria-pressed={isPromo} onClick={() => setViewMode('promo')}>
              Promo Studio
            </button>
          </div>
          {isPromo ? (
            <div className={s.sourceSwitch} role="group" aria-label="Promo audio source">
              <button type="button" className={s.sourceBtn} onClick={showSearch}>Load a song</button>
              <button type="button" className={`${s.sourceBtn} ${isDemo ? s.sourceBtnOn : ''}`} aria-pressed={isDemo} onClick={showDemo}>Animation demo · silent</button>
            </div>
          ) : (
            <>
              <div className={s.sourceSwitch} role="group" aria-label="Music source">
                <button type="button" className={`${s.sourceBtn} ${!isDemo ? s.sourceBtnOn : ''}`} aria-pressed={!isDemo} onClick={showSearch}>Search lyrics</button>
                <button type="button" className={`${s.sourceBtn} ${isDemo ? s.sourceBtnOn : ''}`} aria-pressed={isDemo} onClick={showDemo}>Animation demo</button>
              </div>
              <span>
                {track ? (
                  styleId === 'constellation' ? (
                    <><b>Constellation</b> · fonts and colors adapt by stanza; particles follow lyric mood and timing</>
                  ) : ['stack', 'rise', 'pop', 'karaoke', 'scatter'].includes(styleId) || styleId.startsWith('three-d-') ? (
                    <><b>{style.name}</b> · this style stays selected; fonts and colors adapt by stanza</>
                  ) : (
                    <><b>Stanza Adaptive</b> · style and font change per stanza; particles follow lyric mood and timing</>
                  )
                ) : (
                  <><b>{style.name}</b> · {pinned.includes(style.id) ? '★ In tray menu · ' : ''}{style.blurb}</>
                )}
              </span>
            </>
          )}
        </div>
        {!isDemo && (!isPromo || youtubeSync) && (
          <SearchPanel
            track={searchTrack}
            playback={searchPlayback}
            offset={offset}
            compact={isPromo}
            onCoverArtChange={setCoverArtUrl}
            onLoad={(nextTrack) => {
              setSearchTrack(nextTrack);
              if (!youtubeSync) {
                searchPlayback.pause();
                searchPlayback.seek(0);
              }
            }}
            onOffsetChange={setOffset}
            onPlaybackModeChange={(isVideoSynced) => {
              setYoutubeSync(isVideoSynced);
              searchPlayback.pause();
            }}
          />
        )}
        {isPromo ? (
          <PromoStudio
            project={promoProject}
            onChange={(patch) => setPromoProject((current) => ({ ...current, ...patch }))}
            track={promoTrack}
            playback={promoPlayback}
          />
        ) : track ? (
          <Stage
            style={style}
            track={track}
            time={playback.time - offset}
            playing={playback.playing}
            theme={theme}
            displays={settings.displays}
            settings={settings}
            stanzaAdaptive={!!track}
            coverPalette={coverPalette}
            coverArtUrl={coverArtUrl}
          />
        ) : (
          <div className={s.connectWrap}>
            <h2 className={s.connectTitle}>Search for a song to begin</h2>
            <p className={s.connectBody}>Choose lyrics, open the song in your music player, then sync the words here.</p>
          </div>
        )}
        {!isPromo && <WidgetDock widgets={settings.widgets} track={track} time={playback.time - offset} playing={playback.playing} />}
      </main>

      {playerTrack && <PlayerBar track={playerTrack} playback={isPromo ? promoPlayback : playback} coverArtUrl={isDemo ? null : coverArtUrl} externalPlayback={!isDemo && youtubeSync} skin={settings.playerSkin} />}
    </div>
  );
}
