import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { MoodPalette } from '../lyric-mood.js';
import { seededRandom } from '../lyric-sync.js';
import s from './lyric-styles.module.css';

const PARTICLE_COUNT = 360;

const VERTEX_SHADER = `
uniform float uTime;
uniform float uProgress;
uniform float uAccent;
uniform float uDepth;
uniform float uDirection;
uniform float uDrift;
uniform float uIntensity;
uniform float uTwinkle;
uniform float uWander;
uniform float uRepel;
uniform float uSize;
uniform float uVariety;
uniform float uPointerActive;
uniform float uAspect;
uniform float uPixelRatio;
uniform vec2 uPointer;
uniform vec3 uColor;
uniform vec3 uAccentColor;
uniform vec3 uSecondaryColor;
attribute float aDepth;
attribute float aPhase;
attribute float aSpeed;
attribute float aSize;
attribute float aTone;
varying vec3 vColor;
varying float vAlpha;
varying float vSoftness;

void main() {
  float lyricPhase = uProgress * 6.2831853;
  float depth = mix(0.5, aDepth, uDepth);
  float pace = uDrift * mix(0.35, 1.15, depth) * aSpeed;
  float angle = uDirection + (uProgress - 0.5) * 0.45;
  vec2 travel = vec2(cos(angle), sin(angle));
  vec2 point = position.xy + travel * uTime * pace * 0.012;
  point.x += sin(uTime * pace + aPhase + lyricPhase) * uWander * 0.035 * depth;
  point.y += cos(uTime * pace * 0.87 + aPhase + lyricPhase * 0.7) * uWander * 0.025 * depth;
  point = mod(point + 1.0, 2.0) - 1.0;

  vec2 away = point - uPointer;
  vec2 screenAway = away * vec2(uAspect, 1.0);
  float lens = exp(-dot(screenAway, screenAway) * 8.0) * uPointerActive * uRepel * 0.11;
  point += normalize(away + vec2(0.0001)) * lens;
  gl_Position = vec4(point, 0.0, 1.0);

  float twinkle = 1.0 - uTwinkle * 0.35 * (0.5 + 0.5 * sin(uTime * (0.3 + aSpeed) + aPhase));
  gl_PointSize = uSize * aSize * mix(0.6, 1.8, depth) * twinkle * uPixelRatio;
  vAlpha = mix(0.18, 0.88, depth) * uIntensity * twinkle;
  vSoftness = mix(0.92, 0.48, depth);
  float accentLimit = clamp(uAccent, 0.0, 1.0);
  float secondaryLimit = min(accentLimit + (1.0 - accentLimit) * 0.45, 1.0);
  if (aTone < accentLimit) {
    float tint = fract(aTone * 3.1 + uProgress * 0.12) * uVariety * 0.35;
    vColor = mix(uAccentColor, uSecondaryColor, tint);
  } else if (aTone < secondaryLimit) {
    vColor = uSecondaryColor;
  } else {
    vColor = uColor;
  }
}
`;

const FRAGMENT_SHADER = `
uniform float uSoftness;
varying vec3 vColor;
varying float vAlpha;
varying float vSoftness;

void main() {
  float radius = length(gl_PointCoord - vec2(0.5)) * 2.0;
  float edge = 0.12 + uSoftness * vSoftness * 0.32;
  float core = 1.0 - smoothstep(0.08, edge, radius);
  float halo = exp(-radius * radius * (5.0 + uSoftness * 5.0)) * 0.32;
  float alpha = (core + halo) * vAlpha;
  if (alpha < 0.008) discard;
  gl_FragColor = vec4(vColor * (0.82 + halo), alpha);
}
`;

interface LyricParticlesBackgroundProps {
  palette: MoodPalette;
  progress: number;
  playing: boolean;
  stage?: boolean;
}

/** A low-cost, lyric-colored particle field behind the lyric stage. */
export function LyricParticlesBackground({ palette, progress, playing, stage = false }: LyricParticlesBackgroundProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const paletteRef = useRef(palette);
  const progressRef = useRef(progress);
  const playingRef = useRef(playing);
  const pointerRef = useRef({ x: 0, y: 0, active: 0 });
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  paletteRef.current = palette;
  progressRef.current = progress;
  playingRef.current = playing;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: 'low-power',
      });
    } catch (error) {
      host.dataset.fallback = 'true';
      console.error('Could not initialize the lyric particle background.', error);
      return undefined;
    }

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const depths = new Float32Array(PARTICLE_COUNT);
    const phases = new Float32Array(PARTICLE_COUNT);
    const speeds = new Float32Array(PARTICLE_COUNT);
    const sizes = new Float32Array(PARTICLE_COUNT);
    const tones = new Float32Array(PARTICLE_COUNT);
    const random = seededRandom(27631);

    for (let index = 0; index < PARTICLE_COUNT; index += 1) {
      positions[index * 3] = random() * 2 - 1;
      positions[index * 3 + 1] = random() * 2 - 1;
      depths[index] = random();
      phases[index] = random() * Math.PI * 2;
      speeds[index] = 0.35 + random() * 0.9;
      sizes[index] = 1.3 + random() * 2.7;
      tones[index] = random();
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aTone', new THREE.BufferAttribute(tones, 1));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uAccent: { value: 0.35 },
        uDepth: { value: 0.8 },
        uDirection: { value: (40 * Math.PI) / 180 },
        uDrift: { value: 1 },
        uIntensity: { value: 1 },
        uTwinkle: { value: 0.4 },
        uWander: { value: 1 },
        uRepel: { value: 1 },
        uSize: { value: 4 },
        uVariety: { value: 0.5 },
        uPointerActive: { value: 0 },
        uAspect: { value: 1 },
        uPixelRatio: { value: pixelRatio },
        uPointer: { value: new THREE.Vector2() },
        uColor: { value: new THREE.Color(paletteRef.current.lyric) },
        uAccentColor: { value: new THREE.Color(paletteRef.current.highlight) },
        uSecondaryColor: { value: new THREE.Color(paletteRef.current.secondary) },
        uSoftness: { value: 0.45 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    materialRef.current = material;

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(points);
    const camera = new THREE.Camera();

    const resize = () => {
      const bounds = host.getBoundingClientRect();
      const width = Math.max(1, bounds.width);
      const height = Math.max(1, bounds.height);
      renderer.setSize(width, height, false);
      material.uniforms.uAspect.value = width / height;
      material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      renderer.render(scene, camera);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const updatePointer = (event: PointerEvent) => {
      const bounds = renderer.domElement.getBoundingClientRect();
      pointerRef.current.x = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1;
      pointerRef.current.y = 1 - ((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 2;
      pointerRef.current.active = 1;
    };
    const clearPointer = () => {
      pointerRef.current.active = 0;
    };
    if (!reducedMotion) {
      window.addEventListener('pointermove', updatePointer, { passive: true });
      window.addEventListener('pointerout', clearPointer);
      window.addEventListener('blur', clearPointer);
    }

    const startedAt = performance.now();
    let frame = 0;
    let smoothProgress = progressRef.current;
    let pointerX = 0;
    let pointerY = 0;
    let pointerActive = 0;
    const renderFrame = (now: number) => {
      if (document.visibilityState === 'visible') {
        smoothProgress += (Math.max(0, Math.min(1, progressRef.current)) - smoothProgress) * 0.06;
        pointerX += (pointerRef.current.x - pointerX) * 0.08;
        pointerY += (pointerRef.current.y - pointerY) * 0.08;
        pointerActive += (pointerRef.current.active - pointerActive) * 0.08;
        material.uniforms.uTime.value = reducedMotion ? 0 : (now - startedAt) / 1000;
        material.uniforms.uProgress.value = smoothProgress;
        material.uniforms.uPointer.value.set(pointerX, pointerY);
        material.uniforms.uPointerActive.value = pointerActive;
        material.uniforms.uIntensity.value = playingRef.current ? 1 : 0.78;
        renderer.render(scene, camera);
      }
      if (!reducedMotion) frame = window.requestAnimationFrame(renderFrame);
    };
    renderFrame(startedAt);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', updatePointer);
      window.removeEventListener('pointerout', clearPointer);
      window.removeEventListener('blur', clearPointer);
      materialRef.current = null;
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    const uniforms = materialRef.current?.uniforms;
    if (!uniforms) return;
    if (uniforms.uColor.value instanceof THREE.Color) uniforms.uColor.value.set(palette.lyric);
    if (uniforms.uAccentColor.value instanceof THREE.Color) uniforms.uAccentColor.value.set(palette.highlight);
    if (uniforms.uSecondaryColor.value instanceof THREE.Color) uniforms.uSecondaryColor.value.set(palette.secondary);
  }, [palette]);

  return (
    <div
      ref={hostRef}
      className={s.lyricParticlesBackground}
      data-stage={stage ? 'true' : undefined}
      style={{
        ['--particle-accent' as string]: palette.highlight,
        ['--particle-secondary' as string]: palette.secondary,
      }}
      data-lyric-particles=""
      aria-hidden="true"
    />
  );
}
