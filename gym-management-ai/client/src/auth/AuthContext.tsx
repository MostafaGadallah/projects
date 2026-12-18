import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiGet, apiPost, getToken, onUnauthorized, setToken } from '../lib/api';
import type { PublicUser } from '../lib/types';

interface LoginResult {
  token: string;
  user: PublicUser;
}

interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
}

interface AuthValue {
  user: PublicUser | null;
  ready: boolean;
  sessionExpired: boolean;
  signIn: (email: string, password: string) => Promise<PublicUser>;
  register: (input: RegisterInput) => Promise<PublicUser>;
  signOut: () => void;
  dismissSessionNotice: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [ready, setReady] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  // The stored token is only trusted after the API confirms it and returns the
  // account, so a role change or a deactivated account is picked up on load.
  useEffect(() => {
    let active = true;

    const stored = getToken();
    if (!stored) {
      setReady(true);
      return;
    }

    apiGet<PublicUser>('/auth/me')
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        if (active) setToken(null);
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    onUnauthorized(() => {
      setUser(null);
      setSessionExpired(true);
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await apiPost<LoginResult>('/auth/login', { email, password });
    setToken(result.token);
    setUser(result.user);
    setSessionExpired(false);
    return result.user;
  }, []);

  const register = useCallback(
    async (input: RegisterInput) => {
      await apiPost<PublicUser>('/auth/register', input);
      // The API returns the new account without a token, so signing in
      // straight after registration is what actually starts the session.
      return signIn(input.email, input.password);
    },
    [signIn]
  );

  const signOut = useCallback(() => {
    setToken(null);
    setUser(null);
    setSessionExpired(false);
  }, []);

  const dismissSessionNotice = useCallback(() => setSessionExpired(false), []);

  const value = useMemo<AuthValue>(
    () => ({ user, ready, sessionExpired, signIn, register, signOut, dismissSessionNotice }),
    [user, ready, sessionExpired, signIn, register, signOut, dismissSessionNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
