'use client';

import { useCallback } from 'react';
import { useDemoMode } from '@/lib/demo/DemoModeContext';

export type DemoGuardOptions = {
  /**
   * Optional callback when the guarded action is blocked in demo mode.
   * Good place to show a toast or modal.
   */
  onBlocked?: () => void;
  /**
   * Optional action label forwarded to interceptAction for analytics.
   */
  actionLabel?: string;
  /**
   * Override the default signup opener.
   */
  openSignup?: () => void;
};

export type GuardedAction<TArgs extends unknown[] = []> = (
  ...args: TArgs
) => void | Promise<void>;

/**
 * Returns a wrapper function that blocks the provided handler when the UI is in demo mode.
 */
export const useDemoGuard = <TArgs extends unknown[] = []>(
  handler: GuardedAction<TArgs>,
  options: DemoGuardOptions = {},
): GuardedAction<TArgs> => {
  const { isDemo, openSignup, interceptAction } = useDemoMode();

  return useCallback(
    (...args: TArgs) => {
      if (!isDemo) {
        return handler?.(...args);
      }
      interceptAction?.(options.actionLabel ?? 'guarded-action');
      options.onBlocked?.();
      (options.openSignup ?? openSignup)?.();
      return undefined;
    },
    [handler, isDemo, interceptAction, options, openSignup],
  );
};

/**
 * Convenience helper for places where the guarded action is invoked imperatively.
 */
export default useDemoGuard;
