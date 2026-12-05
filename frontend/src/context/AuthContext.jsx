import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { authApi, setUnauthorizedHandler } from '../services/resumeApi';
import { clearSession, getStoredToken, getStoredUser, storeSession } from '../services/authStorage';
import { AuthContext } from './useAuth';

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  // True after the user clicked "Log out". Then the next login starts at the dashboard instead of
  // returning to the previous page, which may belong to the previous user.
  const [loggedOutByUser, setLoggedOutByUser] = useState(false);

  const endSession = useCallback((byUser) => {
    clearSession();
    setLoggedOutByUser(byUser);
    setToken(null);
    setUser(null);
  }, []);

  const logout = useCallback(() => endSession(true), [endSession]);
  const expireSession = useCallback(() => endSession(false), [endSession]);

  const startSession = useCallback(({ token: newToken, user: newUser }) => {
    storeSession(newToken, newUser);
    setLoggedOutByUser(false);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const login = useCallback(async (credentials) => startSession(await authApi.login(credentials)), [startSession]);
  const register = useCallback(async (details) => startSession(await authApi.register(details)), [startSession]);
  // A successful password reset logs the user in with the new password
  const resetPassword = useCallback(async (details) => startSession(await authApi.resetPassword(details)), [startSession]);

  // Any API call answered with 401 (expired or invalid token) ends the session
  useEffect(() => {
    setUnauthorizedHandler(expireSession);
    return () => setUnauthorizedHandler(null);
  }, [expireSession]);

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token), loggedOutByUser, login, register, resetPassword, logout }),
    [token, user, loggedOutByUser, login, register, resetPassword, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
