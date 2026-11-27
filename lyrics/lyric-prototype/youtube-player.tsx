import { useEffect, useRef } from 'react';
import s from './app.module.css';

interface YouTubePlayerInstance {
  getCurrentTime: () => number;
  getIframe: () => HTMLIFrameElement;
  destroy: () => void;
}

interface YouTubeApi {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      playerVars: { controls: 1; playsinline: 1; enablejsapi: 1; origin: string };
      events: {
        onReady: (event: { target: YouTubePlayerInstance }) => void;
        onStateChange: (event: { data: number; target: YouTubePlayerInstance }) => void;
        onError: (event: { data: number }) => void;
      };
    }
  ) => YouTubePlayerInstance;
  PlayerState: { PLAYING: number };
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YouTubeApi> | null = null;

function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error('YouTube player API did not initialize.'));
    };

    let script = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    }
    script.addEventListener('error', () => reject(new Error('Could not load the YouTube player API.')), { once: true });
  }).catch((reason: unknown) => {
    apiPromise = null;
    throw reason;
  });

  return apiPromise;
}

interface YouTubePlayerProps {
  videoId: string;
  onTimeChange: (timeMs: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onError: (message: string) => void;
}

/** YouTube iframe player that reports its actual playback position to the lyric clock. */
export function YouTubePlayer({ videoId, onTimeChange, onPlayingChange, onError }: YouTubePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onTimeChange, onPlayingChange, onError });
  callbacks.current = { onTimeChange, onPlayingChange, onError };

  useEffect(() => {
    let player: YouTubePlayerInstance | null = null;
    let frame: number | null = null;
    let isPlaying = false;
    let disposed = false;

    const updateTime = () => {
      if (!player) return;
      const currentTime = player.getCurrentTime();
      if (Number.isFinite(currentTime)) callbacks.current.onTimeChange(currentTime * 1000);
    };
    const pollTime = () => {
      if (disposed || !isPlaying || !player) return;
      updateTime();
      frame = window.requestAnimationFrame(pollTime);
    };

    loadYouTubeApi().then((api) => {
      if (disposed || !containerRef.current) return;
      player = new api.Player(containerRef.current, {
        videoId,
        playerVars: { controls: 1, playsinline: 1, enablejsapi: 1, origin: window.location.origin },
        events: {
          onReady: (event) => {
            player = event.target;
            event.target.getIframe().title = 'YouTube audio and video player';
            updateTime();
          },
          onStateChange: (event) => {
            isPlaying = event.data === api.PlayerState.PLAYING;
            callbacks.current.onPlayingChange(isPlaying);
            if (frame !== null) window.cancelAnimationFrame(frame);
            frame = null;
            updateTime();
            if (isPlaying) frame = window.requestAnimationFrame(pollTime);
          },
          onError: () => callbacks.current.onError('YouTube could not play this video. Check that the video is available and allows embedding.'),
        },
      });
    }).catch((reason: unknown) => {
      if (!disposed) callbacks.current.onError(reason instanceof Error ? reason.message : 'Could not load the YouTube player.');
    });

    return () => {
      disposed = true;
      isPlaying = false;
      if (frame !== null) window.cancelAnimationFrame(frame);
      player?.destroy();
    };
  }, [videoId]);

  return <div ref={containerRef} className={s.embedPlayer} data-provider="youtube" />;
}
