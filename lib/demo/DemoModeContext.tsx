'use client';

import {
  createContext,
  useContext,
  useMemo,
  type PropsWithChildren,
  type ReactNode,
} from 'react';

export type DemoMode = 'app' | 'demo';

export type DemoModeContextValue = {
  mode: DemoMode;
  isDemo: boolean;
  /**
   * Optional handler the marketing surface can provide to guide users into signup.
   */
  openSignup?: (() => void) | undefined;
  /**
   * Optional handler for recording that a guarded action occurred.
   */
  interceptAction?: ((action: string) => void) | undefined;
  /**
   * Static description of the mock user rendered in demo mode.
   */
  demoUser?: {
    id: string;
    name?: string;
    email?: string;
  } | null;
};

const DEFAULT_VALUE: DemoModeContextValue = {
  mode: 'app',
  isDemo: false,
  openSignup: undefined,
  interceptAction: undefined,
  demoUser: null,
};

const DemoModeContext = createContext<DemoModeContextValue>(DEFAULT_VALUE);

export type DemoModeProviderProps = PropsWithChildren<{
  mode?: DemoMode;
  openSignup?: () => void;
  interceptAction?: (action: string) => void;
  demoUser?: DemoModeContextValue['demoUser'];
}>;

export const DemoModeProvider = ({
  mode = 'app',
  openSignup,
  interceptAction,
  demoUser = null,
  children,
}: DemoModeProviderProps) => {
  const value = useMemo<DemoModeContextValue>(
    () => ({
      mode,
      isDemo: mode === 'demo',
      openSignup,
      interceptAction,
      demoUser,
    }),
    [mode, openSignup, interceptAction, demoUser],
  );

  return <DemoModeContext.Provider value={value}>{children}</DemoModeContext.Provider>;
};

export const useDemoMode = () => useContext(DemoModeContext);

export const DemoModeConsumer = DemoModeContext.Consumer;

export default DemoModeContext;
