'use client';
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import {
  persistTimerBackground,
  persistTimerFontColor,
  persistTimerBgColor,
  persistTimerBgOpacity,
  persistTimerBgRadius,
  persistTimerBgEnabled,
  resetTimerCustomizationSettings,
  fetchTimerCustomizationSettings,
  getTimerBackgroundUrl,
} from '@/lib/utils/timerCustomizationUtils';

const TimerPreferencesContext = createContext();

export const TimerPreferencesProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id;
  const [timerBackground, setTimerBackgroundState] = useState(null);
  const [timerFontColor, setTimerFontColorState] = useState('#FFFFFF');
  const [timerBgColor, setTimerBgColorState] = useState('');
  const [timerBgOpacity, setTimerBgOpacityState] = useState(1);
  const [timerBgRadius, setTimerBgRadiusState] = useState(0);
  const [timerBgEnabled, setTimerBgEnabledState] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadPreferences = async () => {
      if (!userId) {
        if (!isMounted) return;
        setTimerBackgroundState(null);
        setTimerFontColorState('#FFFFFF');
        setTimerBgColorState('');
        setTimerBgOpacityState(1);
        setTimerBgRadiusState(0);
        setTimerBgEnabledState(true);
        return;
      }

      const { data, error } = await fetchTimerCustomizationSettings(userId);
      if (!isMounted) return;

      if (error && error.code !== 'PGRST116') {
        console.error('Failed to load timer customization settings:', error);
        return;
      }

      if (!data) {
        setTimerBackgroundState(null);
        setTimerFontColorState('#FFFFFF');
        setTimerBgColorState('');
        setTimerBgOpacityState(1);
        setTimerBgRadiusState(0);
        setTimerBgEnabledState(true);
        return;
      }

      setTimerFontColorState(data.timer_font_color || '#FFFFFF');
      setTimerBgColorState(data.timer_bg_color || '');
      setTimerBgOpacityState(
        typeof data.timer_bg_opacity === 'number' ? data.timer_bg_opacity : 1
      );
      setTimerBgRadiusState(
        typeof data.timer_bg_radius === 'number' ? data.timer_bg_radius : 0
      );
      setTimerBgEnabledState(
        typeof data.timer_bg_enabled === 'boolean' ? data.timer_bg_enabled : true
      );

      if (data.background_src) {
        let backgroundSrc = data.background_src;
        let backgroundPath = data.background_src;

        if (!backgroundSrc.startsWith('http')) {
          const { data: signedUrl, error: urlError } = await getTimerBackgroundUrl(
            backgroundSrc
          );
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
          type: data.background_type,
          src: backgroundSrc,
          path: backgroundPath,
        });
      } else {
        setTimerBackgroundState(null);
      }
    };

    loadPreferences();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  const setTimerBackground = useCallback(
    (bg, persist = false) => {
      setTimerBackgroundState(bg);
      if (persist && userId) persistTimerBackground(userId, bg);
    },
    [userId]
  );

  const setTimerFontColor = useCallback(
    (color, persist = false) => {
      setTimerFontColorState(color);
      if (persist && userId) persistTimerFontColor(userId, color);
    },
    [userId]
  );

  const setTimerBgColor = useCallback(
    (color, persist = false) => {
      setTimerBgColorState(color);
      if (persist && userId) persistTimerBgColor(userId, color);
    },
    [userId]
  );

  const setTimerBgOpacity = useCallback(
    (val, persist = false) => {
      setTimerBgOpacityState(val);
      if (persist && userId) persistTimerBgOpacity(userId, val);
    },
    [userId]
  );

  const setTimerBgRadius = useCallback(
    (val, persist = false) => {
      setTimerBgRadiusState(val);
      if (persist && userId) persistTimerBgRadius(userId, val);
    },
    [userId]
  );

  const setTimerBgEnabled = useCallback(
    (val, persist = false) => {
      setTimerBgEnabledState(val);
      if (persist && userId) persistTimerBgEnabled(userId, val);
    },
    [userId]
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
        resetTimerCustomization,
      }}
    >
      {children}
    </TimerPreferencesContext.Provider>
  );
};

export const useTimerPreferences = () => {
  const context = useContext(TimerPreferencesContext);
  if (!context) {
    throw new Error('useTimerPreferences must be used within a TimerPreferencesProvider');
  }
  return context;
};

export default useTimerPreferences;