import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as authService from "../api/authService.js";
import { AUTH_LOGOUT_EVENT, TOKEN_KEY } from "../api/axios.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session on first load.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    authService
      .getCurrentOrganization()
      .then(setOrganization)
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setOrganization(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // Axios interceptor fires this when the server rejects the token.
  useEffect(() => {
    const handleForcedLogout = () => setOrganization(null);
    window.addEventListener(AUTH_LOGOUT_EVENT, handleForcedLogout);
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, handleForcedLogout);
  }, []);

  const persistSession = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    setOrganization(data.organization);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      persistSession(data);
    },
    [persistSession]
  );

  const signup = useCallback(
    async (formData) => {
      const data = await authService.signup(formData);
      persistSession(data);
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setOrganization(null);
  }, []);

  const value = useMemo(
    () => ({ organization, loading, login, signup, logout }),
    [organization, loading, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}