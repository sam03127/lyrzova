import type { VisualizerId } from '../settings.js';
import s from './lyric-styles.module.css';

const BARS = Array.from({ length: 28 }, (_, i) => ({
  height: 18 + ((i * 47 + 23) % 75),
  delay: `${-((i * 137) % 1200)}ms`,
}));
const STARS = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 67 + 13) % 1000,
  y: (i * 109 + 29) % 500,
  r: i % 7 === 0 ? 2.2 : 1.1,
}));

export interface VisualizerProps {
  id: VisualizerId;
  color: string;
  secondary: string;
  playing: boolean;
}

/** Lightweight, CSS/SVG-only music visualizers layered behind lyrics. */
export function Visualizer({ id, color, secondary, playing }: VisualizerProps) {
  if (id === 'off') return null;

  const style = {
    ['--viz-color' as string]: color,
    ['--viz-secondary' as string]: secondary,
  };

  return (
    <div className={s.musicVisualizer} data-visualizer={id} data-playing={playing} data-audio-background="" style={style} aria-hidden="true">
      {id === 'orb' && (
        <svg className={s.visualizerSvg} viewBox="0 0 1000 500">
          {[85, 125, 165].map((radius) => <circle key={radius} className={s.orbRing} cx="500" cy="250" r={radius} />)}
          <circle className={s.orbCore} cx="500" cy="250" r="52" />
        </svg>
      )}
      {id === 'vinyl' && (
        <svg className={s.visualizerSvg} viewBox="0 0 1000 500">
          <g className={s.vinylDisc} transform="translate(500 250)">
            <circle r="175" />
            <circle r="145" />
            <circle r="112" />
            <circle r="76" />
            <circle className={s.vinylLabel} r="43" />
            <circle className={s.vinylHole} r="5" />
          </g>
        </svg>
      )}
      {id === 'waterfall' && (
        <div className={s.waterfall}>
          {BARS.map((bar, i) => <i key={i} style={{ height: `${bar.height}%`, animationDelay: bar.delay }} />)}
        </div>
      )}
      {id === 'scope' && (
        <svg className={s.visualizerSvg} viewBox="0 0 1000 500">
          <path className={s.scopeLine} d="M30 250 C110 250 110 110 190 110 S270 390 350 390 S430 150 510 150 S590 320 670 320 S750 205 830 205 S910 250 970 250" />
          <path className={s.scopeLineSecondary} d="M30 250 C130 250 130 210 230 210 S330 292 430 292 S530 198 630 198 S730 260 830 260 S930 250 970 250" />
        </svg>
      )}
      {id === 'particles' && <div className={s.visualizerParticles} />}
      {id === 'terrain' && (
        <svg className={s.visualizerSvg} viewBox="0 0 1000 500" preserveAspectRatio="none">
          <path className={s.terrainBack} d="M0 310 Q170 210 330 312 T660 300 T1000 270 V500 H0 Z" />
          <path className={s.terrainFront} d="M0 390 Q160 275 340 384 T690 360 T1000 335 V500 H0 Z" />
        </svg>
      )}
      {id === 'meters' && (
        <div className={s.meterRow}>
          {BARS.map((bar, i) => <i key={i} style={{ height: `${bar.height}%`, animationDelay: bar.delay }} />)}
        </div>
      )}
      {id === 'starfield' && (
        <svg className={s.visualizerSvg} viewBox="0 0 1000 500">
          {STARS.map((star, i) => (
            <line key={i} className={s.warpStar} x1={star.x} y1={star.y} x2={star.x + 26} y2={star.y + 13} strokeWidth={star.r} style={{ animationDelay: `${-i * 83}ms` }} />
          ))}
        </svg>
      )}
      {id === 'hex' && (
        <svg className={s.visualizerSvg} viewBox="0 0 1000 500">
          {Array.from({ length: 42 }, (_, i) => {
            const column = i % 7;
            const row = Math.floor(i / 7);
            return <polygon key={i} className={s.hexCell} points="25,0 50,14 50,42 25,56 0,42 0,14" transform={`translate(${150 + column * 105} ${72 + row * 62})`} style={{ animationDelay: `${-i * 95}ms` }} />;
          })}
        </svg>
      )}
      {id === 'glitch' && (
        <svg className={s.visualizerSvg} viewBox="0 0 1000 500">
          <rect className={s.glitchFrame} x="195" y="95" width="610" height="310" rx="8" />
          <path className={s.glitchCut} d="M175 178 H420 M580 178 H830 M170 324 H346 M672 324 H835" />
        </svg>
      )}
      {id === 'constellations' && (
        <svg className={s.visualizerSvg} viewBox="0 0 1000 500">
          <path className={s.constellationLines} d="M160 300 L285 165 L430 250 L560 128 L700 230 L840 140 M430 250 L515 380 L700 230 L800 360" />
          {[[160, 300], [285, 165], [430, 250], [560, 128], [700, 230], [840, 140], [515, 380], [800, 360]].map(([x, y], i) => <circle key={i} className={s.constellationStar} cx={x} cy={y} r={i % 3 === 0 ? 5 : 3} />)}
        </svg>
      )}
    </div>
  );
}
