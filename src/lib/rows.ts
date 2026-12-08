export type Cell = string | number;
export type Row = Record<string, Cell>;

const NUMERIC = /^-?(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/;
/**
 * Numeric text as a number, otherwise null. Accepts what Google Sheets returns for formatted cells:
 * thousands commas ("2,400"), a percent sign ("95%" → 95) and a leading currency sign ("$1,200", "-$40").
 * Units are shown from their own column, so the sign itself is dropped.
 */
const toNumber = (s: string): number | null => {
  const bare = s.replace(/\s*%$/, '').replace(/^(-?)[$€£]/, '$1');
  return NUMERIC.test(bare) ? Number(bare.replace(/,/g, '')) : null;
};

/** Turns a Sheets API `values` array into rows: first row = column names, numeric text → numbers. */
export function parseValues(values: unknown[][] | undefined): Row[] {
  if (!Array.isArray(values) || values.length === 0) return [];
  const columns = values[0].map(String);
  return values.slice(1)
    .filter((r) => r.some((c) => String(c ?? '').trim() !== ''))
    .map((r) => Object.fromEntries(columns.map((col, i) => {
      const s = String(r[i] ?? '').trim();
      return [col, toNumber(s) ?? s];
    })));
}

/** A cell as a number; blank or non-numeric cells are NaN (never 0). */
export function num(v: Cell | undefined): number {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').trim();
  return toNumber(s) ?? NaN;
}
