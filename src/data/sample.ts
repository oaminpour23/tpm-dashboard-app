// The template's sample data (sample/data.json), parsed the same way as live sheets.
import sample from '../../sample/data.json' with { type: 'json' };
import { parseValues, type Row } from '../lib/rows.js';
import type { SheetsPayload } from './types.js';

export function sampleDatasets(): Record<string, Row[]> {
  return Object.fromEntries(Object.entries(sample.datasets).map(([id, values]) => [id, parseValues(values as unknown[][])]));
}

export const samplePayload = (now: Date = new Date()): SheetsPayload => ({ fetchedAt: now.toISOString(), datasets: sampleDatasets() });
