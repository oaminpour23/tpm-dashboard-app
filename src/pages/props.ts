import type { ProgramConfig } from '../config/program';
import type { SheetsPayload } from '../data/types';
import type { Row } from '../lib/rows';

export interface PageProps { payload: SheetsPayload; program: ProgramConfig }
/** A dataset's rows, or none when the sheet is missing or empty. */
export const rowsOf = (payload: SheetsPayload, id: string): Row[] => payload.datasets[id] ?? [];
