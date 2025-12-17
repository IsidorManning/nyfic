'use client';

import { useMemo, type PropsWithChildren } from 'react';
import { AuthContext, type AuthContextValue } from '@/lib/AuthContext';

export const DemoAuthProvider = ({ children }: PropsWithChildren) => {
  const value = useMemo<AuthContextValue>(
    () => ({
      user: null,
      session: null,
      loading: false,
      signUp: async () => ({ data: null, error: null }),
      signIn: async () => ({ data: null, error: null }),
      signOut: async () => {},
    }),
    [],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default DemoAuthProvider;
