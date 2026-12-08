import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeKey } from './readSheets.js';
import { GET } from '../api/sheets.js';

describe('normalizeKey', () => {
  it('turns literal \\n text into line breaks', () => {
    const key = normalizeKey('-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n');
    expect(key).toBe('-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n');
  });
  it('leaves a key that already has line breaks unchanged', () => {
    const key = '-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n';
    expect(normalizeKey(key)).toBe(key);
  });
});

describe('GET /api/sheets', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('answers 500 with no-store when the Google settings are missing', async () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', '');
    vi.stubEnv('GOOGLE_PRIVATE_KEY', '');
    const res = await GET(new Request('http://localhost/api/sheets'));
    expect(res.status).toBe(500);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ error: 'Server is missing its Google settings', sheet: '' });
  });

  it("answers 502 and logs Google's reason, not the key, when sign-in fails", async () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', 'reader@example.iam.gserviceaccount.com');
    vi.stubEnv('GOOGLE_PRIVATE_KEY', 'not-a-real-key-SECRETMARKER');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await GET(new Request('http://localhost/api/sheets'));
    expect(res.status).toBe(502);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ error: "Couldn't sign in to Google", sheet: '' });
    const logged = log.mock.calls.flat().join(' ');
    expect(logged).toMatch(/^api\/sheets: could not sign in to Google \(.+\)$/);
    expect(logged).not.toContain('SECRETMARKER');
    log.mockRestore();
  });
});
