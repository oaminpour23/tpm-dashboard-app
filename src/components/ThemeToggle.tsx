import { useEffect, useState } from 'react';
import { currentMode, savedMode, setMode, systemMode, type Mode } from '../lib/colorMode';

/** Two-state light/dark button. Starts on the system setting and follows it until the reader picks one. */
export function ThemeToggle() {
  const [mode, setState] = useState<Mode>(() => currentMode());
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const follow = () => { if (!savedMode()) setState(systemMode()); };
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, []);
  const next: Mode = mode === 'dark' ? 'light' : 'dark';
  return (
    <button className="btn-ghost" type="button" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}
      onClick={() => { setMode(next); setState(next); }}>
      <span aria-hidden="true">{mode === 'dark' ? '☀' : '☾'}</span>
    </button>
  );
}
