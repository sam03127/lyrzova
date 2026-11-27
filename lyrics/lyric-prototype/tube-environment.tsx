import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { EnvironmentMode } from './settings.js';

export type TubeLyricPalette = [string, string, string];

const PALETTES: Record<EnvironmentMode, [string, string, string, string]> = {
  obsidian: ['#07080A', '#22252A', '#87909B', '#D7DDE5'],
  midnight: ['#07090C', '#1D232B', '#8295AE', '#D9E1EC'],
  platinum: ['#08090B', '#51565F', '#BCC4CE', '#F1F4F7'],
  amethyst: ['#08090B', '#24272D', '#8A919D', '#D6DBE2'],
  rosewood: ['#090A0D', '#25272C', '#9299A2', '#D3D8DF'],
  champagne: ['#090A0C', '#292A2D', '#A8ABB0', '#E3E5E8'],
};

interface TubeEnvironmentProps {
  mode: EnvironmentMode;
  preserveDrawingBuffer?: boolean;
  animate?: boolean;
  cameraMotion?: number;
  lyricPalette?: TubeLyricPalette;
  lyricProgress?: number;
  interactive?: boolean;
}

/** Reflective tubes with optional slow ambient drift, independent of playback. */
export function TubeEnvironment({
  mode,
  preserveDrawingBuffer = false,
  animate = false,
  cameraMotion = 0,
  lyricPalette,
  lyricProgress = 0,
  interactive = false,
}: TubeEnvironmentProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  const cameraMotionRef = useRef(cameraMotion);
  const lyricPaletteRef = useRef(lyricPalette);
  const lyricProgressRef = useRef(lyricProgress);
  const pointerRef = useRef({ x: 0, y: 0 });
  const paletteUpdater = useRef<(nextMode: EnvironmentMode, nextLyricPalette?: TubeLyricPalette) => void>(() => {});
  modeRef.current = mode;
  cameraMotionRef.current = cameraMotion;
  lyricPaletteRef.current = lyricPalette;
  lyricProgressRef.current = lyricProgress;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: preserveDrawingBuffer,
        powerPreference: 'high-performance',
        preserveDrawingBuffer,
      });
    } catch {
      host.dataset.fallback = 'true';
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, preserveDrawingBuffer ? 1.25 : 1));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 11);

    const palette = PALETTES[modeRef.current];
    const fog = new THREE.FogExp2(palette[0], 0.018);
    scene.fog = fog;

    const ambient = new THREE.AmbientLight(palette[3], 0.42);
    scene.add(ambient);
    const key = new THREE.PointLight(palette[3], 18, 30);
    key.position.set(-5, 4, 7);
    scene.add(key);
    const rim = new THREE.PointLight(palette[2], 12, 24);
    rim.position.set(6, -4, 5);
    scene.add(rim);

    const group = new THREE.Group();
    scene.add(group);
    const tubes: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const offset = (i - 4) * 0.82;
      const points = [
        new THREE.Vector3(side * (3.8 + (i % 3) * 0.32), -5.5 + offset * 0.25, -1.5 + i * 0.12),
        new THREE.Vector3(side * (1.8 + (i % 2) * 0.8), -1.8 + offset * 0.38, -0.6 + i * 0.08),
        new THREE.Vector3(side * (4.1 - (i % 3) * 0.7), 1.2 + offset * 0.28, 0.2 - i * 0.03),
        new THREE.Vector3(side * (2.2 + (i % 2) * 1.1), 5.4 + offset * 0.18, -0.8 + i * 0.08),
      ];
      const curve = new THREE.CatmullRomCurve3(points);
      const geometry = new THREE.TubeGeometry(curve, 64, 0.055 + (i % 3) * 0.018, 8, false);
      const material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(i % 3 === 0 ? palette[3] : palette[2]),
        emissive: new THREE.Color(palette[2]),
        emissiveIntensity: 0.22,
        metalness: 0.72,
        roughness: 0.22,
        clearcoat: 0.8,
        clearcoatRoughness: 0.18,
        transparent: true,
        opacity: 0.72,
      });
      const tube = new THREE.Mesh(geometry, material);
      tube.rotation.z = i * 0.055;
      group.add(tube);
      tubes.push(tube);
    }

    const updatePalette = (nextMode: EnvironmentMode, nextLyricPalette?: TubeLyricPalette) => {
      const nextPalette = PALETTES[nextMode];
      const tubeColors = nextLyricPalette ?? [nextPalette[3], nextPalette[2], nextPalette[1]];
      fog.color.set(nextPalette[0]);
      ambient.color.set(tubeColors[0]);
      key.color.set(tubeColors[1]);
      rim.color.set(tubeColors[2]);
      tubes.forEach((tube, index) => {
        const material = tube.material as THREE.MeshPhysicalMaterial;
        material.color.set(tubeColors[index % tubeColors.length]);
        material.emissive.set(tubeColors[(index + 1) % tubeColors.length]);
        material.emissiveIntensity = nextLyricPalette ? 0.82 : 0.22;
        material.opacity = nextLyricPalette ? 0.9 : 0.72;
        material.metalness = nextLyricPalette ? 0.4 : 0.72;
      });
      renderer.render(scene, camera);
    };

    paletteUpdater.current = updatePalette;
    updatePalette(modeRef.current, lyricPaletteRef.current);
    const resize = () => {
      const rect = host.getBoundingClientRect();
      const pixelRatio = Math.min(
        window.devicePixelRatio,
        preserveDrawingBuffer ? 1.25 : rect.width * rect.height > 1_600_000 ? 0.75 : 1,
      );
      if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
      renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height), false);
      camera.aspect = rect.width / Math.max(1, rect.height);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let frame = 0;
    if (animate) {
      const startTime = performance.now();
      let pointerX = 0;
      let pointerY = 0;
      let smoothProgress = lyricProgressRef.current;
      const renderAmbientMotion = (now: number) => {
        const elapsed = (now - startTime) / 1000;
        const amount = cameraMotionRef.current;
        const target = pointerRef.current;
        pointerX += (target.x - pointerX) * 0.035;
        pointerY += (target.y - pointerY) * 0.035;
        smoothProgress += (lyricProgressRef.current - smoothProgress) * 0.045;
        group.rotation.y = Math.sin(elapsed * 0.16 + smoothProgress * 2.2) * 0.025 * amount + pointerX * 0.08 * amount;
        group.rotation.x = Math.sin(elapsed * 0.12 + smoothProgress * 1.7) * 0.015 * amount - pointerY * 0.045 * amount;
        group.position.x = Math.sin(smoothProgress * Math.PI) * 0.12 * amount;
        group.position.y = Math.sin(elapsed * 0.32 + smoothProgress * 2.2) * 0.06 * amount + pointerY * 0.06 * amount;
        renderer.render(scene, camera);
        frame = requestAnimationFrame(renderAmbientMotion);
      };
      frame = requestAnimationFrame(renderAmbientMotion);
    }

    return () => {
      paletteUpdater.current = () => {};
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          (Array.isArray(child.material) ? child.material : [child.material]).forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [animate, preserveDrawingBuffer]);

  useEffect(() => {
    paletteUpdater.current(mode, lyricPalette);
  }, [lyricPalette, mode]);

  return (
    <div
      ref={hostRef}
      className="tubeEnvironment"
      data-lyric-tubes={lyricPalette ? 'true' : undefined}
      aria-hidden="true"
      onPointerMove={interactive ? (event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        pointerRef.current.x = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1;
        pointerRef.current.y = ((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 2 - 1;
      } : undefined}
      onPointerLeave={interactive ? () => { pointerRef.current = { x: 0, y: 0 }; } : undefined}
    />
  );
}
