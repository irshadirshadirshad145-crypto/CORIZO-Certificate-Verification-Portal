import { createContext, useCallback, useContext, useState } from 'react';
import type { ReactNode } from 'react';

interface AdminAuthContextValue {
  token: string | null;
  setToken: (token: string | null) => void;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

/**
 * Keeps the administrator Bearer session token strictly in React/JS memory
 * (never persisted in localStorage or sessionStorage).
 */
export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);

  const setToken = useCallback((nextToken: string | null) => {
    setTokenState(nextToken);
  }, []);

  const logout = useCallback(async () => {
    const activeToken = token;
    setTokenState(null);
    if (activeToken) {
      try {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      } catch {
        // Ignore network errors on logout after clearing in-memory token
      }
    }
  }, [token]);

  return (
    <AdminAuthContext.Provider value={{ token, setToken, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
