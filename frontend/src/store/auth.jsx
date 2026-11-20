import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getAuth, saveAuth, clearAuth, onAuthChange } from './authStorage.js';
import { api } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getAuth);

  useEffect(() => onAuthChange(setAuth), []);

  useEffect(() => {
    if (!auth) return undefined;
    const ms = auth.exp * 1000 - Date.now() - 30000;
    const id = setTimeout(() => setAuth(getAuth()), Math.max(ms, 1000));
    return () => clearTimeout(id);
  }, [auth]);

  const signIn = useCallback(async (credential) => {
    saveAuth(credential, null);
    try {
      const user = await api('me', {}, { staff: true });
      saveAuth(credential, user);
      return user;
    } catch (e) {
      clearAuth();
      throw e;
    }
  }, []);

  const signOut = useCallback(() => {
    clearAuth();
    if (window.google?.accounts?.id) window.google.accounts.id.disableAutoSelect();
  }, []);

  const value = useMemo(
    () => ({ user: auth?.user || null, isStaff: !!(auth && auth.user), signIn, signOut }),
    [auth, signIn, signOut]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
