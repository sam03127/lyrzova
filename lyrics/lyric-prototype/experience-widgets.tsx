import { useEffect, useRef, useState } from 'react';
import type { LyricTrack } from './lyric-types.js';
import type { WidgetId } from './settings.js';
import s from './app.module.css';

interface WeatherSnapshot {
  temperature: number;
  code: number;
}

interface WeatherResponse {
  current?: {
    temperature_2m?: unknown;
    weather_code?: unknown;
  };
}

function isWeatherResponse(value: unknown): value is WeatherResponse {
  return typeof value === 'object'
    && value !== null
    && 'current' in value
    && typeof value.current === 'object'
    && value.current !== null;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / (1024 ** 3)).toFixed(1)} GB`;
  return `${Math.round(bytes / (1024 ** 2))} MB`;
}

function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function weatherLabel(code: number): string {
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Fog';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 99) return 'Thunderstorm';
  return 'Current conditions';
}

interface WidgetDockProps {
  widgets: WidgetId[];
  track: LyricTrack | null;
  time: number;
  playing: boolean;
}

/** Browser-scoped Now Playing, stats, calendar, weather, device, and storage cards. */
export function WidgetDock({ widgets, track, time, playing }: WidgetDockProps) {
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [weatherMessage, setWeatherMessage] = useState('');
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null);
  const [storageMessage, setStorageMessage] = useState('');
  const safeTime = track ? Math.max(0, Math.min(track.duration, time)) : 0;
  const trackProgress = track ? safeTime / Math.max(1, track.duration) : 0;
  const lineCount = track?.lines.length ?? 0;
  const navigatorMemory = typeof navigator === 'undefined'
    ? undefined
    : (navigator as Navigator & { deviceMemory?: number }).deviceMemory;

  useEffect(() => {
    if (!widgets.includes('calendar')) return undefined;
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, [widgets]);

  useEffect(() => {
    if (!widgets.includes('disk')) return undefined;
    if (!navigator.storage?.estimate) {
      setStorageMessage('Storage estimate unavailable in this browser.');
      return undefined;
    }

    let active = true;
    void navigator.storage.estimate().then((estimate) => {
      if (!active) return;
      if (typeof estimate.usage !== 'number' || typeof estimate.quota !== 'number') {
        setStorageMessage('This browser did not provide a storage estimate.');
        return;
      }
      setStorage({ usage: estimate.usage, quota: estimate.quota });
      setStorageMessage('');
    }).catch((error: unknown) => {
      if (!active) return;
      setStorageMessage(error instanceof Error ? error.message : String(error));
    });
    return () => { active = false; };
  }, [widgets]);

  const startWeatherLookup = () => {
    setWeatherMessage('Waiting for location permission…');
    if (!navigator.geolocation) {
      setWeatherMessage('Location is not available in this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition((position) => {
      const latitude = Number(position.coords.latitude.toFixed(2));
      const longitude = Number(position.coords.longitude.toFixed(2));
      void fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`)
        .then(async (response) => {
          if (!response.ok) throw new Error(`Weather service returned ${response.status}.`);
          const payload: unknown = await response.json();
          if (!isWeatherResponse(payload)) throw new Error('Weather service returned an unexpected response.');
          const temperature = payload.current?.temperature_2m;
          const code = payload.current?.weather_code;
          if (typeof temperature !== 'number' || typeof code !== 'number') {
            throw new Error('Weather service did not include current conditions.');
          }
          setWeather({ temperature, code });
          setWeatherMessage('');
        })
        .catch((error: unknown) => {
          setWeatherMessage(error instanceof Error ? error.message : String(error));
        });
    }, (error) => {
      setWeatherMessage(error.message || 'Location permission was not granted.');
    }, { maximumAge: 300_000, timeout: 10_000 });
  };

  if (!widgets.length) return null;

  return (
    <section className={s.widgetDock} aria-label="Desktop cards">
      {widgets.includes('now-playing') && (
        <article className={s.widgetCard}>
          <span className={s.widgetEyebrow}>Now playing</span>
          <strong>{track?.title ?? 'No track loaded'}</strong>
          <span>{track?.artist ?? 'Search for a song to begin'}</span>
          <div className={s.widgetProgress} role="progressbar" aria-valuenow={Math.round(trackProgress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ transform: `scaleX(${trackProgress})` }} />
          </div>
          <small>{playing ? 'Playing' : 'Paused'} · {Math.round(trackProgress * 100)}%</small>
        </article>
      )}
      {widgets.includes('stats') && (
        <article className={s.widgetCard}>
          <span className={s.widgetEyebrow}>Playback stats</span>
          <strong>{lineCount ? `${lineCount} lyric lines` : 'Waiting for lyrics'}</strong>
          <span>{track ? `${formatDuration(safeTime)} elapsed · ${Math.round(trackProgress * 100)}% complete` : 'Load a track to see stats'}</span>
          <small>{track ? `${track.album} · ${playing ? 'In motion' : 'On pause'}` : 'Local playback information'}</small>
        </article>
      )}
      {widgets.includes('calendar') && (
        <article className={s.widgetCard}>
          <span className={s.widgetEyebrow}>Calendar & clock</span>
          <strong>{new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(now)}</strong>
          <span>{new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', year: 'numeric' }).format(now)}</span>
          <small>{new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(now)}</small>
        </article>
      )}
      {widgets.includes('weather') && (
        <article className={s.widgetCard}>
          <span className={s.widgetEyebrow}>Weather · your location</span>
          {weather ? (
            <>
              <strong>{Math.round(weather.temperature)}°</strong>
              <span>{weatherLabel(weather.code)}</span>
            </>
          ) : (
            <>
              <strong>Local forecast</strong>
              <button type="button" className={s.widgetAction} onClick={startWeatherLookup}>Use location for weather</button>
            </>
          )}
          {weatherMessage && <small role="status">{weatherMessage}</small>}
          <small>Only after you choose: coordinates rounded to ~1 km are sent to Open-Meteo for the forecast.</small>
        </article>
      )}
      {widgets.includes('system') && (
        <article className={s.widgetCard}>
          <span className={s.widgetEyebrow}>Device overview</span>
          <strong>{navigatorMemory ? `~${navigatorMemory} GB RAM` : 'System metrics unavailable'}</strong>
          <span>Browser-reported memory class</span>
          <small>This is an estimate, not live OS telemetry.</small>
        </article>
      )}
      {widgets.includes('disk') && (
        <article className={s.widgetCard}>
          <span className={s.widgetEyebrow}>Browser storage</span>
          <strong>{storage ? `${formatBytes(storage.usage)} used` : 'Site storage estimate'}</strong>
          <span>{storage ? `of ${formatBytes(storage.quota)} available to this site` : storageMessage}</span>
          <small>Browser quota only; not total disk space.</small>
        </article>
      )}
    </section>
  );
}

/** A low-cost pointer halo with no React updates during pointer movement. */
export function CursorTrail({ enabled, color }: { enabled: boolean; color: string }) {
  const trailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let frame = 0;
    let x = 0;
    let y = 0;
    const update = () => {
      frame = 0;
      const trail = trailRef.current;
      if (!trail) return;
      trail.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      trail.dataset.active = 'true';
    };
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const onLeave = () => {
      if (trailRef.current) trailRef.current.dataset.active = 'false';
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <div ref={trailRef} className={s.cursorTrail} style={{ ['--cursor-color' as string]: color }} aria-hidden="true" />;
}
