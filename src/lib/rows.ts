export type Cell = string | number;
export type Row = Record<string, Cell>;

const NUMERIC = /^-?\d+(\.\d+)?$/;

/** Turns a Sheets API `values` array into rows: first row = column names, numeric text → numbers. */
export function parseValues(values: unknown[][] | undefined): Row[] {
  if (!Array.isArray(values) || values.length === 0) return [];
  const columns = values[0].map(String);
  return values.slice(1)
    .filter((r) => r.some((c) => String(c ?? '').trim() !== ''))
    .map((r) => Object.fromEntries(columns.map((col, i) => {
      const s = String(r[i] ?? '').trim();
      return [col, NUMERIC.test(s) ? Number(s) : s];
    })));
}

/** A cell as a number; blank or non-numeric cells are NaN (never 0). */
export function num(v: Cell | undefined): number {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').trim();
  return NUMERIC.test(s) ? Number(s) : NaN;
}
