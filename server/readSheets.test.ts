import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSampleMode, type Source } from '../src/config/program.js';
import { normalizeKey, readSheets, SheetReadError } from './readSheets.js';
import { GET, respond } from '../api/sheets.js';
import { sampleDatasets } from '../src/data/sample.js';

const NOW = new Date('2026-12-08T22:00:00Z');
const SOURCES: Source[] = [
  { label: 'Tracker', spreadsheetId: 'id-tracker', tabs: { milestones: 'Milestones', risks: 'Risk log' } },
  { label: 'Metrics', spreadsheetId: 'id-metrics', tabs: { metric_monthly: 'monthly' } },
];
const VALUES: Record<string, unknown[][]> = {
  'id-tracker/Milestones': [['milestone', 'date'], ['Launch', 'Mar 2027']],
  'id-tracker/Risk log': [['rank', 'risk'], ['1', 'Late vendor']],
  'id-metrics/monthly': [['month', 'value', 'target'], ['Oct', '55', '70']],
};

/** A fake Sheets API: answers batchGet with VALUES for each requested tab. */
function fakeSheets(opts: { failId?: string } = {}) {
  const calls: { url: URL; auth: string | null }[] = [];
  const fetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, auth: new Headers(init?.headers).get('authorization') });
    const id = url.pathname.split('/')[3]; // /v4/spreadsheets/<id>/values:batchGet
    if (id === opts.failId) return Response.json({ error: { code: 403, message: 'The caller does not have permission' } }, { status: 403 });
    const valueRanges = url.searchParams.getAll('ranges').map((tab) => ({ range: `${tab}!A1:Z100`, values: VALUES[`${id}/${tab}`] }));
    return Response.json({ spreadsheetId: id, valueRanges });
  });
  return { fetch: fetch as unknown as typeof globalThis.fetch, calls };
}

describe('readSheets', () => {
  it('makes one batch request per spreadsheet with the bearer token', async () => {
    const { fetch, calls } = fakeSheets();
    await readSheets({ getToken: async () => 'tok', fetch, now: () => NOW, sources: SOURCES });
    expect(calls).toHaveLength(2);
    expect(calls[0].url.origin + calls[0].url.pathname).toBe('https://sheets.googleapis.com/v4/spreadsheets/id-tracker/values:batchGet');
    expect(calls[0].url.searchParams.getAll('ranges')).toEqual(['Milestones', 'Risk log']);
    expect(calls.every((c) => c.auth === 'Bearer tok')).toBe(true);
  });

  it('returns every dataset as rows, keyed by dataset id, with the fetch time', async () => {
    const { fetch } = fakeSheets();
    const payload = await readSheets({ getToken: async () => 'tok', fetch, now: () => NOW, sources: SOURCES });
    expect(payload).toEqual({
      fetchedAt: NOW.toISOString(),
      datasets: {
        milestones: [{ milestone: 'Launch', date: 'Mar 2027' }],
        risks: [{ rank: 1, risk: 'Late vendor' }],
        metric_monthly: [{ month: 'Oct', value: 55, target: 70 }],
      },
    });
  });

  it("names the sheet that could not be read and keeps Google's reason for the log only", async () => {
    const { fetch } = fakeSheets({ failId: 'id-metrics' });
    const err = await readSheets({ getToken: async () => 'tok', fetch, sources: SOURCES }).catch((e) => e);
    expect(err).toBeInstanceOf(SheetReadError);
    expect(err.message).toBe("Couldn't read the Metrics sheet");
    expect(err.detail).toBe('HTTP 403 The caller does not have permission');
  });
});

describe('sample mode', () => {
  const SAMPLE_SOURCES: Source[] = [{ label: 'Tracker', spreadsheetId: 'SAMPLE', tabs: { risks: 'risks' } }];
  it('serves sample/data.json without signing in or calling Google', async () => {
    const getToken = vi.fn(async () => 'tok');
    const fetch = vi.fn() as unknown as typeof globalThis.fetch;
    const payload = await readSheets({ getToken, fetch, now: () => NOW, sources: SAMPLE_SOURCES });
    expect(payload).toEqual({ fetchedAt: NOW.toISOString(), datasets: sampleDatasets() });
    expect(getToken).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
  // Only true while this repo's own program.json uses SAMPLE (the template); a real program reads Google instead.
  it.skipIf(!isSampleMode())('GET answers 200 with the sample when the template has no Google settings', async () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', '');
    vi.stubEnv('GOOGLE_PRIVATE_KEY', '');
    const res = await GET(new Request('http://localhost/api/sheets'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(((await res.json()) as { datasets: unknown }).datasets).toEqual(sampleDatasets());
    vi.unstubAllEnvs();
  });
});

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
    const res = await respond(SOURCES);
    expect(res.status).toBe(500);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ error: 'Server is missing its Google settings', sheet: '' });
  });

  it("answers 502 and logs Google's reason, not the key, when sign-in fails", async () => {
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_EMAIL', 'reader@example.iam.gserviceaccount.com');
    vi.stubEnv('GOOGLE_PRIVATE_KEY', 'not-a-real-key-SECRETMARKER');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await respond(SOURCES);
    expect(res.status).toBe(502);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ error: "Couldn't sign in to Google", sheet: '' });
    const logged = log.mock.calls.flat().join(' ');
    expect(logged).toMatch(/^api\/sheets: could not sign in to Google \(.+\)$/);
    expect(logged).not.toContain('SECRETMARKER');
    log.mockRestore();
  });
});
