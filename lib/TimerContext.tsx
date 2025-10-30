'use client';
import React, { createContext, useContext } from 'react';
import Notification from '@/components/Notification';
import { TimerPreferencesProvider } from './timer/context/hooks/useTimerPreferences';
import { SessionEngineProvider } from './timer/context/SessionEngineProvider';

// If you know the props for Notification, replace `any` with that props type.
type NotificationComponent = React.ComponentType<any>;

export const NotificationContext = createContext<NotificationComponent>(
  Notification as NotificationComponent
);

export const useNotificationComponent = (): NotificationComponent =>
  useContext(NotificationContext);

type TimerProviderProps = { children: React.ReactNode };

export const TimerProvider: React.FC<TimerProviderProps> = ({ children }) => (
  <NotificationContext.Provider value={Notification as NotificationComponent}>
    <SessionEngineProvider>
      <TimerPreferencesProvider>{children}</TimerPreferencesProvider>
    </SessionEngineProvider>
  </NotificationContext.Provider>
);
