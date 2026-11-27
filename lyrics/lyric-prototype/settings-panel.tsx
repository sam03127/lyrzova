import {
  LYRIC_FONT_OPTIONS,
  type EdgeLightColorCount,
  type EdgeLightColorSource,
  type EdgeLightMode,
  type EdgeLightStyle,
  type Settings,
  type LiquidPreset,
  type GlowProfile,
  type PlayerSkin,
  type VisualizerId,
  type WidgetId,
} from './settings.js';
import type { AudioReactiveBackgroundControl } from './use-audio-reactive-background.js';
import { ProfileManager } from './profile-manager.js';
import s from './app.module.css';

/** Props for {@link SettingsPanel}. */
export interface SettingsPanelProps {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  audioReactive: AudioReactiveBackgroundControl;
}

interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}

function Switch({ label, checked, onChange }: SwitchProps) {
  return (
    <label className={s.switchRow}>
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={checked} className={`${s.switch} ${checked ? s.switchOn : ''}`} onClick={() => onChange(!checked)}>
        <i />
      </button>
    </label>
  );
}

interface ColorProps {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (v: string) => void;
}

function Color({ label, value, disabled, onChange }: ColorProps) {
  return (
    <label className={`${s.colorRow} ${disabled ? s.disabled : ''}`}>
      <span>{label}</span>
      <input type="color" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} aria-label={label} />
    </label>
  );
}

/**
 * Colours, typeface, size, displays and keep-awake.
 */
export function SettingsPanel({ settings, onChange, audioReactive }: SettingsPanelProps) {
  return (
    <div className={s.panel}>
      <h3 className={s.h3}>Luxury Effects</h3>
      <label className={s.selectRow}>
        <span>Liquid text</span>
        <select value={settings.liquidPreset} onChange={(e) => onChange({ liquidPreset: e.target.value as LiquidPreset })}>
          <option value="soft-underwater">Soft Underwater</option>
          <option value="liquid-glass">Liquid Glass</option>
          <option value="fluid-wave">Fluid Wave</option>
          <option value="chrome-ripple">Chrome Ripple</option>
          <option value="dream-distortion">Dream Distortion</option>
          <option value="deep-liquid">Deep Liquid</option>
        </select>
      </label>
      <label className={s.selectRow}>
        <span>Text glow</span>
        <select value={settings.glowProfile} onChange={(e) => onChange({ glowProfile: e.target.value as GlowProfile })}>
          <option value="champagne">Champagne Glow</option>
          <option value="platinum">Platinum Glow</option>
          <option value="aurora">Aurora Glow</option>
          <option value="rose">Rose Glow</option>
          <option value="minimal">Minimal Glow</option>
        </select>
      </label>
      <h3 className={s.h3}>Colours</h3>
      <Switch label="Match the album cover" checked={settings.matchCover} onChange={(v) => onChange({ matchCover: v })} />
      <Color label="Lyric" value={settings.lyric} disabled={settings.matchCover} onChange={(v) => onChange({ lyric: v })} />
      <Color label="Highlight" value={settings.highlight} disabled={settings.matchCover} onChange={(v) => onChange({ highlight: v })} />
      <Color label="Secondary" value={settings.secondary} disabled={settings.matchCover} onChange={(v) => onChange({ secondary: v })} />

      <h3 className={s.h3}>Screen edge glow</h3>
      <label className={s.selectRow}>
        <span>Animation</span>
        <select
          value={settings.edgeLightMode}
          onChange={(e) => onChange({ edgeLightMode: e.target.value as EdgeLightMode })}
          aria-label="Edge light animation"
        >
          <option value="default">Default · slow flow</option>
          <option value="music-sync">Music Sync</option>
          <option value="idle">Idle · steady glow</option>
          <option value="off">Off</option>
        </select>
      </label>
      <label className={s.selectRow}>
        <span>Edge-light style</span>
        <select value={settings.edgeLightStyle} onChange={(e) => onChange({ edgeLightStyle: e.target.value as EdgeLightStyle })}>
          <option value="flow">Flow</option>
          <option value="spectrum">Spectrum</option>
          <option value="pulse">Pulse</option>
          <option value="aurora">Aurora</option>
          <option value="sweep">Sweep</option>
          <option value="ripple">Ripple</option>
          <option value="orbit">Orbit</option>
          <option value="prism">Prism</option>
          <option value="dual">Dual tone</option>
          <option value="spark">Spark</option>
          <option value="solid">Solid</option>
          <option value="firefly">Firefly</option>
          <option value="glitch">Glitch</option>
          <option value="comet">Comet</option>
          <option value="pastel">Pastel</option>
          <option value="minimal">Minimal</option>
        </select>
      </label>
      <label className={s.selectRow}>
        <span>Colors</span>
        <select
          value={settings.edgeLightColorSource}
          onChange={(e) => onChange({ edgeLightColorSource: e.target.value as EdgeLightColorSource })}
          aria-label="Edge light color source"
        >
          <option value="album">Album art (when available)</option>
          <option value="custom">Custom colors</option>
        </select>
      </label>
      <label className={s.selectRow}>
        <span>Color count</span>
        <select
          value={settings.edgeLightColorCount}
          onChange={(e) => onChange({ edgeLightColorCount: Number(e.target.value) as EdgeLightColorCount })}
          aria-label="Edge light color count"
        >
          <option value={1}>One color</option>
          <option value={2}>Two colors</option>
        </select>
      </label>
      <Color
        label="Edge color 1"
        value={settings.edgeLightColorOne}
        disabled={settings.edgeLightColorSource !== 'custom'}
        onChange={(v) => onChange({ edgeLightColorOne: v })}
      />
      <Color
        label="Edge color 2"
        value={settings.edgeLightColorTwo}
        disabled={settings.edgeLightColorSource !== 'custom' || settings.edgeLightColorCount === 1}
        onChange={(v) => onChange({ edgeLightColorTwo: v })}
      />
      <label className={s.sliderRow}>
        <span>Thickness</span>
        <input
          type="range"
          min={2}
          max={20}
          value={settings.edgeLightThickness}
          onChange={(e) => onChange({ edgeLightThickness: Number(e.target.value) })}
          aria-label="Edge light thickness"
        />
        <em>{settings.edgeLightThickness}px</em>
      </label>
      <label className={s.sliderRow}>
        <span>Glow</span>
        <input
          type="range"
          min={0}
          max={48}
          value={settings.edgeLightGlow}
          onChange={(e) => onChange({ edgeLightGlow: Number(e.target.value) })}
          aria-label="Edge light glow"
        />
        <em>{settings.edgeLightGlow}px</em>
      </label>
      <p className={s.audioReactiveHint}>
        Music Sync uses local tab-audio analysis. Enable Audio response below while the song is playing.
        Matching album artwork opens with the track, stays dimmed behind the lyrics, and appears in the player bar.
      </p>

      <h3 className={s.h3}>Music visualizer</h3>
      <label className={s.selectRow}>
        <span>Visualizer</span>
        <select value={settings.visualizerId} onChange={(e) => onChange({ visualizerId: e.target.value as VisualizerId })}>
          <option value="off">Off</option>
          <option value="orb">Orb</option>
          <option value="vinyl">Vinyl</option>
          <option value="waterfall">Waterfall</option>
          <option value="scope">Scope</option>
          <option value="particles">Particles</option>
          <option value="terrain">Terrain</option>
          <option value="meters">Meters</option>
          <option value="starfield">Starfield warp</option>
          <option value="hex">Hex pulse</option>
          <option value="glitch">Glitch box</option>
          <option value="constellations">Constellations</option>
        </select>
      </label>
      <h3 className={s.h3}>Background</h3>
      <p className={s.audioReactiveHint}>The particle field follows the active lyric’s mood and word timing. Move the pointer to gently part the particles.</p>
      <label className={s.selectRow}>
        <span>Player skin</span>
        <select value={settings.playerSkin} onChange={(e) => onChange({ playerSkin: e.target.value as PlayerSkin })}>
          <option value="classic">Studio</option>
          <option value="cassette">Cassette</option>
          <option value="cd">CD player</option>
          <option value="neon">Neon sign</option>
        </select>
      </label>
      <Switch label="Mood sync · adapt colors to lyric imagery" checked={settings.moodSync} onChange={(v) => onChange({ moodSync: v })} />
      <Switch label="Cursor light trail" checked={settings.cursorTrail} onChange={(v) => onChange({ cursorTrail: v })} />

      <h3 className={s.h3}>Desktop cards</h3>
      <p className={s.audioReactiveHint}>Cards run inside this browser tab. System details and disk usage are limited to what your browser exposes.</p>
      {([
        ['now-playing', 'Now playing'],
        ['stats', 'Playback stats'],
        ['calendar', 'Calendar & clock'],
        ['weather', 'Weather'],
        ['system', 'Device overview'],
        ['disk', 'Browser storage'],
      ] as Array<[WidgetId, string]>).map(([id, label]) => (
        <Switch
          key={id}
          label={label}
          checked={settings.widgets.includes(id)}
          onChange={(checked) => onChange({
            widgets: checked
              ? [...settings.widgets, id]
              : settings.widgets.filter((widget) => widget !== id),
          })}
        />
      ))}

      <h3 className={s.h3}>Typeface</h3>
      <div className={s.fonts}>
        {LYRIC_FONT_OPTIONS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`${s.fontBtn} ${settings.fontId === f.id ? s.fontBtnOn : ''}`}
            style={{ fontFamily: f.family }}
            onClick={() => onChange({ fontId: f.id })}
          >
            {f.name}
          </button>
        ))}
      </div>
      <label className={s.sliderRow}>
        <span>Size</span>
        <input type="range" min={28} max={72} value={settings.size} onChange={(e) => onChange({ size: Number(e.target.value) })} aria-label="Lyric size" />
        <em>{settings.size}</em>
      </label>

      <h3 className={s.h3}>Displays</h3>
      <p className={s.audioReactiveHint}>Enabled displays are preview canvases in this tab. A website cannot open overlays on other physical monitors or the taskbar.</p>
      {settings.displays.map((on, i) => (
        <Switch
          key={i}
          label={`Display ${i + 1}`}
          checked={on}
          onChange={(v) => onChange({ displays: settings.displays.map((d, j) => (j === i ? v : d)) })}
        />
      ))}

      <h3 className={s.h3}>System</h3>
      <Switch label="Keep the screen awake while music plays" checked={settings.keepAwake} onChange={(v) => onChange({ keepAwake: v })} />

      <h3 className={s.h3}>Profiles</h3>
      <ProfileManager settings={settings} onApply={onChange} />

      <h3 className={s.h3}>Audio-reactive background</h3>
      <p className={s.audioReactiveHint}>Choose this browser tab and enable tab audio sharing for a flowing edge-light wave that swells on bass hits. The Animation demo is silent and cannot produce beat motion; lyrics and controls stay still.</p>
      <button
        type="button"
        className={s.audioReactiveButton}
        disabled={audioReactive.status === 'requesting'}
        aria-pressed={audioReactive.status === 'active'}
        onClick={() => audioReactive.status === 'active'
          ? audioReactive.stopCapture()
          : void audioReactive.startCapture()}
      >
        {audioReactive.status === 'requesting'
          ? 'Waiting for browser permission…'
          : audioReactive.status === 'active'
            ? 'Stop audio response'
            : 'Enable audio response'}
      </button>
      {audioReactive.message && (
        <p
          className={audioReactive.status === 'error' ? s.audioReactiveError : s.audioReactiveMessage}
          role={audioReactive.status === 'error' ? 'alert' : 'status'}
        >
          {audioReactive.message}
        </p>
      )}
    </div>
  );
}
