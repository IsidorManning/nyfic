'use client';
import React, { createContext, useContext } from 'react';
import Notification from '@/components/Notification';
import { SessionProvider } from './hooks/sessions/useSessionContext';
import { PomodoroProvider } from './hooks/sessions/usePomodoroContext';
import { TimerPreferencesProvider } from './hooks/sessions/useTimerPreferences';

const NotificationContext = createContext(Notification);

export const useNotificationComponent = () => useContext(NotificationContext);

export const TimerProvider = ({ children }) => (
  <NotificationContext.Provider value={Notification}>
    <SessionProvider>
      <PomodoroProvider>
        <TimerPreferencesProvider>{children}</TimerPreferencesProvider>
      </PomodoroProvider>
    </SessionProvider>
  </NotificationContext.Provider>
);