import { useEffect, useRef, useState } from 'react';
import type { Settings } from './settings.js';
import s from './app.module.css';

type ProfileSchedule = 'manual' | 'morning' | 'day' | 'evening' | 'night';

interface SavedProfile {
  id: string;
  name: string;
  schedule: ProfileSchedule;
  settings: Settings;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isSettings(value: unknown): value is Settings {
  if (!isRecord(value)) return false;
  const isOneOf = (key: string, values: string[]) => values.includes(String(value[key]));
  const widgets = ['now-playing', 'stats', 'calendar', 'weather', 'system', 'disk'];
  return typeof value.lyric === 'string'
    && typeof value.highlight === 'string'
    && typeof value.secondary === 'string'
    && typeof value.matchCover === 'boolean'
    && typeof value.fontId === 'string'
    && typeof value.size === 'number'
    && isOneOf('edgeLightMode', ['default', 'music-sync', 'idle', 'off'])
    && isOneOf('edgeLightColorSource', ['album', 'custom'])
    && isOneOf('edgeLightColorCount', ['1', '2'])
    && isOneOf('edgeLightStyle', ['flow', 'spectrum', 'pulse', 'aurora', 'sweep', 'ripple', 'orbit', 'prism', 'dual', 'spark', 'solid', 'firefly', 'glitch', 'comet', 'pastel', 'minimal'])
    && typeof value.edgeLightColorOne === 'string'
    && typeof value.edgeLightColorTwo === 'string'
    && typeof value.edgeLightThickness === 'number'
    && typeof value.edgeLightGlow === 'number'
    && isOneOf('liquidPreset', ['soft-underwater', 'liquid-glass', 'fluid-wave', 'chrome-ripple', 'dream-distortion', 'deep-liquid'])
    && isOneOf('glowProfile', ['champagne', 'platinum', 'aurora', 'rose', 'minimal'])
    && isOneOf('visualizerId', ['off', 'orb', 'vinyl', 'waterfall', 'scope', 'particles', 'terrain', 'meters', 'starfield', 'hex', 'glitch', 'constellations'])
    && isOneOf('playerSkin', ['classic', 'cassette', 'cd', 'neon'])
    && Array.isArray(value.displays)
    && value.displays.every((display) => typeof display === 'boolean')
    && Array.isArray(value.widgets)
    && value.widgets.every((widget) => typeof widget === 'string' && widgets.includes(widget))
    && typeof value.cursorTrail === 'boolean'
    && typeof value.moodSync === 'boolean'
    && typeof value.keepAwake === 'boolean';
}

function isSavedProfile(value: unknown): value is SavedProfile {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string'
    && typeof value.name === 'string'
    && ['manual', 'morning', 'day', 'evening', 'night'].includes(String(value.schedule))
    && isSettings(value.settings);
}

function getTimeSchedule(hour: number): Exclude<ProfileSchedule, 'manual'> {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'day';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

const STORAGE_KEY = 'lyric-studio-profiles-v1';

/** Stores layouts locally and can apply one automatically by time of day. */
export function ProfileManager({ settings, onApply }: { settings: Settings; onApply: (settings: Settings) => void }) {
  const [profiles, setProfiles] = useState<SavedProfile[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState('');
  const [schedule, setSchedule] = useState<ProfileSchedule>('manual');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const onApplyRef = useRef(onApply);
  const lastAppliedRef = useRef('');
  onApplyRef.current = onApply;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every(isSavedProfile)) {
        throw new Error('Saved profiles are invalid. Remove or recreate them to continue.');
      }
      setProfiles(parsed);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }, [loaded, profiles]);

  useEffect(() => {
    const applyScheduledProfile = () => {
      const now = new Date();
      const slot = getTimeSchedule(now.getHours());
      const profile = profiles.find((item) => item.schedule === slot);
      if (!profile) return;
      const key = `${now.toDateString()}-${slot}-${profile.id}`;
      if (lastAppliedRef.current === key) return;
      lastAppliedRef.current = key;
      onApplyRef.current(profile.settings);
      setMessage(`Applied ${profile.name} for ${slot}.`);
    };

    applyScheduledProfile();
    const timer = window.setInterval(applyScheduledProfile, 60_000);
    return () => window.clearInterval(timer);
  }, [profiles]);

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a profile name first.');
      return;
    }
    if (schedule !== 'manual' && profiles.some((profile) => profile.schedule === schedule)) {
      setError(`A profile is already assigned to ${schedule}. Remove or reschedule it first.`);
      return;
    }
    const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${profiles.length}`;
    setProfiles((current) => [...current, { id, name: trimmed, schedule, settings: { ...settings } }]);
    setName('');
    setError('');
    setMessage(`Saved ${trimmed}.`);
  };

  const remove = (id: string) => {
    setProfiles((current) => current.filter((profile) => profile.id !== id));
    setMessage('Profile removed.');
  };

  return (
    <div className={s.profileManager}>
      <label className={s.profileName}>
        <span>Profile name</span>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={40} placeholder="Late-night silver" />
      </label>
      <label className={s.selectRow}>
        <span>Auto-apply</span>
        <select value={schedule} onChange={(event) => setSchedule(event.target.value as ProfileSchedule)}>
          <option value="manual">Manual only</option>
          <option value="morning">Morning · 5:00–12:00</option>
          <option value="day">Day · 12:00–17:00</option>
          <option value="evening">Evening · 17:00–22:00</option>
          <option value="night">Night · 22:00–5:00</option>
        </select>
      </label>
      <button type="button" className={s.audioReactiveButton} onClick={save}>Save current layout</button>
      <p className={s.audioReactiveHint}>Profiles are stored in this browser. Switching based on another app is unavailable to websites.</p>
      {profiles.map((profile) => (
        <div key={profile.id} className={s.profileRow}>
          <span>
            <strong>{profile.name}</strong>
            <small>{profile.schedule === 'manual' ? 'Manual' : `Auto · ${profile.schedule}`}</small>
          </span>
          <button type="button" onClick={() => onApply(profile.settings)}>Apply</button>
          <button type="button" aria-label={`Remove ${profile.name}`} onClick={() => remove(profile.id)}>×</button>
        </div>
      ))}
      {message && <p className={s.audioReactiveMessage} role="status">{message}</p>}
      {error && <p className={s.audioReactiveError} role="alert">{error}</p>}
    </div>
  );
}
