'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';
import type { PostgrestError } from '@supabase/supabase-js';
import { useAuth } from '@/lib/AuthContext';
import {
  persistTimerBackground,
  persistTimerFontColor,
  persistTimerBgColor,
  persistTimerBgOpacity,
  persistTimerBgRadius,
  persistTimerBgEnabled,
  persistTimerSoundVolume,
  persistTimerSoundMuted,
  persistTimerSoundPack,
  persistTimerSoundOverrides,
  resetTimerCustomizationSettings,
  fetchTimerCustomizationSettings,
  getTimerBackgroundUrl,
} from '@/lib/utils/timerCustomizationUtils';

type TimerBackground = {
  type: 'image' | 'video' | null;
  src: string;
  path?: string | null;
};

type TimerCustomizationSettings = {
  background_type: TimerBackground['type'];
  background_src: string | null;
  timer_font_color: string | null;
  timer_bg_color: string | null;
  timer_bg_opacity: number | null;
  timer_bg_radius: number | null;
  timer_bg_enabled: boolean | null;
  timer_sound_volume: number | null;
  timer_sound_muted: boolean | null;
  timer_sound_pack: string | null;
  timer_sound_overrides: Record<string, string> | null;
};

type TimerPreferencesContextValue = {
  timerBackground: TimerBackground | null;
  setTimerBackground: (background: TimerBackground | null, persist?: boolean) => void;
  timerFontColor: string;
  setTimerFontColor: (color: string, persist?: boolean) => void;
  timerBgColor: string;
  setTimerBgColor: (color: string, persist?: boolean) => void;
  timerBgOpacity: number;
  setTimerBgOpacity: (opacity: number, persist?: boolean) => void;
  timerBgRadius: number;
  setTimerBgRadius: (radius: number, persist?: boolean) => void;
  timerBgEnabled: boolean;
  setTimerBgEnabled: (enabled: boolean, persist?: boolean) => void;
  timerSoundVolume: number;
  setTimerSoundVolume: (volume: number, persist?: boolean) => void;
  timerSoundMuted: boolean;
  setTimerSoundMuted: (muted: boolean, persist?: boolean) => void;
  timerSoundPack: string;
  setTimerSoundPack: (pack: string, persist?: boolean) => void;
  timerSoundOverrides: Record<string, string>;
  setTimerSoundOverrides: (overrides: Record<string, string>, persist?: boolean) => void;
  resetTimerCustomization: () => Promise<void>;
};

export const TimerPreferencesContext = createContext<TimerPreferencesContextValue | undefined>(undefined);

const normalizeOpacityValue = (value: number | null | undefined) => {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0;
  if (value > 1) return Math.min(value / 100, 1);
  if (value < 0) return 0;
  return value;
};

const clampVolume = (value: number | null | undefined) => {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0.7;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
};

type TimerPreferencesProviderProps = {
  children: ReactNode;
};

export const TimerPreferencesProvider = ({ children }: TimerPreferencesProviderProps) => {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [timerBackground, setTimerBackgroundState] = useState<TimerBackground | null>(null);
  const [timerFontColor, setTimerFontColorState] = useState<string>('#FFFFFF');
  const [timerBgColor, setTimerBgColorState] = useState<string>('');
  const [timerBgOpacity, setTimerBgOpacityState] = useState<number>(0);
  const [timerBgRadius, setTimerBgRadiusState] = useState<number>(0);
  const [timerBgEnabled, setTimerBgEnabledState] = useState<boolean>(true);
  const [timerSoundVolume, setTimerSoundVolumeState] = useState<number>(0.7);
  const [timerSoundMuted, setTimerSoundMutedState] = useState<boolean>(false);
  const [timerSoundPack, setTimerSoundPackState] = useState<string>('default');
  const [timerSoundOverrides, setTimerSoundOverridesState] = useState<Record<string, string>>({});

  useEffect(() => {
    let isMounted = true;

    const loadPreferences = async () => {
      if (!userId) {
        if (!isMounted) return;
        setTimerBackgroundState(null);
      setTimerFontColorState('#FFFFFF');
        setTimerBgColorState('');
        setTimerBgOpacityState(0);
        setTimerBgRadiusState(0);
        setTimerBgEnabledState(true);
        setTimerSoundVolumeState(0.7);
        setTimerSoundMutedState(false);
        setTimerSoundPackState('default');
        setTimerSoundOverridesState({});
        return;
      }

      const { data, error } = (await fetchTimerCustomizationSettings(userId)) as {
        data: TimerCustomizationSettings | null;
        error: PostgrestError | null;
      };
      if (!isMounted) return;

      if (error && error.code !== 'PGRST116') {
        console.error('Failed to load timer customization settings:', error);
        return;
      }

      if (!data) {
        setTimerBackgroundState(null);
      setTimerFontColorState('#FFFFFF');
        setTimerBgColorState('');
        setTimerBgOpacityState(0);
        setTimerBgRadiusState(0);
        setTimerBgEnabledState(true);
        setTimerSoundVolumeState(0.7);
        setTimerSoundMutedState(false);
        setTimerSoundPackState('default');
        setTimerSoundOverridesState({});
        return;
      }

      setTimerFontColorState(data.timer_font_color ?? '#FFFFFF');
      setTimerBgColorState(data.timer_bg_color ?? '');
      setTimerBgOpacityState(normalizeOpacityValue(data.timer_bg_opacity));
      setTimerBgRadiusState(
        typeof data.timer_bg_radius === 'number' ? data.timer_bg_radius : 0,
      );
      setTimerBgEnabledState(
        typeof data.timer_bg_enabled === 'boolean' ? data.timer_bg_enabled : true,
      );
      setTimerSoundVolumeState(clampVolume(data.timer_sound_volume));
      setTimerSoundMutedState(Boolean(data.timer_sound_muted));
      setTimerSoundPackState(data.timer_sound_pack ?? 'default');
      setTimerSoundOverridesState(
        data.timer_sound_overrides && typeof data.timer_sound_overrides === 'object'
          ? (data.timer_sound_overrides as Record<string, string>)
          : {},
      );

      if (data.background_src) {
        let backgroundSrc = data.background_src;
        const backgroundPath = data.background_src;

        if (!backgroundSrc.startsWith('http')) {
          const { data: signedUrl, error: urlError } = (await getTimerBackgroundUrl(
            backgroundSrc,
          )) as { data: string | null; error: unknown };
          if (!isMounted) return;
          if (urlError) {
            console.error('Failed to load timer background URL:', urlError);
            setTimerBackgroundState(null);
            return;
          }
          if (!signedUrl) {
            setTimerBackgroundState(null);
            return;
          }
          backgroundSrc = signedUrl;
        }

        setTimerBackgroundState({
          type: data.background_type ?? null,
          src: backgroundSrc,
          path: backgroundPath,
        });
      } else {
        setTimerBackgroundState(null);
      }
    };

    void loadPreferences();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const setTimerBackground = useCallback(
    (background: TimerBackground | null, persist = false) => {
      setTimerBackgroundState(background);
      if (persist && userId) persistTimerBackground(userId, background);
    },
    [userId],
  );

  const setTimerFontColor = useCallback(
    (color: string, persist = false) => {
      setTimerFontColorState(color);
      if (persist && userId) persistTimerFontColor(userId, color);
    },
    [userId],
  );

  const setTimerBgOpacity = useCallback(
    (opacity: number, persist = false) => {
      const clamped = Math.min(Math.max(opacity, 0), 1);
      setTimerBgOpacityState(clamped);
      if (persist && userId) persistTimerBgOpacity(userId, clamped);
    },
    [userId],
  );

  const setTimerBgColor = useCallback(
    (color: string, persist = false) => {
      const normalized = color?.trim?.() ?? '';
      setTimerBgColorState(normalized);

      if (!normalized) {
        setTimerBgOpacity(0, persist);
      } else if (timerBgOpacity <= 0) {
        setTimerBgOpacity(1, persist);
      }

      if (persist && userId) persistTimerBgColor(userId, normalized);
    },
    [userId, timerBgOpacity, setTimerBgOpacity],
  );

  const setTimerBgRadius = useCallback(
    (radius: number, persist = false) => {
      setTimerBgRadiusState(radius);
      if (persist && userId) persistTimerBgRadius(userId, radius);
    },
    [userId],
  );

  const setTimerSoundVolume = useCallback(
    (volume: number, persist = false) => {
      const clamped = clampVolume(volume);
      setTimerSoundVolumeState(clamped);
      if (persist && userId) persistTimerSoundVolume(userId, clamped);
    },
    [userId],
  );

  const setTimerSoundMuted = useCallback(
    (muted: boolean, persist = false) => {
      setTimerSoundMutedState(Boolean(muted));
      if (persist && userId) persistTimerSoundMuted(userId, Boolean(muted));
    },
    [userId],
  );

  const setTimerSoundPack = useCallback(
    (pack: string, persist = false) => {
      const normalized = pack?.trim?.() || 'default';
      setTimerSoundPackState(normalized);
      if (persist && userId) persistTimerSoundPack(userId, normalized);
    },
    [userId],
  );

  const setTimerSoundOverrides = useCallback(
    (overrides: Record<string, string>, persist = false) => {
      const safeOverrides = overrides ?? {};
      setTimerSoundOverridesState(safeOverrides);
      if (persist && userId) persistTimerSoundOverrides(userId, safeOverrides);
    },
    [userId],
  );

  const setTimerBgEnabled = useCallback(
    (enabled: boolean, persist = false) => {
      setTimerBgEnabledState(enabled);
      if (persist && userId) persistTimerBgEnabled(userId, enabled);
    },
    [userId],
  );

  const resetTimerCustomization = useCallback(async () => {
    if (userId) {
      await resetTimerCustomizationSettings(userId);
    }
    setTimerBackgroundState(null);
    setTimerFontColorState('#FFFFFF');
    setTimerBgColorState('');
    setTimerBgOpacityState(1);
    setTimerBgRadiusState(0);
    setTimerBgEnabledState(true);
    setTimerSoundVolumeState(0.7);
    setTimerSoundMutedState(false);
    setTimerSoundPackState('default');
    setTimerSoundOverridesState({});
  }, [userId]);

  return (
    <TimerPreferencesContext.Provider
      value={{
        timerBackground,
        setTimerBackground,
        timerFontColor,
        setTimerFontColor,
        timerBgColor,
        setTimerBgColor,
        timerBgOpacity,
        setTimerBgOpacity,
        timerBgRadius,
        setTimerBgRadius,
        timerBgEnabled,
        setTimerBgEnabled,
        timerSoundVolume,
        setTimerSoundVolume,
        timerSoundMuted,
        setTimerSoundMuted,
        timerSoundPack,
        setTimerSoundPack,
        timerSoundOverrides,
        setTimerSoundOverrides,
        resetTimerCustomization,
      }}
    >
      {children}
    </TimerPreferencesContext.Provider>
  );
};

export const useTimerPreferences = (): TimerPreferencesContextValue => {
  const context = useContext(TimerPreferencesContext);
  if (!context) {
    throw new Error('useTimerPreferences must be used within a TimerPreferencesProvider');
  }
  return context;
};

export default useTimerPreferences;

export type { TimerPreferencesContextValue };
