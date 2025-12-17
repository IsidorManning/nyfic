'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useTimerPreferences } from './useTimerPreferences';

export type SoundEffectId = 'session_start' | 'session_pause' | 'session_complete';

type SoundPack = Record<SoundEffectId, string>;

type SoundEffectsContextValue = {
  playEffect: (effect: SoundEffectId) => void;
  volume: number;
  setVolume: (volume: number, persist?: boolean) => void;
  muted: boolean;
  setMuted: (muted: boolean, persist?: boolean) => void;
  ready: boolean;
};

type AudioEntry = { element: HTMLAudioElement; src: string };

const SOUND_LIBRARY: Record<string, SoundPack> = {
  default: {
    session_start: '/sounds/timer/Resume%20effect.wav',
    session_pause: '/sounds/timer/Pause%20effect.wav',
    session_complete: '/sounds/timer/End%201.wav',
  },
};

const clampVolume = (value: number) => Math.min(Math.max(value, 0), 1);

const resolveAssetPath = (value: string): string => {
  if (!value) return '';
  if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:')) {
    return value;
  }
  if (value.startsWith('/')) {
    return value;
  }
  return `/sounds/timer/${encodeURIComponent(value)}`;
};

const resolveSoundSource = (
  effect: SoundEffectId,
  packName: string,
  overrides: Record<string, string>,
): string => {
  const override = overrides?.[effect];
  if (override) {
    return resolveAssetPath(override);
  }
  const pack = SOUND_LIBRARY[packName] ?? SOUND_LIBRARY.default;
  const fallbackPack = SOUND_LIBRARY.default;
  return pack?.[effect] ?? fallbackPack?.[effect] ?? '';
};

const SoundEffectsContext = createContext<SoundEffectsContextValue | undefined>(undefined);

export const SoundEffectsProvider = ({ children }: { children: ReactNode }) => {
  const {
    timerSoundMuted,
    setTimerSoundMuted,
    timerSoundVolume,
    setTimerSoundVolume,
    timerSoundPack,
    timerSoundOverrides,
  } = useTimerPreferences();

  const audioEntriesRef = useRef<Map<SoundEffectId, AudioEntry>>(new Map());
  const [isClient, setIsClient] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient || isUnlocked) return;
    const unlock = () => setIsUnlocked(true);
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [isClient, isUnlocked]);

  const ensureEntry = useCallback(
    (effect: SoundEffectId): AudioEntry | null => {
      if (!isClient) return null;
      const src = resolveSoundSource(effect, timerSoundPack, timerSoundOverrides || {});
      if (!src) return null;
      const map = audioEntriesRef.current;
      const existing = map.get(effect);
      if (existing && existing.src === src) {
        return existing;
      }
      const element = existing?.element ?? new Audio(src);
      if (!existing || existing.src !== src) {
        element.src = src;
      }
      element.preload = 'auto';
      element.muted = timerSoundMuted;
      element.volume = clampVolume(timerSoundVolume);
      const entry = { element, src };
      map.set(effect, entry);
      return entry;
    },
    [isClient, timerSoundOverrides, timerSoundPack, timerSoundMuted, timerSoundVolume],
  );

  useEffect(() => {
    const map = audioEntriesRef.current;
    const volume = clampVolume(timerSoundVolume);
    map.forEach(({ element }) => {
      element.muted = timerSoundMuted;
      element.volume = timerSoundMuted ? 0 : volume;
    });
  }, [timerSoundMuted, timerSoundVolume]);

  const playEffect = useCallback(
    (effect: SoundEffectId) => {
      if (!isClient || timerSoundMuted) return;
      const entry = ensureEntry(effect);
      if (!entry) return;
      try {
        entry.element.currentTime = 0;
        const playPromise = entry.element.play();
        if (playPromise?.catch) {
          playPromise.catch((err) => {
            if (process.env.NODE_ENV !== 'production') {
              console.warn('Failed to play sound effect', err);
            }
          });
        }
      } catch (err) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn('Failed to trigger sound effect', err);
        }
      }
    },
    [ensureEntry, isClient, timerSoundMuted],
  );

  const value = useMemo<SoundEffectsContextValue>(
    () => ({
      playEffect,
      volume: timerSoundVolume,
      setVolume: setTimerSoundVolume,
      muted: timerSoundMuted,
      setMuted: setTimerSoundMuted,
      ready: isUnlocked,
    }),
    [playEffect, setTimerSoundMuted, setTimerSoundVolume, timerSoundMuted, timerSoundVolume, isUnlocked],
  );

  return <SoundEffectsContext.Provider value={value}>{children}</SoundEffectsContext.Provider>;
};

export const useSoundEffects = (): SoundEffectsContextValue => {
  const context = useContext(SoundEffectsContext);
  if (!context) {
    throw new Error('useSoundEffects must be used within a SoundEffectsProvider');
  }
  return context;
};
