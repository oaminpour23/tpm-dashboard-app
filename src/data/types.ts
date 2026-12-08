// Shape of GET /api/sheets, shared by the server function and the browser app.
import type { DatasetId } from '../config/program.js';
import type { Row } from '../lib/rows.js';

export interface SheetsPayload { fetchedAt: string; datasets: Record<DatasetId, Row[]> }
export interface SheetsError { error: string; sheet: string }
