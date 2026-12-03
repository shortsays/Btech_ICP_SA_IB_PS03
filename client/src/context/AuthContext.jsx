import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import {
  clearAuthStorage,
  getStoredToken,
  getStoredUser,
  setStoredToken,
  setStoredUser,
} from '../lib/auth.js';

const AuthContext = createContext(null);

function syncNicknameStorage(username) {
  if (!username) return;
  try {
    localStorage.setItem('typerace_nickname', username);
  } catch {
    // Ignore storage failures.
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const applySession = useCallback((nextUser, nextToken) => {
    setToken(nextToken || '');
    setUser(nextUser || null);
    setStoredToken(nextToken || '');
    setStoredUser(nextUser || null);
    if (nextUser?.username) {
      syncNicknameStorage(nextUser.username);
    }
  }, []);

  const logout = useCallback(() => {
    clearAuthStorage();
    setToken('');
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    const stored = getStoredToken();
    if (!stored) {
      setLoading(false);
      return undefined;
    }

    async function hydrate() {
      const res = await api.getMe();
      if (!active) return;

      if (res.ok && res.data?.user) {
        applySession(res.data.user, stored);
      } else if (res.status === 401 || res.status === 403) {
        logout();
      }
      setLoading(false);
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [applySession, logout]);

  const login = useCallback(
    async (credentials) => {
      const res = await api.login(credentials);
      if (res.ok && res.data?.accessToken) {
        applySession(res.data.user, res.data.accessToken);
      }
      return res;
    },
    [applySession],
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.register(payload);
      if (res.ok && res.data?.accessToken) {
        applySession(res.data.user, res.data.accessToken);
      }
      return res;
    },
    [applySession],
  );

  const guestLogin = useCallback(
    async (payload) => {
      const res = await api.guestLogin(payload);
      if (res.ok && res.data?.accessToken) {
        applySession(res.data.user, res.data.accessToken);
      }
      return res;
    },
    [applySession],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        guestLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
