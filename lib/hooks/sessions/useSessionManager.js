import { useSessionPersistence } from './useSessionPersistence';
import { useTimerControls } from './useTimerControls';

/**
 * useSessionManager
 *
 * Composes session persistence and timer control hooks to provide a unified
 * API for managing study sessions.
 */

export const useSessionManager = (user) => {
  const session = useSessionPersistence(user);
  const timer = useTimerControls(session.updateSessionFields);

  return {
    session,
    timer,
  };
};

export default useSessionManager;