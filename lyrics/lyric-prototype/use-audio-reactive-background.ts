import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export type AudioReactiveStatus = 'off' | 'requesting' | 'active' | 'error';

export interface AudioReactiveBackgroundControl {
  status: AudioReactiveStatus;
  message: string;
  startCapture: () => Promise<void>;
  stopCapture: () => void;
}

interface AudioCapture {
  stream: MediaStream;
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  analyser: AnalyserNode;
  audioTrack: MediaStreamTrack;
  frame: number;
  onEnded: () => void;
}

export function getAudioLevel(samples: Uint8Array): number {
  if (samples.length === 0) return 0;
  let sumSquares = 0;
  for (const sample of samples) {
    const centered = (sample - 128) / 128;
    sumSquares += centered * centered;
  }
  const rms = Math.sqrt(sumSquares / samples.length);
  return Math.max(0, Math.min(1, (rms - 0.015) * 3.5));
}

export function smoothAudioLevel(previous: number, target: number): number {
  const smoothing = target > previous ? 0.18 : 0.045;
  return previous + (target - previous) * smoothing;
}

export function getBassSpectralFlux(current: Uint8Array, previous: Uint8Array): number {
  const endBin = Math.min(9, current.length, previous.length);
  if (endBin <= 1) return 0;

  let flux = 0;
  for (let bin = 1; bin < endBin; bin += 1) {
    flux += Math.max(0, current[bin] - previous[bin]);
  }
  return flux / (endBin - 1);
}

export function getBeatIntensity(current: Uint8Array, previous: Uint8Array): number {
  const endBin = Math.min(9, current.length, previous.length);
  if (endBin <= 1) return 0;

  const flux = getBassSpectralFlux(current, previous) / 255;
  let bassPeak = 0;
  for (let bin = 1; bin < endBin; bin += 1) bassPeak = Math.max(bassPeak, current[bin] / 255);
  if (bassPeak < 0.08 || flux < 0.025) return 0;
  return Math.min(1, (flux - 0.025) * 6 + bassPeak * 0.35);
}

function updateBackgroundPulse(
  root: HTMLElement | null,
  level: string,
  bands: number[] = [],
  beat = 0,
): void {
  if (!root) return;
  root.style.setProperty('--audio-pulse', level);
  root.style.setProperty('--audio-beat', beat.toFixed(3));
  for (let band = 0; band < 8; band += 1) {
    root.style.setProperty(`--audio-band-${band}`, (bands[band] ?? 0).toFixed(3));
  }
}

function releaseCapture(capture: AudioCapture): void {
  window.cancelAnimationFrame(capture.frame);
  capture.audioTrack.removeEventListener('ended', capture.onEnded);
  capture.source.disconnect();
  capture.analyser.disconnect();
  capture.stream.getTracks().forEach((track) => track.stop());
  if (capture.context.state !== 'closed') {
    void capture.context.close().catch((error: unknown) => {
      console.error('Could not close the audio analysis context.', error);
    });
  }
}

/**
 * Optionally captures shared audio and writes its smoothed level to background
 * CSS variables. Audio is analyzed locally, never recorded or sent.
 */
export function useAudioReactiveBackground(
  rootRef: RefObject<HTMLElement | null>,
): AudioReactiveBackgroundControl {
  const [status, setStatus] = useState<AudioReactiveStatus>('off');
  const [message, setMessage] = useState('');
  const captureRef = useRef<AudioCapture | null>(null);
  const requestPendingRef = useRef(false);
  const mountedRef = useRef(false);

  const stopCapture = useCallback(() => {
    const capture = captureRef.current;
    captureRef.current = null;
    if (capture) releaseCapture(capture);
    updateBackgroundPulse(rootRef.current, '0');
    setStatus('off');
    setMessage('Audio-reactive background is off.');
  }, [rootRef]);

  const startCapture = useCallback(async () => {
    if (captureRef.current || requestPendingRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStatus('error');
      setMessage('Audio-reactive motion is disabled by your reduced-motion setting.');
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setStatus('error');
      setMessage('This browser does not support tab-audio capture.');
      return;
    }

    requestPendingRef.current = true;
    setStatus('requesting');
    setMessage('Choose this browser tab and enable its audio in the sharing prompt.');

    let stream: MediaStream | undefined;
    let context: AudioContext | undefined;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const audioTrack = stream.getAudioTracks()[0];
      if (!audioTrack) {
        throw new Error('No shared audio was provided. Choose a browser tab and enable tab audio.');
      }

      if (!window.AudioContext) {
        throw new Error('This browser does not support Web Audio analysis.');
      }

      context = new window.AudioContext();
      await context.resume();
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        void context.close().catch((error: unknown) => {
          console.error('Could not close the audio analysis context.', error);
        });
        return;
      }
      if (context.state !== 'running') {
        throw new Error('The audio analysis context could not be started.');
      }

      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.52;
      source.connect(analyser);

      const capture: AudioCapture = {
        stream,
        context,
        source,
        analyser,
        audioTrack,
        frame: 0,
        onEnded: () => {},
      };
      capture.onEnded = () => {
        if (captureRef.current !== capture) return;
        captureRef.current = null;
        releaseCapture(capture);
        updateBackgroundPulse(rootRef.current, '0');
        setStatus('off');
        setMessage('Browser tab-audio sharing ended.');
      };

      captureRef.current = capture;
      audioTrack.addEventListener('ended', capture.onEnded, { once: true });
      stream.getVideoTracks().forEach((track) => track.stop());
      if (captureRef.current !== capture) {
        throw new Error('Browser tab-audio sharing ended before analysis could start.');
      }

      const samples = new Uint8Array(analyser.fftSize);
      const frequencies = new Uint8Array(analyser.frequencyBinCount);
      const previousFrequencies = new Uint8Array(analyser.frequencyBinCount);
      const smoothedBands = Array.from({ length: 8 }, () => 0);
      let smoothedLevel = 0;
      let beatPulse = 0;
      let lastBeatAt = Number.NEGATIVE_INFINITY;
      let lastSampleAt = 0;
      const sampleAudio = (now: number) => {
        if (captureRef.current !== capture) return;
        if (now - lastSampleAt >= 1000 / 30) {
          lastSampleAt = now;
          analyser.getByteTimeDomainData(samples);
          const targetLevel = getAudioLevel(samples);
          smoothedLevel = smoothAudioLevel(smoothedLevel, targetLevel);
          analyser.getByteFrequencyData(frequencies);
          const beatIntensity = getBeatIntensity(frequencies, previousFrequencies);
          if (beatIntensity > 0.13 && now - lastBeatAt >= 190) {
            beatPulse = beatIntensity;
            lastBeatAt = now;
          } else {
            beatPulse *= 0.78;
          }
          previousFrequencies.set(frequencies);
          for (let band = 0; band < smoothedBands.length; band += 1) {
            const start = Math.floor((band * frequencies.length) / smoothedBands.length);
            const end = Math.max(start + 1, Math.floor(((band + 1) * frequencies.length) / smoothedBands.length));
            let total = 0;
            for (let bin = start; bin < end; bin += 1) total += frequencies[bin];
            smoothedBands[band] = smoothAudioLevel(smoothedBands[band], total / (end - start) / 255);
          }
          updateBackgroundPulse(rootRef.current, smoothedLevel.toFixed(3), smoothedBands, beatPulse);
        }
        capture.frame = window.requestAnimationFrame(sampleAudio);
      };
      capture.frame = window.requestAnimationFrame(sampleAudio);
      setStatus('active');
      setMessage('Audio is analyzed locally. Click Stop to end tab-audio sharing.');
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      if (context && context.state !== 'closed') {
        void context.close().catch((closeError: unknown) => {
          console.error('Could not close the audio analysis context.', closeError);
        });
      }
      if (!mountedRef.current) return;
      const reason = error instanceof Error ? error.message : String(error);
      setStatus('error');
      setMessage(reason);
    } finally {
      requestPendingRef.current = false;
    }
  }, [rootRef]);

  useEffect(() => {
    const root = rootRef.current;
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const capture = captureRef.current;
      captureRef.current = null;
      if (capture) releaseCapture(capture);
      updateBackgroundPulse(root, '');
    };
  }, [rootRef]);

  return { status, message, startCapture, stopCapture };
}
