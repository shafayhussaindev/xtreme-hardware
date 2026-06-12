import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

// Safely read a persisted theme. localStorage may be unavailable
// (private mode, blocked cookies) — fall back to null without throwing.
function readStoredTheme() {
  try {
    return window.localStorage.getItem('xh-theme');
  } catch {
    return null;
  }
}

function writeStoredTheme(value) {
  try {
    window.localStorage.setItem('xh-theme', value);
  } catch {
    /* storage unavailable — theme still works via React state this session */
  }
}

export function ThemeProvider({ children }) {
  // Default to dark; honour a previously stored choice if we can read one.
  const [theme, setTheme] = useState(() => readStoredTheme() || 'dark');

  // Reflect the theme onto <html> so Tailwind's `dark:` variants apply.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    writeStoredTheme(theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
