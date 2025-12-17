'use client';

import type { ReactNode } from 'react';
import Notification from '@/components/Notification';
import { DemoDataProvider } from '@/lib/demo/DemoDataContext';
import landingDemoData from '@/lib/demo/demoData';
import { DemoModeProvider } from '@/lib/demo/DemoModeContext';
import DemoAuthProvider from '@/lib/demo/providers/DemoAuthProvider';
import DemoSessionEngineProvider from '@/lib/demo/providers/DemoSessionEngineProvider';
import DemoTimerPreferencesProvider from '@/lib/demo/providers/DemoTimerPreferencesProvider';
import { NotificationContext } from '@/lib/TimerContext';
import { SoundEffectsProvider } from '@/lib/timer/context/hooks/useSoundEffects';

const openSignup = () => {
  if (typeof window !== 'undefined') {
    window.location.href = '/signup';
  }
};

type LandingDemoProviderProps = {
  children: ReactNode;
};

export const LandingDemoProvider = ({ children }: LandingDemoProviderProps) => (
  <DemoModeProvider
    mode="demo"
    openSignup={openSignup}
    demoUser={{
      id: 'demo-user',
      name: 'Taylor Learner',
      email: 'taylor@nyfic.demo',
    }}
  >
    <DemoDataProvider value={landingDemoData}>
      <DemoAuthProvider>
        <NotificationContext.Provider value={Notification}>
          <DemoSessionEngineProvider>
            <DemoTimerPreferencesProvider>
              <SoundEffectsProvider>{children}</SoundEffectsProvider>
            </DemoTimerPreferencesProvider>
          </DemoSessionEngineProvider>
        </NotificationContext.Provider>
      </DemoAuthProvider>
    </DemoDataProvider>
  </DemoModeProvider>
);

export default LandingDemoProvider;
