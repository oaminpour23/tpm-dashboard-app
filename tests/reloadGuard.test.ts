// The guard is an inline script in index.html (it must run even when the app's own
// script fails to load), so this test pulls it out of the page and runs it against a fake window.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const guard = html.match(/<script data-reload-guard>([\s\S]*?)<\/script>/)?.[1];

function page(now: number, stored: Record<string, string> = {}) {
  const listeners: ((e: { target: unknown }) => void)[] = [];
  const store = { ...stored };
  const win = {
    addEventListener: (type: string, fn: (e: { target: unknown }) => void, capture: boolean) => {
      if (type === 'error' && capture) listeners.push(fn);
    },
    sessionStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } },
    location: { reload: vi.fn() },
    Date: { now: () => now },
  };
  new Function('window', 'sessionStorage', 'location', 'Date', guard!)(win, win.sessionStorage, win.location, win.Date);
  const fail = (target: unknown) => listeners.forEach((fn) => fn({ target }));
  return { win, store, fail };
}
const moduleScript = { tagName: 'SCRIPT', type: 'module', src: 'https://x/assets/index-old.js' };

describe('reload guard in index.html', () => {
  it('is in the page head, before the app script', () => {
    expect(guard).toBeTruthy();
    expect(html.indexOf('data-reload-guard')).toBeLessThan(html.indexOf('/src/main.tsx'));
  });
  it('reloads once when the app script fails to load', () => {
    const { win, fail } = page(1_000_000);
    fail(moduleScript);
    expect(win.location.reload).toHaveBeenCalledTimes(1);
  });
  it('does not reload again within 30 seconds of the last try (no reload loop)', () => {
    const { win, fail } = page(1_010_000, { 'tpm-dashboard-reload-at': '1000000' });
    fail(moduleScript);
    expect(win.location.reload).not.toHaveBeenCalled();
  });
  it('tries again after 30 seconds', () => {
    const { win, fail } = page(1_031_000, { 'tpm-dashboard-reload-at': '1000000' });
    fail(moduleScript);
    expect(win.location.reload).toHaveBeenCalledTimes(1);
  });
  it('ignores other failures, such as an image or font', () => {
    const { win, fail } = page(1_000_000);
    fail({ tagName: 'IMG' });
    fail({ tagName: 'LINK' });
    expect(win.location.reload).not.toHaveBeenCalled();
  });
});
