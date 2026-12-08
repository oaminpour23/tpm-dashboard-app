// Light or dark: the reader's saved choice, else the system setting (prefers-color-scheme).
// The choice is data-theme on <html>; styles.css turns it into color-scheme, and light-dark() colors follow.
export type Mode = 'light' | 'dark';
export const STORAGE_KEY = 'tpm-dashboard-theme'; // also read by the early script in index.html

export interface ModeEnv {
  storage?: { getItem(key: string): string | null; setItem(key: string, value: string): void };
  root?: { dataset: Record<string, string | undefined> };
  prefersDark?: () => boolean;
}

function browserEnv(): ModeEnv {
  if (typeof window === 'undefined') return {};
  let storage: ModeEnv['storage'];
  try { storage = window.localStorage; } catch { storage = undefined; } // blocked storage throws on access
  return { storage, root: document.documentElement, prefersDark: () => window.matchMedia('(prefers-color-scheme: dark)').matches };
}

export function savedMode(env: ModeEnv = browserEnv()): Mode | null {
  try {
    const v = env.storage?.getItem(STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch { return null; }
}

export const systemMode = (env: ModeEnv = browserEnv()): Mode => (env.prefersDark?.() ? 'dark' : 'light');
export const currentMode = (env: ModeEnv = browserEnv()): Mode => savedMode(env) ?? systemMode(env);

/** Shows `mode` now and remembers it; if storage is blocked it still applies for this visit. */
export function setMode(mode: Mode, env: ModeEnv = browserEnv()): void {
  if (env.root) env.root.dataset.theme = mode;
  try { env.storage?.setItem(STORAGE_KEY, mode); } catch { /* not remembered, still shown */ }
}
