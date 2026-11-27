import type { LyricTheme, LyricTrack } from './lyric-types.js';

/** User-adjustable settings. */
export interface Settings {
  lyric: string;
  highlight: string;
  secondary: string;
  matchCover: boolean;
  fontId: string;
  size: number;
  edgeLightMode: EdgeLightMode;
  edgeLightColorSource: EdgeLightColorSource;
  edgeLightColorCount: EdgeLightColorCount;
  edgeLightColorOne: string;
  edgeLightColorTwo: string;
  edgeLightThickness: number;
  edgeLightGlow: number;
  edgeLightStyle: EdgeLightStyle;
  visualizerId: VisualizerId;
  playerSkin: PlayerSkin;
  moodSync: boolean;
  cursorTrail: boolean;
  widgets: WidgetId[];
  /** One switch per display. */
  displays: boolean[];
  keepAwake: boolean;
  liquidPreset: LiquidPreset;
  glowProfile: GlowProfile;
}

export type EdgeLightMode = 'default' | 'music-sync' | 'idle' | 'off';
export type EdgeLightColorSource = 'album' | 'custom';
export type EdgeLightColorCount = 1 | 2;
export type EdgeLightStyle =
  | 'flow' | 'spectrum' | 'pulse' | 'aurora' | 'sweep' | 'ripple' | 'orbit' | 'prism'
  | 'dual' | 'spark' | 'solid' | 'firefly' | 'glitch' | 'comet' | 'pastel' | 'minimal';
export type VisualizerId =
  | 'off' | 'orb' | 'vinyl' | 'waterfall' | 'scope' | 'particles' | 'terrain'
  | 'meters' | 'starfield' | 'hex' | 'glitch' | 'constellations';
export type PlayerSkin = 'classic' | 'cassette' | 'cd' | 'neon';
export type WidgetId = 'now-playing' | 'stats' | 'calendar' | 'weather' | 'system' | 'disk';

export type EnvironmentMode =
  | 'obsidian'
  | 'midnight'
  | 'platinum'
  | 'amethyst'
  | 'rosewood'
  | 'champagne';

export type LiquidPreset =
  | 'soft-underwater'
  | 'liquid-glass'
  | 'fluid-wave'
  | 'chrome-ripple'
  | 'dream-distortion'
  | 'deep-liquid';

export type GlowProfile =
  | 'champagne'
  | 'platinum'
  | 'aurora'
  | 'rose'
  | 'minimal';

/** Full typeface list used by Promo Studio. */
export const PROMO_FONT_OPTIONS: Array<{ id: string; name: string; family: string }> = [
  { id: 'sans', name: 'Sans', family: "'Inter', 'Segoe UI', Arial, sans-serif" },
  { id: 'cinematic', name: 'Cinematic', family: "'Arial Narrow', 'Bahnschrift', Impact, sans-serif" },
  { id: 'geometric', name: 'Geometric', family: "'Avenir Next', 'Franklin Gothic Medium', 'Trebuchet MS', sans-serif" },
  { id: 'editorial', name: 'Editorial', family: "'Bodoni MT', Didot, Cambria, 'Times New Roman', serif" },
  { id: 'serif', name: 'Serif', family: "Georgia, 'Times New Roman', serif" },
  { id: 'mono', name: 'Mono', family: "ui-monospace, 'SF Mono', Consolas, 'Courier New', monospace" },
  { id: 'rounded', name: 'Rounded', family: "'Trebuchet MS', Candara, 'Segoe UI', sans-serif" },
  { id: 'display', name: 'Display', family: "Impact, 'Arial Narrow Bold', sans-serif" },
  { id: 'elegant', name: 'Elegant', family: "'Palatino Linotype', Palatino, Gabriola, 'Book Antiqua', serif" },
  { id: 'hand', name: 'Hand', family: "'Segoe Print', 'Ink Free', 'Comic Sans MS', cursive" },
  { id: 'instrument-serif', name: 'Instrument Serif', family: "'Instrument Serif', 'Sitka Text', Cambria, Georgia, serif" },
  { id: 'sf-pro', name: 'SF Pro Display', family: "'SF Pro Display', 'Segoe UI Variable', 'Segoe UI', sans-serif" },
  { id: 'sf-rounded', name: 'SF Rounded', family: "'SF Pro Rounded', Candara, 'Trebuchet MS', sans-serif" },
  { id: 'condensed-pro', name: 'Neue Condensed', family: "'Roboto Condensed', 'Bahnschrift', 'Arial Narrow', Impact, sans-serif" },
  { id: 'modern-serif', name: 'Modern Editorial', family: "'Bodoni 72', 'Sitka Text', 'Times New Roman', Georgia, serif" },
  { id: 'luxury-sans', name: 'Luxury Sans', family: "'Avenir Next', 'Calibri Light', 'Segoe UI Light', Calibri, sans-serif" },
  { id: 'thin-editorial', name: 'Thin Editorial', family: "'Cormorant Garamond', Gabriola, 'Palatino Linotype', serif" },
  { id: 'midate', name: 'Midate', family: 'Lyric Studio Midate, Georgia, serif' },
  { id: 'matcha-style', name: 'Matcha Style', family: 'Lyric Studio Matcha Style, Georgia, serif' },
  { id: 'lemon-burst', name: 'Lemon Burst', family: 'Lyric Studio Lemon Burst, Georgia, serif' },
  { id: 'tropi-land', name: 'Tropi Land', family: 'Lyric Studio Tropi Land, Georgia, serif' },
  { id: 'heyam', name: 'Heyam', family: 'Lyric Studio Heyam, Georgia, serif' },
  { id: 'workforce-combine', name: 'Workforce Combine', family: 'Lyric Studio Workforce Combine, Georgia, serif' },
  { id: 'moduley', name: 'Moduley', family: 'Lyric Studio Moduley, Georgia, serif' },
];

const NON_LYRIC_FONT_IDS = new Set([
  'sans',
  'cinematic',
  'geometric',
  'editorial',
  'serif',
  'mono',
  'rounded',
  'display',
  'elegant',
  'hand',
  'instrument-serif',
  'sf-pro',
  'sf-rounded',
  'condensed-pro',
  'modern-serif',
  'luxury-sans',
]);

/** Typefaces available to lyric display and automatic stanza rotation. */
export const LYRIC_FONT_OPTIONS = PROMO_FONT_OPTIONS.filter((font) => !NON_LYRIC_FONT_IDS.has(font.id));

/** Select a rotating typeface, using the Settings selection as the first stanza. */
export function getStanzaFont(selectedFontId: string, stanzaIndex: number) {
  const selectedIndex = LYRIC_FONT_OPTIONS.findIndex((font) => font.id === selectedFontId);
  const startIndex = selectedIndex < 0 ? 0 : selectedIndex;
  const offset = Number.isFinite(stanzaIndex) ? Math.max(0, Math.floor(stanzaIndex)) : 0;
  return LYRIC_FONT_OPTIONS[(startIndex + offset) % LYRIC_FONT_OPTIONS.length] ?? LYRIC_FONT_OPTIONS[0];
}

/** Give each typeface a distinct cool-toned palette for adaptive lyric colors. */
export function getFontPalette(fontId: string): Pick<LyricTheme, 'lyric' | 'highlight' | 'secondary'> {
  const fontIndex = Math.max(0, LYRIC_FONT_OPTIONS.findIndex((font) => font.id === fontId));
  const hue = (18 + fontIndex * 137.508) % 360;
  return {
    lyric: `hsl(${hue} 38% 92%)`,
    highlight: `hsl(${hue} 76% 72%)`,
    secondary: `hsl(${hue} 48% 68%)`,
  };
}

/** Defaults shown on first launch. */
export const DEFAULT_SETTINGS: Settings = {
  lyric: '#f1f3f6',
  highlight: '#bcc8d6',
  secondary: '#a2aab5',
  matchCover: false,
  fontId: 'midate',
  size: 46,
  edgeLightMode: 'default',
  edgeLightColorSource: 'album',
  edgeLightColorCount: 2,
  edgeLightColorOne: '#55aaff',
  edgeLightColorTwo: '#9b7aff',
  edgeLightThickness: 8,
  edgeLightGlow: 28,
  edgeLightStyle: 'flow',
  visualizerId: 'off',
  playerSkin: 'classic',
  moodSync: false,
  cursorTrail: false,
  widgets: ['now-playing', 'stats'],
  displays: [true, false, false],
  keepAwake: true,
  liquidPreset: 'liquid-glass',
  glowProfile: 'platinum',
};

/**
 * Turn settings into the theme lyric styles actually render with.
 * @param settings - current settings
 * @param track - the playing track; its palette is used when "Match the album cover" is on
 */
export function resolveTheme(settings: Settings, track: LyricTrack): LyricTheme {
  const font = LYRIC_FONT_OPTIONS.find((f) => f.id === settings.fontId) ?? LYRIC_FONT_OPTIONS[0];
  const [lyric, highlight, secondary] = settings.matchCover
    ? track.palette
    : [settings.lyric, settings.highlight, settings.secondary];
  return { lyric, highlight, secondary, fontFamily: font.family, fontSize: settings.size };
}
