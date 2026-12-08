import { describe, expect, it } from 'vitest';
import { currentMode, savedMode, setMode, STORAGE_KEY, type ModeEnv } from './colorMode';

function fakeEnv(opts: { saved?: string; systemDark?: boolean; storageThrows?: boolean } = {}) {
  const store = new Map<string, string>(opts.saved ? [[STORAGE_KEY, opts.saved]] : []);
  const root = { dataset: {} as Record<string, string | undefined> };
  const storage = {
    getItem: (k: string) => { if (opts.storageThrows) throw new Error('blocked'); return store.get(k) ?? null; },
    setItem: (k: string, v: string) => { if (opts.storageThrows) throw new Error('blocked'); store.set(k, v); },
  };
  const env: ModeEnv = { storage, root, prefersDark: () => !!opts.systemDark };
  return { env, store, root };
}

describe('color mode', () => {
  it('follows the system setting when nothing is saved', () => {
    expect(currentMode(fakeEnv({ systemDark: true }).env)).toBe('dark');
    expect(currentMode(fakeEnv({ systemDark: false }).env)).toBe('light');
  });
  it('prefers the saved choice over the system setting', () => {
    expect(currentMode(fakeEnv({ saved: 'light', systemDark: true }).env)).toBe('light');
  });
  it('ignores a saved value that is not light or dark', () => {
    expect(savedMode(fakeEnv({ saved: 'purple' }).env)).toBeNull();
  });
  it('sets data-theme on the page and remembers the choice', () => {
    const { env, store, root } = fakeEnv();
    setMode('dark', env);
    expect(root.dataset.theme).toBe('dark');
    expect(store.get(STORAGE_KEY)).toBe('dark');
  });
  it('still switches when storage is blocked', () => {
    const { env, root } = fakeEnv({ storageThrows: true, systemDark: true });
    expect(currentMode(env)).toBe('dark');
    expect(() => setMode('light', env)).not.toThrow();
    expect(root.dataset.theme).toBe('light');
  });
  it('defaults to light with no browser at all (server rendering)', () => {
    expect(currentMode({})).toBe('light');
  });
});
