import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { LyricLine, StyleProps } from '../lyric-types.js';
import { clamp01, seededRandom } from '../lyric-sync.js';
import { getLyricEmojis } from './lyricEmoji.js';
import { wordStyle } from './word.js';
import { createConstellationConnections } from './constellation-layout.js';
import type { ConstellationConnection, ConstellationPoint, WordBounds } from './constellation-layout.js';
import s from './lyric-styles.module.css';

interface Point {
  x: number;
  y: number;
}

interface Scene {
  line: LyricLine;
  points: Point[];
}

interface SceneGeometry {
  connections: ConstellationConnection[];
  anchors: Array<{ wordIndex: number; point: ConstellationPoint }>;
}

interface EmojiPlacement {
  symbol: string;
  wordIndex: number;
}

const NODE_POINTS: Point[] = [
  { x: 14, y: 17 }, { x: 38, y: 17 }, { x: 62, y: 17 }, { x: 86, y: 17 },
  { x: 14, y: 50 }, { x: 38, y: 50 }, { x: 62, y: 50 }, { x: 86, y: 50 },
  { x: 14, y: 83 }, { x: 38, y: 83 }, { x: 62, y: 83 }, { x: 86, y: 83 },
];

function createScene(line: LyricLine): Scene {
  const random = seededRandom(line.index * 7919 + 31);
  const strides = [5, 7, 11];
  const stride = strides[line.index % strides.length];
  const offset = Math.floor(random() * NODE_POINTS.length);
  const points = line.words.map((_, index) => {
    const point = NODE_POINTS[(offset + index * stride) % NODE_POINTS.length];
    return {
      x: point.x + (random() - 0.5) * 3,
      y: point.y + (random() - 0.5) * 3,
    };
  });
  return { line, points };
}

function sceneOpacity(line: LyricLine, time: number): number {
  const fadeIn = clamp01((time - (line.start - 620)) / 520);
  const fadeOut = clamp01((line.end + 760 - time) / 760);
  return Math.min(fadeIn, fadeOut);
}

function getEmojiPlacements(line: LyricLine): EmojiPlacement[] {
  const emojis = getLyricEmojis(line.text, Math.min(2, line.words.length));
  return emojis.map((symbol, index) => ({
    symbol,
    wordIndex: Math.min(
      line.words.length - 1,
      Math.floor(((index + 1) * line.words.length) / (emojis.length + 1)),
    ),
  }));
}

function sameGeometry(previous: Map<number, SceneGeometry>, next: Map<number, SceneGeometry>): boolean {
  if (previous.size !== next.size) return false;
  for (const [lineIndex, geometry] of next) {
    const oldGeometry = previous.get(lineIndex);
    if (!oldGeometry || oldGeometry.connections.length !== geometry.connections.length) return false;
    for (let index = 0; index < geometry.connections.length; index += 1) {
      if (oldGeometry.connections[index].path !== geometry.connections[index].path) return false;
    }
  }
  return true;
}

function measureScenes(root: HTMLDivElement, scenes: Scene[]): Map<number, SceneGeometry> | undefined {
  const rootRect = root.getBoundingClientRect();
  if (rootRect.width < 1 || rootRect.height < 1) return undefined;
  const next = new Map<number, SceneGeometry>();

  for (const scene of scenes) {
    const layer = root.querySelector<HTMLElement>(`[data-scene-line="${scene.line.index}"]`);
    if (!layer) continue;
    const nodes = Array.from(layer.querySelectorAll<HTMLElement>('[data-word-index]'));
    if (nodes.length < 2) {
      next.set(scene.line.index, { connections: [], anchors: [] });
      continue;
    }
    const scaleX = 1000 / rootRect.width;
    const scaleY = 500 / rootRect.height;
    const round = (value: number) => Math.round(value * 10) / 10;
    const bounds: WordBounds[] = nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return {
        left: round((rect.left - rootRect.left) * scaleX),
        right: round((rect.right - rootRect.left) * scaleX),
        top: round((rect.top - rootRect.top) * scaleY),
        bottom: round((rect.bottom - rootRect.top) * scaleY),
      };
    });
    const connections = createConstellationConnections(bounds, scene.line.index);
    const anchors = new Map<number, ConstellationPoint>();
    for (const connection of connections) {
      if (!anchors.has(connection.from)) anchors.set(connection.from, connection.start);
      if (!anchors.has(connection.to)) anchors.set(connection.to, connection.end);
    }
    next.set(scene.line.index, {
      connections,
      anchors: Array.from(anchors, ([wordIndex, point]) => ({ wordIndex, point })),
    });
  }
  return next;
}

/**
 * Words form a softly drifting, timestamp-driven constellation. Connections
 * are measured from rendered word boxes and update only when layout changes.
 */
export function Constellation({ track, time, lineIndex, theme }: StyleProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState<Map<number, SceneGeometry>>(() => new Map());
  const activePosition = track.lines.findIndex((line) => line.index === lineIndex);
  const currentPosition = activePosition < 0 ? 0 : activePosition;
  const visibleLines = useMemo(
    () => track.lines.slice(Math.max(0, currentPosition - 1), currentPosition + 2),
    [track, currentPosition],
  );
  const scenes = useMemo(() => visibleLines.map(createScene), [visibleLines]);
  const activeLine = track.lines.find((line) => line.index === lineIndex);
  const emojisByLine = useMemo(() => {
    const result = new Map<number, EmojiPlacement[]>();
    scenes.forEach(({ line }) => result.set(line.index, getEmojiPlacements(line)));
    return result;
  }, [scenes]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    let frame = 0;
    let disposed = false;
    const measure = () => {
      frame = 0;
      if (disposed) return;
      const next = measureScenes(root, scenes);
      if (next) setGeometry((previous) => sameGeometry(previous, next) ? previous : next);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    root.querySelectorAll<HTMLElement>('[data-word-index]').forEach((node) => observer.observe(node));
    schedule();
    void document.fonts.ready.then(schedule);

    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [scenes]);

  return (
    <div
      ref={rootRef}
      className={s.constellationRoot}
      role="img"
      aria-label={activeLine ? `Lyrics: ${activeLine.text}` : 'Constellation lyric visualization'}
    >
      <svg className={s.constellationSky} viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
        {scenes.map(({ line }) => {
          const sceneGeometry = geometry.get(line.index);
          const opacity = sceneOpacity(line, time);
          return (
            <g key={line.index} className={s.constellationScene} style={{ opacity }}>
              {sceneGeometry?.connections.map(({ from, to, path }) => {
                const fromWord = line.words[from];
                const toWord = line.words[to];
                const revealed = time >= Math.min(fromWord.start, toWord.start);
                const singing =
                  (time >= fromWord.start && time < fromWord.end) ||
                  (time >= toWord.start && time < toWord.end);
                return (
                  <g key={`${from}-${to}`}>
                    <path
                      className={[
                        s.constellationConnection,
                        revealed ? s.constellationConnectionVisible : '',
                        singing ? s.constellationConnectionSinging : '',
                      ].filter(Boolean).join(' ')}
                      d={path}
                      pathLength={1}
                      stroke={singing ? theme.highlight : theme.secondary}
                    />
                    {revealed && (
                      <path
                        className={s.constellationLight}
                        d={path}
                        pathLength={1}
                        stroke={theme.highlight}
                      />
                    )}
                  </g>
                );
              })}
              {sceneGeometry?.anchors.map(({ wordIndex, point }) => {
                const word = line.words[wordIndex];
                const active = time >= word.start && time < word.end;
                const lit = time >= word.start;
                return (
                  <circle
                    key={wordIndex}
                    className={s.constellationAnchor}
                    cx={point.x}
                    cy={point.y}
                    r={active ? 2.3 : 1.5}
                    opacity={active ? 0.98 : lit ? 0.72 : 0.2}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>
      {scenes.map(({ line, points }) => {
        const emojiPlacements = emojisByLine.get(line.index) ?? [];
        return (
          <div
            key={line.index}
            className={s.constellationScene}
            data-scene-line={line.index}
            style={{ opacity: sceneOpacity(line, time) }}
            aria-hidden={line.index !== lineIndex}
          >
            {line.words.map((word, index) => {
              const active = time >= word.start && time < word.end;
              const completed = time >= word.end;
              const opacity = active ? 1 : completed ? 0.72 : 0.34;
              const emphasized = index === 0 || (index % 3 === 1 && word.text.length > 3);
              return (
                <span
                  key={`${line.index}-${index}`}
                  className={s.constellationNode}
                  data-word-index={index}
                  style={{
                    left: `${points[index].x}%`,
                    top: `${points[index].y}%`,
                    opacity,
                    ['--word-delay' as string]: `${Math.min(index * 72, 540)}ms`,
                  }}
                >
                  <span className={s.constellationEntry}>
                    <span
                      className={[
                        s.constellationWord,
                        s.constellationWordBase,
                        emphasized ? s.constellationWordSerif : '',
                        active ? s.constellationWordActive : '',
                      ].filter(Boolean).join(' ')}
                      style={{
                        color: active ? theme.secondary : completed ? theme.lyric : theme.secondary,
                      }}
                    >
                      {word.text}
                      {active && (
                        <span
                          className={s.constellationWordFill}
                          style={wordStyle(word, time, theme)}
                          aria-hidden="true"
                        >
                          {word.text}
                        </span>
                      )}
                    </span>
                  </span>
                  {emojiPlacements
                    .filter((placement) => placement.wordIndex === index)
                    .map(({ symbol, wordIndex }) => {
                      const word = line.words[wordIndex];
                      const opacity = Math.min(
                        clamp01((time - (word.start - 120)) / 220),
                        clamp01((word.end + 420 - time) / 320),
                      );
                      return (
                        <span
                          key={`${symbol}-${wordIndex}`}
                          className={[
                            s.constellationSymbol,
                            opacity > 0 ? s.constellationSymbolVisible : '',
                          ].filter(Boolean).join(' ')}
                          style={{ opacity }}
                          aria-hidden="true"
                        >
                          {symbol}
                        </span>
                      );
                    })}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
