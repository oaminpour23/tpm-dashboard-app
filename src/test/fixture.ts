// A fixed test program, a frozen copy of the template's sample. Tests that check exact content use this,
// so a program's own program.json and sample/data.json can change freely without breaking them.
import program from './fixture-program.json' with { type: 'json' };
import data from './fixture-data.json' with { type: 'json' };
import type { ProgramConfig } from '../config/program';
import type { SheetsPayload } from '../data/types';
import { parseValues, type Row } from '../lib/rows';

export const TEST_PROGRAM_RAW = program;
export const TEST_PROGRAM = program as unknown as ProgramConfig;
export const testRows = (id: keyof typeof data.datasets): Row[] => parseValues(data.datasets[id] as unknown[][]);
export const testDatasets = (): Record<string, Row[]> =>
  Object.fromEntries(Object.keys(data.datasets).map((id) => [id, testRows(id as keyof typeof data.datasets)]));
export const testPayload = (now = new Date('2026-12-08T18:00:00Z')): SheetsPayload => ({ fetchedAt: now.toISOString(), datasets: testDatasets() });
