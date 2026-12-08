// Reads every dataset from the source spreadsheets listed in program.json: one batchGet request per spreadsheet.
import { SAMPLE_ID, SOURCES, type DatasetId, type Source } from '../src/config/program.js';
import { sampleDatasets } from '../src/data/sample.js';
import { parseValues, type Row } from '../src/lib/rows.js';
import type { SheetsPayload } from '../src/data/types.js';

export type { SheetsError, SheetsPayload } from '../src/data/types.js';

export class SheetReadError extends Error {
  readonly sheet: string;
  /** Google's reason, for the server log only (never sent to the browser). */
  readonly detail: string;
  constructor(sheet: string, detail = '') {
    super(`Couldn't read the ${sheet} sheet`);
    this.name = 'SheetReadError';
    this.sheet = sheet;
    this.detail = detail;
  }
}

/** Env vars pasted in one line carry literal "\n" text; the signer needs real line breaks. */
export const normalizeKey = (raw: string): string => raw.replace(/\\n/g, '\n');

interface Deps { getToken: () => Promise<string>; fetch: typeof fetch; now?: () => Date; sources?: Source[] }

export async function readSheets({ getToken, fetch, now = () => new Date(), sources = SOURCES }: Deps): Promise<SheetsPayload> {
  // The template (and a fresh copy) uses SAMPLE for every sheet: serve the sample data, no Google sign-in.
  if (sources.every((s) => s.spreadsheetId === SAMPLE_ID)) return { fetchedAt: now().toISOString(), datasets: sampleDatasets() };
  const token = await getToken();
  const parts = await Promise.all(sources.map(async (source) => {
    const entries = Object.entries(source.tabs) as [DatasetId, string][];
    const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${source.spreadsheetId}/values:batchGet`);
    for (const [, tab] of entries) url.searchParams.append('ranges', tab);
    let body: { valueRanges?: { values?: unknown[][] }[] };
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        const reason = await res.json().then((b) => (b as { error?: { message?: string } }).error?.message ?? '', () => '');
        throw new Error(`HTTP ${res.status} ${reason}`.trim());
      }
      body = (await res.json()) as typeof body;
    } catch (e) {
      throw new SheetReadError(source.label, (e as Error).message);
    }
    // valueRanges come back in the order the ranges were requested.
    return entries.map(([id], i) => [id, parseValues(body.valueRanges?.[i]?.values)] as const);
  }));
  return { fetchedAt: now().toISOString(), datasets: Object.fromEntries(parts.flat()) as Record<DatasetId, Row[]> };
}
