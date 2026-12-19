import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { getCookie } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bootstrapInfo, setBootstrapInfo] = useState({
    needs_bootstrap: false,
    web_bootstrap_enabled: false,
  });

  const refreshBootstrapStatus = useCallback(async () => {
    try {
      const res = await api.get('/auth/bootstrap-status');
      setBootstrapInfo(res.data || { needs_bootstrap: false, web_bootstrap_enabled: false });
    } catch {
      // silent fallback
    }
  }, []);

  const restoreSession = useCallback(async () => {
    setLoading(true);
    try {
      await refreshBootstrapStatus();
      const res = await api.get('/auth/me');
      setUser(res.data?.user || null);
    } catch {
      // Try refresh if csrf cookie hints an existing refresh session may exist
      if (getCookie('csrf_token')) {
        try {
          const ref = await api.post('/auth/refresh');
          setUser(ref.data?.user || null);
          return;
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, [refreshBootstrapStatus]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
    };
    window.addEventListener('alfacare:auth-expired', onExpired);
    return () => window.removeEventListener('alfacare:auth-expired', onExpired);
  }, []);

  const requestOtp = useCallback(async (username) => {
    const res = await api.post('/auth/request-otp', { username: username.trim().toLowerCase() });
    return res.data;
  }, []);

  const verifyOtp = useCallback(async ({ challengeId, username, otp }) => {
    const res = await api.post('/auth/verify-otp', {
      challenge_id: challengeId,
      username: username.trim().toLowerCase(),
      otp: otp.trim(),
    });
    setUser(res.data?.user || null);
    return res.data;
  }, []);

  const bootstrapAdmin = useCallback(
    async ({ username, fullName, bootstrapSecret }) => {
      const res = await api.post('/auth/bootstrap-admin', {
        username: username.trim().toLowerCase(),
        full_name: fullName.trim(),
        bootstrap_secret: bootstrapSecret,
      });
      await refreshBootstrapStatus();
      return res.data;
    },
    [refreshBootstrapStatus]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // clear local session regardless
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        bootstrapInfo,
        refreshBootstrapStatus,
        restoreSession,
        requestOtp,
        verifyOtp,
        bootstrapAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
