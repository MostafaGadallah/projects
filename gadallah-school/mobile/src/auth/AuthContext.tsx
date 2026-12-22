import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { setAuthToken } from '../api/client';
import { api } from '../api/endpoints';
import type { Me } from '../api/types';
import { clearToken, readToken, writeToken } from '../lib/storage';

type Status = 'loading' | 'signedOut' | 'signedIn';

type AuthValue = {
  status: Status;
  me: Me | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  can: (permission: string) => boolean;
};

const AuthContext = createContext<AuthValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const token = await readToken();
      if (!token) {
        if (active) setStatus('signedOut');
        return;
      }
      setAuthToken(token);
      try {
        const profile = await api.auth.me();
        if (active) {
          setMe(profile);
          setStatus('signedIn');
        }
      } catch {
        await clearToken();
        setAuthToken(null);
        if (active) setStatus('signedOut');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await api.auth.login(email.trim().toLowerCase(), password);
    await writeToken(result.token);
    setAuthToken(result.token);
    const profile = await api.auth.me();
    setMe(profile);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    await clearToken();
    setAuthToken(null);
    setMe(null);
    setStatus('signedOut');
  }, []);

  const refresh = useCallback(async () => {
    const profile = await api.auth.me();
    setMe(profile);
  }, []);

  const can = useCallback(
    (permission: string) => {
      const permissions = me?.access.permissions ?? [];
      return permissions.includes('*') || permissions.includes(permission);
    },
    [me]
  );

  const value = useMemo<AuthValue>(
    () => ({ status, me, signIn, signOut, refresh, can }),
    [status, me, signIn, signOut, refresh, can]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
