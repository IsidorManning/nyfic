'use client';

import {
  useCallback,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  TimerPreferencesContext,
  type TimerPreferencesContextValue,
} from '@/lib/timer/context/hooks/useTimerPreferences';

export const DemoTimerPreferencesProvider = ({ children }: PropsWithChildren) => {
  const [timerBackground, setTimerBackgroundState] = useState<TimerPreferencesContextValue['timerBackground']>(null);
  const [timerFontColor, setTimerFontColorState] = useState('#FFFFFF');
  const [timerBgColor, setTimerBgColorState] = useState('');
  const [timerBgOpacity, setTimerBgOpacityState] = useState(1);
  const [timerBgRadius, setTimerBgRadiusState] = useState(0);
  const [timerBgEnabled, setTimerBgEnabledState] = useState(true);
  const [timerSoundVolume, setTimerSoundVolumeState] = useState(0.7);
  const [timerSoundMuted, setTimerSoundMutedState] = useState(false);
  const [timerSoundPack, setTimerSoundPackState] = useState('default');
  const [timerSoundOverrides, setTimerSoundOverridesState] = useState<Record<string, string>>({});

  const setTimerBackground = useCallback<TimerPreferencesContextValue['setTimerBackground']>(
    (background) => {
      setTimerBackgroundState(background);
    },
    [],
  );

  const setTimerFontColor = useCallback<TimerPreferencesContextValue['setTimerFontColor']>(
    (color) => {
      setTimerFontColorState(color);
    },
    [],
  );

  const setTimerBgColor = useCallback<TimerPreferencesContextValue['setTimerBgColor']>(
    (color) => {
      setTimerBgColorState(color);
    },
    [],
  );

  const setTimerBgOpacity = useCallback<TimerPreferencesContextValue['setTimerBgOpacity']>(
    (opacity) => {
      setTimerBgOpacityState(opacity);
    },
    [],
  );

  const setTimerBgRadius = useCallback<TimerPreferencesContextValue['setTimerBgRadius']>(
    (radius) => {
      setTimerBgRadiusState(radius);
    },
    [],
  );

  const setTimerBgEnabled = useCallback<TimerPreferencesContextValue['setTimerBgEnabled']>(
    (enabled) => {
      setTimerBgEnabledState(enabled);
    },
    [],
  );

  const setTimerSoundVolume = useCallback<TimerPreferencesContextValue['setTimerSoundVolume']>(
    (volume) => {
      const clamped = Math.min(Math.max(volume, 0), 1);
      setTimerSoundVolumeState(clamped);
    },
    [],
  );

  const setTimerSoundMuted = useCallback<TimerPreferencesContextValue['setTimerSoundMuted']>(
    (muted) => {
      setTimerSoundMutedState(Boolean(muted));
    },
    [],
  );

  const setTimerSoundPack = useCallback<TimerPreferencesContextValue['setTimerSoundPack']>(
    (pack) => {
      setTimerSoundPackState(pack?.trim?.() || 'default');
    },
    [],
  );

  const setTimerSoundOverrides = useCallback<TimerPreferencesContextValue['setTimerSoundOverrides']>(
    (overrides) => {
      setTimerSoundOverridesState(overrides ?? {});
    },
    [],
  );

  const resetTimerCustomization = useCallback(async () => {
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
  }, []);

  const value = useMemo<TimerPreferencesContextValue>(
    () => ({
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
    }),
    [
      timerBackground,
      timerFontColor,
      timerBgColor,
      timerBgOpacity,
      timerBgRadius,
      timerBgEnabled,
      timerSoundVolume,
      timerSoundMuted,
      timerSoundPack,
      timerSoundOverrides,
      setTimerBackground,
      setTimerFontColor,
      setTimerBgColor,
      setTimerBgOpacity,
      setTimerBgRadius,
      setTimerBgEnabled,
      setTimerSoundVolume,
      setTimerSoundMuted,
      setTimerSoundPack,
      setTimerSoundOverrides,
      resetTimerCustomization,
    ],
  );

  return <TimerPreferencesContext.Provider value={value}>{children}</TimerPreferencesContext.Provider>;
};

export default DemoTimerPreferencesProvider;
