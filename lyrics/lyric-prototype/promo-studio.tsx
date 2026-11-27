import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import type { LyricTrack } from './lyric-types.js';
import type { EnvironmentMode, GlowProfile, LiquidPreset } from './settings.js';
import { PROMO_FONT_OPTIONS } from './settings.js';
import type { Playback } from './use-playback.js';
import { TubeEnvironment } from './tube-environment.js';
import { PremiumEffects } from './premium-effects.js';
import styles from './promo-studio.module.css';
import stageStyles from './styles/lyric-styles.module.css';

export type PromoLook =
  | 'luxury-editorial'
  | 'cinematic-noir'
  | 'liquid-chrome'
  | 'midnight-aurora'
  | 'abstract-glass'
  | 'champagne-gold'
  | 'futuristic-typography'
  | 'atmospheric-dream'
  | 'minimal-film'
  | 'neon-after-dark'
  | 'dark-luxury'
  | '3d-typography';

export type PromoAnimation = 'editorial' | 'words' | 'characters' | 'glitch' | 'light-sweep' | 'float';

export interface PromoProject {
  headline: string;
  subtitle: string;
  description: string;
  look: PromoLook;
  environment: EnvironmentMode;
  fontId: string;
  weight: number;
  size: number;
  spacing: number;
  alignment: 'left' | 'center' | 'right';
  x: number;
  y: number;
  color: string;
  glow: GlowProfile;
  liquid: LiquidPreset;
  depth: number;
  cameraMotion: number;
  speed: number;
  animation: PromoAnimation;
  duration: number;
  resolution: 720 | 1080;
}

export const DEFAULT_PROMO_PROJECT: PromoProject = {
  headline: 'A MOMENT IN MOTION',
  subtitle: 'A cinematic music visual',
  description: 'Created in LYRZOVA',
  look: 'luxury-editorial',
  environment: 'obsidian',
  fontId: 'editorial',
  weight: 600,
  size: 8.2,
  spacing: 0.02,
  alignment: 'center',
  x: 50,
  y: 49,
  color: '#f5eee2',
  glow: 'champagne',
  liquid: 'soft-underwater',
  depth: 0.55,
  cameraMotion: 0.55,
  speed: 1,
  animation: 'words',
  duration: 30,
  resolution: 1080,
};

const LOOKS: Array<{ id: PromoLook; name: string; environment: EnvironmentMode; font: string; animation: PromoAnimation; glow: GlowProfile }> = [
  { id: 'luxury-editorial', name: 'Luxury Editorial', environment: 'champagne', font: 'editorial', animation: 'words', glow: 'champagne' },
  { id: 'cinematic-noir', name: 'Cinematic Noir', environment: 'obsidian', font: 'cinematic', animation: 'editorial', glow: 'minimal' },
  { id: 'liquid-chrome', name: 'Liquid Chrome', environment: 'platinum', font: 'geometric', animation: 'glitch', glow: 'platinum' },
  { id: 'midnight-aurora', name: 'Midnight Aurora', environment: 'midnight', font: 'geometric', animation: 'float', glow: 'aurora' },
  { id: 'abstract-glass', name: 'Abstract Glass', environment: 'platinum', font: 'sans', animation: 'characters', glow: 'platinum' },
  { id: 'champagne-gold', name: 'Champagne Gold', environment: 'champagne', font: 'elegant', animation: 'light-sweep', glow: 'champagne' },
  { id: 'futuristic-typography', name: 'Futuristic Typography', environment: 'midnight', font: 'mono', animation: 'glitch', glow: 'aurora' },
  { id: 'atmospheric-dream', name: 'Atmospheric Dream', environment: 'amethyst', font: 'elegant', animation: 'float', glow: 'rose' },
  { id: 'minimal-film', name: 'Minimal Film', environment: 'obsidian', font: 'sans', animation: 'editorial', glow: 'minimal' },
  { id: 'neon-after-dark', name: 'Neon After Dark', environment: 'amethyst', font: 'display', animation: 'characters', glow: 'aurora' },
  { id: 'dark-luxury', name: 'Dark Luxury', environment: 'rosewood', font: 'editorial', animation: 'words', glow: 'rose' },
  { id: '3d-typography', name: '3D Typography', environment: 'platinum', font: 'display', animation: 'light-sweep', glow: 'platinum' },
];

const SCENES = [
  { id: 'intro', label: '01 Intro', at: 0.03 },
  { id: 'headline', label: '02 Headline', at: 0.2 },
  { id: 'support', label: '03 Supporting', at: 0.68 },
  { id: 'outro', label: '04 Outro', at: 0.88 },
] as const;

interface PromoStudioProps {
  project: PromoProject;
  onChange: (patch: Partial<PromoProject>) => void;
  track: LyricTrack;
  playback: Playback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function paletteFor(environment: EnvironmentMode): [string, string, string] {
  const palettes: Record<EnvironmentMode, [string, string, string]> = {
    obsidian: ['#09090b', '#282321', '#c6a878'],
    midnight: ['#080d19', '#17233d', '#6478b8'],
    platinum: ['#08090b', '#555a63', '#bfc4cc'],
    amethyst: ['#100b19', '#30203e', '#8055a5'],
    rosewood: ['#140c10', '#45232d', '#a76573'],
    champagne: ['#09090b', '#2c2822', '#a98f62'],
  };
  return palettes[environment];
}

function drawWrappedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let lineY = y;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = candidate;
    }
  }
  if (line) ctx.fillText(line, x, lineY);
}

export function PromoStudio({ project, onChange, track, playback }: PromoStudioProps) {
  const [exportError, setExportError] = useState('');
  const font = PROMO_FONT_OPTIONS.find((option) => option.id === project.fontId) ?? PROMO_FONT_OPTIONS[0];
  const projectDurationMs = project.duration * 1000;
  const progress = clamp(playback.time / projectDurationMs, 0, 1);
  const activeScene = progress < 0.16 ? 'intro' : progress < 0.67 ? 'headline' : progress < 0.86 ? 'support' : 'outro';
  const sceneProgress = activeScene === 'intro' ? progress / 0.16 :
    activeScene === 'headline' ? (progress - 0.16) / 0.51 :
      activeScene === 'support' ? (progress - 0.67) / 0.19 : (progress - 0.86) / 0.14;
  const palette = useMemo(() => paletteFor(project.environment), [project.environment]);
  const titleWords = project.headline.trim().split(/\s+/).filter(Boolean);
  const chars = project.headline.split('');
  const titleStyle = {
    left: `${project.x}%`,
    top: `${project.y}%`,
    fontFamily: font.family,
    fontWeight: project.weight,
    fontSize: `${project.size}cqw`,
    letterSpacing: `${project.spacing}em`,
    color: project.color,
    textAlign: project.alignment,
    textShadow: `0 ${project.depth * 0.12}em ${project.depth * 0.32}em rgba(0,0,0,.8)`,
    filter: 'url(#promo-liquid-filter) drop-shadow(0 0.12em 0.16em rgba(0,0,0,.55))',
    opacity: activeScene === 'intro' ? 0.18 + sceneProgress * 0.82 : activeScene === 'outro' ? 1 - sceneProgress * 0.82 : 1,
    transform: `translate(-50%, -50%) translateY(${activeScene === 'intro' ? (1 - sceneProgress) * 0.18 : 0}em) perspective(1000px) rotateX(${activeScene === 'intro' ? (1 - sceneProgress) * 12 : 0}deg) translateZ(${project.depth * 32}px)`,
    ['--promo-animation-duration' as string]: `${0.9 / project.speed}s`,
    ['--promo-word-delay' as string]: `${0.09 / project.speed}s`,
    ['--promo-character-delay' as string]: `${0.018 / project.speed}s`,
    ['--promo-float-duration' as string]: `${4.5 / project.speed}s`,
    ['--scene-progress' as string]: sceneProgress,
    ['--promo-x' as string]: `${project.x}%`,
    ['--promo-y' as string]: `${project.y}%`,
    justifyContent: project.alignment === 'left' ? 'flex-start' : project.alignment === 'right' ? 'flex-end' : 'center',
  } as CSSProperties;
  const update = <K extends keyof PromoProject>(key: K, value: PromoProject[K]) => onChange({ [key]: value } as Partial<PromoProject>);

  const exportPng = async () => {
    setExportError('');
    try {
      const width = project.resolution === 1080 ? 1920 : 1280;
      const height = project.resolution === 1080 ? 1080 : 720;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas export is not supported in this browser.');

      const background = context.createLinearGradient(0, 0, width, height);
      background.addColorStop(0, palette[0]);
      background.addColorStop(0.52, palette[1]);
      background.addColorStop(1, palette[0]);
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
      const glow = context.createRadialGradient(width * 0.5, height * 0.52, 0, width * 0.5, height * 0.52, width * 0.52);
      glow.addColorStop(0, `${palette[2]}55`);
      glow.addColorStop(1, `${palette[2]}00`);
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);

      const tubeCanvas = document.querySelector<HTMLCanvasElement>(`.${styles.preview} canvas`);
      if (tubeCanvas) {
        try {
          context.drawImage(tubeCanvas, 0, 0, width, height);
        } catch {
          // Keep the palette-based render if WebGL readback is unavailable.
        }
      }

      const x = width * project.x / 100;
      const y = height * project.y / 100;
      const align = project.alignment;
      context.textAlign = align;
      context.textBaseline = 'middle';
      context.fillStyle = project.color;
      context.shadowColor = project.glow === 'minimal' ? 'rgba(0,0,0,.25)' : palette[2];
      context.shadowBlur = project.depth * 22;
      context.shadowOffsetY = project.depth * 12;

      const pixelSize = (project.size / 100) * width;
      context.font = `${project.weight} ${pixelSize}px ${font.family}`;
      const words = project.headline.trim().split(/\s+/).filter(Boolean);
      let output = '';
      let lineY = y;
      const maxWidth = width * 0.84;
      const lines: string[] = [];
      for (const word of words) {
        const next = output ? `${output} ${word}` : word;
        if (output && context.measureText(next).width > maxWidth) {
          lines.push(output);
          output = word;
        } else output = next;
      }
      if (output) lines.push(output);
      const lineHeight = pixelSize * 1.08;
      lineY -= ((lines.length - 1) * lineHeight) / 2;
      lines.forEach((line) => {
        context.fillText(line, x, lineY, maxWidth);
        lineY += lineHeight;
      });

      context.shadowBlur = 0;
      context.shadowOffsetY = 0;
      context.globalAlpha = 0.84;
      context.font = `500 ${Math.max(20, pixelSize * 0.22)}px ${font.family}`;
      context.fillText(project.subtitle, x, y + pixelSize * 1.12, width * 0.8);
      context.globalAlpha = 0.62;
      context.font = `400 ${Math.max(16, pixelSize * 0.13)}px ${font.family}`;
      drawWrappedText(context, project.description, x, y + pixelSize * 1.52, width * 0.62, pixelSize * 0.22);
      context.globalAlpha = 1;

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error('PNG rendering failed.')), 'image/png');
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lyric-studio-promo-${width}x${height}.png`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'PNG export failed.');
    }
  };

  return (
    <section className={styles.studio} aria-label="Cinematic landscape promo studio">
      <header className={styles.studioHeader}>
        <div>
          <p className={styles.eyebrow}>GREY FX / PROMO STUDIO</p>
          <h1>Cinematic Landscape</h1>
          <p>Compose a 16:9 promo frame. Preview follows the current playback clock.</p>
        </div>
        <button type="button" className={styles.exportButton} onClick={() => void exportPng()}>
          Export PNG · {project.resolution === 1080 ? '1920 × 1080' : '1280 × 720'}
        </button>
      </header>

      <div className={styles.workspace}>
        <div className={styles.previewColumn}>
          <div
            className={styles.preview}
            data-look={project.look}
            data-animation={project.animation}
            data-scene={activeScene}
            style={{
              ['--promo-accent' as string]: palette[2],
              ['--promo-background' as string]: palette[0],
              ['--promo-mid' as string]: palette[1],
              ['--promo-speed' as string]: project.speed,
              ['--scene-progress' as string]: sceneProgress,
              ['--motion-progress' as string]: progress,
            } as CSSProperties}
            aria-label="16 by 9 promo preview"
          >
            <div className={`${stageStyles.backdrop} ${styles.promoBackdrop}`} data-environment={project.environment}>
              <TubeEnvironment mode={project.environment} cameraMotion={project.cameraMotion} animate preserveDrawingBuffer />
              <div className={stageStyles.sceneGlow} />
              <div className={stageStyles.sceneOrbit} />
              <div className={stageStyles.sceneParticles} />
              <div className={stageStyles.sceneWave} />
              <div className={styles.ambientHaze} />
            </div>
            <PremiumEffects id="promo-liquid-filter" liquid={project.liquid} glow={project.glow} accent={palette[2]} applyFilter={false}>
              <div className={styles.typeLayer} style={{ ['--promo-accent' as string]: palette[2] } as CSSProperties}>
                <div className={styles.artistLine}>{track.artist}<span>{project.look.split('-').join(' ')}</span></div>
                <div className={styles.headline} style={titleStyle}>
                  {project.animation === 'characters' ? (
                    <span className={styles.characterLine}>{chars.map((char, index) => <span key={index} style={{ ['--char-index' as string]: index } as CSSProperties}>{char === ' ' ? '\u00a0' : char}</span>)}</span>
                  ) : project.animation === 'words' ? titleWords.map((word, index) => <span key={`${word}-${index}`} className={styles.word} style={{ ['--word-index' as string]: index } as CSSProperties}>{word}</span>)
                    : project.headline}
                </div>
                <div className={styles.support} style={{ left: `${project.x}%`, top: `${project.y + 13}%`, textAlign: project.alignment }}>
                  <p>{project.subtitle}</p>
                  <small>{project.description}</small>
                </div>
                <div className={styles.frameMark} aria-hidden="true"><i /><i /><i /><i /></div>
              </div>
            </PremiumEffects>
            <div className={styles.aspectBadge}>16:9 · {project.resolution === 1080 ? '1920 × 1080' : '1280 × 720'}</div>
          </div>

          <div className={styles.timeline}>
            <div className={styles.timelineHead}>
              <strong>Scene timeline</strong>
              <span>{activeScene} · {Math.min(project.duration, Math.round(playback.time / 1000))}s / {project.duration}s</span>
            </div>
            <div className={styles.track}>
              {SCENES.map((scene) => (
                <button key={scene.id} type="button" className={`${styles.sceneButton} ${activeScene === scene.id ? styles.sceneActive : ''}`} onClick={() => playback.seek(Math.min(scene.at * projectDurationMs, track.duration * 0.98))} aria-pressed={activeScene === scene.id}>
                  <span>{scene.label}</span>
                  <i style={{ width: `${scene.id === activeScene ? sceneProgress * 100 : 0}%` }} />
                </button>
              ))}
            </div>
            <p className={styles.timelineNote}>Use the player controls below to preview motion. Streaming players do not expose audio analysis to this page, so reactivity follows the lyric clock. MP4 rendering is not available; export creates a still PNG.</p>
          </div>
        </div>

        <aside className={styles.controls}>
          <h2>Composition</h2>
          <label className={styles.field}>Visual style
            <select value={project.look} onChange={(event) => {
              const next = LOOKS.find((look) => look.id === event.target.value);
              if (next) onChange({ look: next.id, environment: next.environment, fontId: next.font, animation: next.animation, glow: next.glow });
            }}>
              {LOOKS.map((look) => <option key={look.id} value={look.id}>{look.name}</option>)}
            </select>
          </label>
          <label className={styles.field}>Background environment
            <select value={project.environment} onChange={(event) => update('environment', event.target.value as EnvironmentMode)}>
              <option value="obsidian">Obsidian Champagne · tubes</option>
              <option value="midnight">Midnight Aurora · tubes</option>
              <option value="platinum">Platinum Liquid · tubes</option>
              <option value="amethyst">Amethyst Noir · tubes</option>
              <option value="rosewood">Rosewood Cinema · tubes</option>
              <option value="champagne">Champagne Atmosphere · tubes</option>
            </select>
          </label>
          <label className={styles.field}>Main headline<input value={project.headline} maxLength={90} onChange={(event) => update('headline', event.target.value)} /></label>
          <label className={styles.field}>Subtitle<input value={project.subtitle} maxLength={100} onChange={(event) => update('subtitle', event.target.value)} /></label>
          <label className={styles.field}>Supporting description<textarea value={project.description} maxLength={180} rows={2} onChange={(event) => update('description', event.target.value)} /></label>

          <h3>Typography</h3>
          <label className={styles.field}>Font
            <select value={project.fontId} onChange={(event) => update('fontId', event.target.value)}>
              {PROMO_FONT_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
          </label>
          <div className={styles.twoFields}>
            <label className={styles.field}>Weight <output>{project.weight}</output><input type="range" min={300} max={900} step={100} value={project.weight} onChange={(event) => update('weight', Number(event.target.value))} /></label>
            <label className={styles.field}>Size <output>{project.size.toFixed(1)}%</output><input type="range" min={4} max={13} step={0.1} value={project.size} onChange={(event) => update('size', Number(event.target.value))} /></label>
          </div>
          <div className={styles.twoFields}>
            <label className={styles.field}>Letter spacing <output>{project.spacing.toFixed(2)}em</output><input type="range" min={-0.08} max={0.18} step={0.01} value={project.spacing} onChange={(event) => update('spacing', Number(event.target.value))} /></label>
            <label className={styles.field}>Text colour<input type="color" value={project.color} onChange={(event) => update('color', event.target.value)} /></label>
          </div>
          <label className={styles.field}>Alignment<select value={project.alignment} onChange={(event) => update('alignment', event.target.value as PromoProject['alignment'])}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
          <div className={styles.twoFields}>
            <label className={styles.field}>Horizontal position <output>{project.x}%</output><input type="range" min={12} max={88} value={project.x} onChange={(event) => update('x', Number(event.target.value))} /></label>
            <label className={styles.field}>Vertical position <output>{project.y}%</output><input type="range" min={20} max={78} value={project.y} onChange={(event) => update('y', Number(event.target.value))} /></label>
          </div>

          <h3>Motion & output</h3>
          <label className={styles.field}>Animation preset<select value={project.animation} onChange={(event) => update('animation', event.target.value as PromoAnimation)}><option value="editorial">Editorial perspective reveal</option><option value="words">Word-by-word reveal</option><option value="characters">Character-by-character reveal</option><option value="glitch">Glitch / liquid distortion</option><option value="light-sweep">Metallic light sweep</option><option value="float">Floating depth</option></select></label>
          <div className={styles.twoFields}>
            <label className={styles.field}>Glow profile<select value={project.glow} onChange={(event) => update('glow', event.target.value as GlowProfile)}><option value="champagne">Champagne</option><option value="platinum">Platinum</option><option value="aurora">Aurora</option><option value="rose">Rose</option><option value="minimal">Minimal</option></select></label>
            <label className={styles.field}>Duration<select value={project.duration} onChange={(event) => update('duration', Number(event.target.value))}><option value={15}>15 seconds</option><option value={30}>30 seconds</option><option value={60}>60 seconds</option></select></label>
          </div>
          <div className={styles.twoFields}>
            <label className={styles.field}>Depth <output>{project.depth.toFixed(2)}</output><input type="range" min={0} max={1} step={0.01} value={project.depth} onChange={(event) => update('depth', Number(event.target.value))} /></label>
            <label className={styles.field}>Animation speed <output>{project.speed.toFixed(1)}×</output><input type="range" min={0.4} max={2} step={0.1} value={project.speed} onChange={(event) => update('speed', Number(event.target.value))} /></label>
          </div>
          <div className={styles.twoFields}>
            <label className={styles.field}>Camera movement <output>{Math.round(project.cameraMotion * 100)}%</output><input type="range" min={0} max={1} step={0.01} value={project.cameraMotion} onChange={(event) => update('cameraMotion', Number(event.target.value))} /></label>
            <label className={styles.field}>Liquid effect<select value={project.liquid} onChange={(event) => update('liquid', event.target.value as LiquidPreset)}><option value="soft-underwater">Soft Underwater</option><option value="liquid-glass">Liquid Glass</option><option value="fluid-wave">Fluid Wave</option><option value="chrome-ripple">Chrome Ripple</option><option value="dream-distortion">Dream Distortion</option><option value="deep-liquid">Deep Liquid</option></select></label>
          </div>
          <label className={styles.field}>PNG resolution<select value={project.resolution} onChange={(event) => update('resolution', Number(event.target.value) as PromoProject['resolution'])}><option value={1080}>1920 × 1080 · Full HD</option><option value={720}>1280 × 720 · HD</option></select></label>
          {exportError && <p className={styles.error} role="alert">{exportError}</p>}
        </aside>
      </div>
    </section>
  );
}
