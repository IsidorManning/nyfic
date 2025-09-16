
'use client';
import React, { createContext, useContext, useState, useCallback } from 'react';
import {
  persistTimerBackground,
  persistTimerFontColor,
  persistTimerBgColor,
  persistTimerBgOpacity,
  persistTimerBgRadius,
  persistTimerBgEnabled,
  resetTimerCustomizationSettings,
} from '../../utils/timerCustomizationUtils';

const TimerPreferencesContext = createContext();

export const TimerPreferencesProvider = ({ children }) => {
  const [timerBackground, setTimerBackgroundState] = useState(null);
  const [timerFontColor, setTimerFontColorState] = useState('#FFFFFF');
  const [timerBgColor, setTimerBgColorState] = useState('');
  const [timerBgOpacity, setTimerBgOpacityState] = useState(1);
  const [timerBgRadius, setTimerBgRadiusState] = useState(0);
  const [timerBgEnabled, setTimerBgEnabledState] = useState(true);

  const setTimerBackground = useCallback((bg, persist = false) => {
    setTimerBackgroundState(bg);
    if (persist) persistTimerBackground(bg);
  }, []);

  const setTimerFontColor = useCallback((color, persist = false) => {
    setTimerFontColorState(color);
    if (persist) persistTimerFontColor(color);
  }, []);

  const setTimerBgColor = useCallback((color, persist = false) => {
    setTimerBgColorState(color);
    if (persist) persistTimerBgColor(color);
  }, []);

  const setTimerBgOpacity = useCallback((val, persist = false) => {
    setTimerBgOpacityState(val);
    if (persist) persistTimerBgOpacity(val);
  }, []);

  const setTimerBgRadius = useCallback((val, persist = false) => {
    setTimerBgRadiusState(val);
    if (persist) persistTimerBgRadius(val);
  }, []);

  const setTimerBgEnabled = useCallback((val, persist = false) => {
    setTimerBgEnabledState(val);
    if (persist) persistTimerBgEnabled(val);
  }, []);

  const resetTimerCustomization = useCallback(async (bgId, path) => {
    await resetTimerCustomizationSettings(bgId, path);
    setTimerBackgroundState(null);
    setTimerFontColorState('#FFFFFF');
    setTimerBgColorState('');
    setTimerBgOpacityState(1);
    setTimerBgRadiusState(0);
    setTimerBgEnabledState(true);
  }, []);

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