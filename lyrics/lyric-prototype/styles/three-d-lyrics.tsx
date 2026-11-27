import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { StyleProps } from '../lyric-types.js';
import { iconFor } from '../word-icons.js';
import { getActiveWordIndex, getThreeDTarget, type ThreeDPreset, type ThreeDTransform } from './three-d-layout.js';
import s from './lyric-styles.module.css';

interface ThreeDWordMesh {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  wordIndex: number;
  start: number;
  end: number;
  texture: THREE.CanvasTexture;
  current: ThreeDTransform;
  finalX: number;
  fitScale: number;
  accent: boolean;
}

interface CachedWordTexture {
  texture: THREE.CanvasTexture;
  aspect: number;
  lastUsed: number;
}

interface ThreeDColors {
  lyric: THREE.Color;
  highlight: THREE.Color;
  secondary: THREE.Color;
  gold: THREE.Color;
}

const INITIAL_COLORS: ThreeDColors = {
  lyric: new THREE.Color('#f1f3f6'),
  highlight: new THREE.Color('#bcc8d6'),
  secondary: new THREE.Color('#a2aab5'),
  gold: new THREE.Color('#ffd685'),
};

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform vec3 uLyric;
  uniform vec3 uHighlight;
  uniform vec3 uSecondary;
  uniform float uTone;
  uniform float uProgress;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float glyph = texture2D(uMap, vUv).a;
    if (glyph < 0.012) discard;
    vec3 color = uSecondary;
    if (uTone > 0.5) color = uLyric;
    if (uTone > 1.5) {
      float sweep = smoothstep(uProgress - 0.018, uProgress + 0.018, vUv.x);
      color = mix(uHighlight, uSecondary, sweep);
    }
    gl_FragColor = vec4(color, glyph * uOpacity);
  }
`;

function colorFromCss(value: string): THREE.Color {
  const probe = document.createElement('span');
  probe.style.color = value;
  if (!probe.style.color) throw new Error(`Unsupported lyric color: ${value}`);
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  document.body.append(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();

  const srgb = resolved.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/i);
  if (srgb) return new THREE.Color(Number(srgb[1]), Number(srgb[2]), Number(srgb[3]));

  const rgb = resolved.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (!rgb) throw new Error(`Could not resolve lyric color: ${value}`);
  return new THREE.Color(Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255);
}

function createWordTexture(text: string, fontFamily: string, accent: boolean): { texture: THREE.CanvasTexture; aspect: number } {
  const emoji = iconFor(text);
  const label = emoji ? `${text} ${emoji}` : text;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not create a canvas context for the 3D lyric text.');

  const fontSize = 156;
  const fontStyle = accent ? 'italic 700' : '800';
  const font = `${fontStyle} ${fontSize}px ${accent ? '"Cormorant Garamond", Georgia, serif' : fontFamily}`;
  context.font = font;
  const metrics = context.measureText(label);
  const padX = 84;
  const padY = 68;
  canvas.width = Math.max(64, Math.ceil(metrics.width + padX * 2));
  canvas.height = Math.ceil(fontSize * 1.45 + padY * 2);

  context.font = font;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.shadowColor = accent ? 'rgba(255, 204, 102, 0.65)' : 'rgba(255, 255, 255, 0.28)';
  context.shadowBlur = accent ? 32 : 16;
  context.fillStyle = '#ffffff';
  context.fillText(label, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return { texture, aspect: canvas.width / canvas.height };
}

function disposeWords(group: THREE.Group, words: ThreeDWordMesh[], disposeTextures = true) {
  words.forEach(({ mesh, texture }) => {
    group.remove(mesh);
    if (disposeTextures) texture.dispose();
    mesh.material.dispose();
    mesh.geometry.dispose();
  });
  words.length = 0;
}

function applyTransform(mesh: THREE.Mesh, transform: ThreeDTransform) {
  mesh.position.set(transform.x, transform.y, transform.z);
  mesh.rotation.set(transform.rx, transform.ry, transform.rz);
  mesh.scale.setScalar(transform.s);
}

function ThreeDLyrics({ track, time, lineIndex, theme, preset }: StyleProps & { preset: ThreeDPreset }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const wordsRef = useRef<ThreeDWordMesh[]>([]);
  const textureCacheRef = useRef(new Map<string, CachedWordTexture>());
  const textureClockRef = useRef(0);
  const latestRef = useRef({ time, theme, words: track.lines[lineIndex]?.words ?? [], preset });
  const colorsRef = useRef<ThreeDColors>(INITIAL_COLORS);
  const [error, setError] = useState('');
  const line = track.lines[lineIndex];
  latestRef.current = { time, theme, words: line?.words ?? [], preset };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : String(cause);
      setError(`3D lyrics need WebGL, but the renderer could not start: ${detail}`);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 8.2);
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const group = new THREE.Group();
    groupRef.current = group;
    scene.add(group);

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    resizeObserver?.observe(container);
    window.addEventListener('resize', resize);
    resize();

    const timer = new THREE.Timer();
    timer.connect(document);
    let frameId = 0;
    const render = (timestamp: number) => {
      frameId = requestAnimationFrame(render);
      timer.update(timestamp);
      const delta = timer.getDelta();
      const elapsed = timer.getElapsed();
      const currentTime = latestRef.current.time;
      const reduceMotion = reducedMotionQuery.matches;
      const transition = reduceMotion ? 1 : 1 - Math.exp(-delta * 8);
      group.position.y = reduceMotion ? 0 : Math.sin(elapsed * 1.4) * 0.045;
      group.rotation.y = reduceMotion ? 0 : Math.sin(elapsed * 0.7) * 0.035;

      const activeIndex = getActiveWordIndex(latestRef.current.words, currentTime);
      wordsRef.current.forEach((item) => {
        const entered = currentTime >= item.start;
        const currentPreset = latestRef.current.preset;
        const target = getThreeDTarget(currentPreset, item.wordIndex, wordsRef.current.length, activeIndex, item.finalX, item.fitScale, entered);
        const current = item.current;
        current.x += (target.x - current.x) * transition;
        current.y += (target.y - current.y) * transition;
        current.z += (target.z - current.z) * transition;
        current.rx += (target.rx - current.rx) * transition;
        current.ry += (target.ry - current.ry) * transition;
        current.rz += (target.rz - current.rz) * transition;
        current.s += (target.s - current.s) * transition;
        current.o += (target.o - current.o) * transition;
        applyTransform(item.mesh, current);

        const uniforms = item.mesh.material.uniforms;
        const active = currentTime >= item.start && currentTime < item.end;
        uniforms.uTone.value = active ? 2 : currentTime >= item.end ? 1 : 0;
        uniforms.uProgress.value = active
          ? Math.max(0, Math.min(1, (currentTime - item.start) / (item.end - item.start)))
          : 0;
        uniforms.uOpacity.value = current.o;
        uniforms.uLyric.value.copy(colorsRef.current.lyric);
        uniforms.uSecondary.value.copy(colorsRef.current.secondary);
        uniforms.uHighlight.value.copy(item.accent && currentPreset === 'slice' ? colorsRef.current.gold : colorsRef.current.highlight);
      });

      renderer.render(scene, camera);
    };
    frameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frameId);
      timer.dispose();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      disposeWords(group, wordsRef.current, false);
      textureCacheRef.current.forEach(({ texture }) => texture.dispose());
      textureCacheRef.current.clear();
      groupRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    try {
      colorsRef.current = {
        lyric: colorFromCss(theme.lyric),
        highlight: colorFromCss(theme.highlight),
        secondary: colorFromCss(theme.secondary),
        gold: colorFromCss('#ffd685'),
      };
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : String(cause);
      setError(`3D lyric colors could not be resolved: ${detail}`);
    }
  }, [theme.highlight, theme.lyric, theme.secondary]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    disposeWords(group, wordsRef.current, false);
    if (!line) return;

    try {
      const count = line.words.length;
      if (!count) return;

      const baseHeight = 0.88;
      const gap = 0.26;
      const activeTextureKeys = new Set<string>();
      const dimensions = line.words.map((word, index) => {
        const emoji = iconFor(word.text);
        const accent = index === count - 1 || Boolean(emoji);
        const textAccent = preset === 'slice' && accent;
        const cacheKey = JSON.stringify([word.text, theme.fontFamily, textAccent]);
        let cached = textureCacheRef.current.get(cacheKey);
        if (!cached) {
          cached = { ...createWordTexture(word.text, theme.fontFamily, textAccent), lastUsed: 0 };
          textureCacheRef.current.set(cacheKey, cached);
        }
        cached.lastUsed = ++textureClockRef.current;
        activeTextureKeys.add(cacheKey);
        const { texture, aspect } = cached;
        return { word, texture, width: baseHeight * aspect, accent };
      });
      const totalWidth = dimensions.reduce((sum, item) => sum + item.width, 0) + gap * (count - 1);
      const container = containerRef.current;
      const aspect = container && container.clientHeight
        ? container.clientWidth / container.clientHeight
        : 16 / 9;
      const viewWidth = 2 * 8.2 * Math.tan((42 * Math.PI) / 360) * aspect;
      const fitScale = Math.min(1, (viewWidth * 0.84) / totalWidth);
      let cursorX = (-totalWidth * fitScale) / 2;
      const activeIndex = Math.max(0, getActiveWordIndex(line.words, latestRef.current.time));

      dimensions.forEach(({ word, texture, width, accent }, index) => {
        const scaledWidth = width * fitScale;
        const finalX = cursorX + scaledWidth / 2;
        cursorX += scaledWidth + gap * fitScale;
        const material = new THREE.ShaderMaterial({
          uniforms: {
            uMap: { value: texture },
            uLyric: { value: colorsRef.current.lyric.clone() },
            uHighlight: { value: colorsRef.current.highlight.clone() },
            uSecondary: { value: colorsRef.current.secondary.clone() },
            uTone: { value: 0 },
            uProgress: { value: 0 },
            uOpacity: { value: 0 },
          },
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const geometry = new THREE.PlaneGeometry(width, baseHeight);
        const mesh = new THREE.Mesh(geometry, material);
        const initial = getThreeDTarget(preset, index, count, activeIndex, finalX, fitScale, false);
        applyTransform(mesh, initial);
        group.add(mesh);
        wordsRef.current.push({
          mesh,
          wordIndex: index,
          start: word.start,
          end: word.end,
          texture,
          current: { ...initial },
          finalX,
          fitScale,
          accent,
        });
      });
      const staleTextures = [...textureCacheRef.current.entries()]
        .filter(([key]) => !activeTextureKeys.has(key))
        .sort((left, right) => left[1].lastUsed - right[1].lastUsed);
      while (textureCacheRef.current.size > 48 && staleTextures.length) {
        const staleTexture = staleTextures.shift();
        if (!staleTexture) break;
        const [key, cached] = staleTexture;
        cached.texture.dispose();
        textureCacheRef.current.delete(key);
      }
    } catch (cause) {
      disposeWords(group, wordsRef.current, false);
      textureCacheRef.current.forEach(({ texture }) => texture.dispose());
      textureCacheRef.current.clear();
      const detail = cause instanceof Error ? cause.message : String(cause);
      setError(`3D lyric text could not be prepared: ${detail}`);
    }
  }, [line, preset, theme.fontFamily]);

  return (
    <div
      ref={containerRef}
      className={s.threeDScene}
      role="img"
      aria-label={line ? `3D lyrics: ${line.text}` : '3D lyric animation'}
    >
      {error && <span className={s.threeDError} role="alert">{error}</span>}
    </div>
  );
}

export function ThreeDRoller(props: StyleProps) {
  return <ThreeDLyrics {...props} preset="roller" />;
}

export function ThreeDSlice(props: StyleProps) {
  return <ThreeDLyrics {...props} preset="slice" />;
}

export function ThreeDOrbit(props: StyleProps) {
  return <ThreeDLyrics {...props} preset="orbit" />;
}

export function ThreeDShockwave(props: StyleProps) {
  return <ThreeDLyrics {...props} preset="shockwave" />;
}

export function ThreeDGlass(props: StyleProps) {
  return <ThreeDLyrics {...props} preset="glass" />;
}

export function ThreeDStack(props: StyleProps) {
  return <ThreeDLyrics {...props} preset="stack" />;
}
