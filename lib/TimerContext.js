'use client';
import React from 'react';
import { SessionProvider } from './hooks/sessions/useSessionContext';
import { PomodoroProvider } from './hooks/sessions/usePomodoroContext';
import { TimerPreferencesProvider } from './hooks/sessions/useTimerPreferences';

export const TimerProvider = ({ children }) => (
  <SessionProvider>
    <PomodoroProvider>
      <TimerPreferencesProvider>{children}</TimerPreferencesProvider>
    </PomodoroProvider>
  </SessionProvider>
);