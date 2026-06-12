import { createContext, useContext, useEffect, useState } from 'react';
import { setAuthToken } from '../api/client.js';

const AuthContext = createContext(null);

// Best-effort persistence so a session survives refreshes. Falls back
// silently to in-memory-only when storage is unavailable.
function readStored(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStored(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readStored('xh-token'));
  // The signed-in account: { id, username, role: 'admin' | 'user' }.
  const [account, setAccount] = useState(() => {
    const raw = readStored('xh-account');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Keep the Axios instance's token in sync with auth state.
  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  // Establish a session from a login/register response.
  const login = (newToken, accountInfo) => {
    setToken(newToken);
    setAccount(accountInfo);
    setAuthToken(newToken);
    writeStored('xh-token', newToken);
    writeStored('xh-account', JSON.stringify(accountInfo));
  };

  const logout = () => {
    setToken(null);
    setAccount(null);
    setAuthToken(null);
    writeStored('xh-token', null);
    writeStored('xh-account', null);
  };

  const isLoggedIn = Boolean(token);
  const isAdmin = isLoggedIn && account?.role === 'admin';
  const isUser = isLoggedIn && account?.role === 'user';

  return (
    <AuthContext.Provider
      value={{ token, account, isLoggedIn, isAdmin, isUser, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
