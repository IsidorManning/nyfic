'use client';
import React, { createContext, useContext, useCallback } from 'react';
import { useAuth } from '../../AuthContext';
import { useSession } from './useSessionContext';
import { usePomodoroManager } from './usePomodoroManager';

const PomodoroContext = createContext();

export const PomodoroProvider = ({ children }) => {
  const { user } = useAuth();
  const {
    activeSessionId,
    selectedTopic,
    isBreak,
    setActiveSessionId,
    setSessionStartTime,
    setRemainingTime,
    setIsRunning,
    setIsBreak,
    setAddedTime,
  } = useSession();

  const pomodoro = usePomodoroManager(user, activeSessionId, selectedTopic, isBreak);

  const startPomodoroSession = useCallback(
    async (settings) => {
      const result = await pomodoro.startPomodoro(settings);
      if (result) {
        setActiveSessionId(result.id);
        setSessionStartTime(result.startTime);
        setRemainingTime(result.remainingTime);
        setIsRunning(true);
        setIsBreak(false);
        setAddedTime(0);
      }
      return result;
    },
    [pomodoro, setActiveSessionId, setSessionStartTime, setRemainingTime, setIsRunning, setIsBreak, setAddedTime]
  );

  return (
    <PomodoroContext.Provider value={{ ...pomodoro, startPomodoro: startPomodoroSession }}>
      {children}
    </PomodoroContext.Provider>
  );
};

export const usePomodoro = () => {
  const context = useContext(PomodoroContext);
  if (!context) {
    throw new Error('usePomodoro must be used within a PomodoroProvider');
  }
  return context;
};

export default usePomodoro;
