import type { CSSProperties, ReactNode } from 'react';
import type { GlowProfile, LiquidPreset } from './settings.js';

export interface PremiumEffectsProps {
  id: string;
  liquid: LiquidPreset;
  glow: GlowProfile;
  accent: string;
  children: ReactNode;
  applyFilter?: boolean;
  showAmbient?: boolean;
}

/** SVG displacement filters and controlled premium glow profiles. */
export function PremiumEffects({
  id,
  liquid,
  glow,
  accent,
  children,
  applyFilter = true,
  showAmbient = true,
}: PremiumEffectsProps) {
  const presets: Record<LiquidPreset, { scale: number; base: string; octaves: number }> = {
    'soft-underwater': { scale: 5, base: '0.009 0.018', octaves: 2 },
    'liquid-glass': { scale: 7, base: '0.012 0.015', octaves: 3 },
    'fluid-wave': { scale: 9, base: '0.018 0.008', octaves: 2 },
    'chrome-ripple': { scale: 11, base: '0.014 0.012', octaves: 3 },
    'dream-distortion': { scale: 8, base: '0.007 0.022', octaves: 3 },
    'deep-liquid': { scale: 15, base: '0.011 0.018', octaves: 4 },
  };
  const preset = presets[liquid];
  const quiet = 0.18;
  const scale = Math.round(preset.scale * quiet);
  const style = {
    ['--premium-accent' as string]: accent,
    filter: applyFilter ? `url(#${id})` : undefined,
  } as CSSProperties;

  return (
    <>
      {applyFilter && (
        <svg className="premiumFilterDefs" width="0" height="0" aria-hidden="true">
          <filter id={id} x="-12%" y="-18%" width="124%" height="136%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency={preset.base} numOctaves={preset.octaves} seed={8} result="noise">
              <animate attributeName="baseFrequency" dur="14s" repeatCount="indefinite"
                values={`${preset.base};${liquid === 'fluid-wave' ? '0.022 0.007' : '0.012 0.014'};${preset.base}`} />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale={scale} xChannelSelector="R" yChannelSelector="B">
              <animate attributeName="scale" dur="1.8s" repeatCount="indefinite"
                values={`${Math.max(1, scale - 1)};${scale};${Math.max(1, scale - 1)}`} />
            </feDisplacementMap>
          </filter>
        </svg>
      )}
      <div className={`premiumEffects premiumGlow-${glow} premiumLiquid-${liquid}`} data-liquid={liquid} data-glow={glow} style={style}>
        {showAmbient && <div className="premiumLightSweep" aria-hidden="true" />}
        {children}
      </div>
    </>
  );
}
