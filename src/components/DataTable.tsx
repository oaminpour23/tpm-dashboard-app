import { useState, type ReactNode } from 'react';
import { fmt } from '../lib/format';
import { nextSort, sortRows, type SortState } from '../lib/sort';
import { StatusDot, StatusPill } from './StatusPill';

export interface Column<T> {
  key: keyof T & string;
  label: string;
  kind?: 'pill' | 'dot';
  /** Show a sort button in the header. */
  sortable?: boolean;
  /** Custom sort order for this column's values (e.g. pipeline stages); otherwise A to Z. */
  order?: string[];
}

const ARROW = { asc: '▲', desc: '▼' } as const;

interface Props<T> { rows: T[]; columns: Column<T>[]; highlight?: (row: T) => boolean; rowKey: (row: T) => string }

export function DataTable<T extends object>({ rows, columns, highlight, rowKey }: Props<T>) {
  const [sort, setSort] = useState<SortState>(null);
  const sortColumn = columns.find((c) => c.key === sort?.key);
  const shown = sortRows(rows, sort, sortColumn?.order);
  const cell = (row: T, c: Column<T>): ReactNode => {
    const v = row[c.key] as unknown as string | number;
    if (c.kind === 'pill') return v === '' || v === undefined ? '' : <StatusPill status={String(v)} />;
    if (c.kind === 'dot') return <StatusDot status={String(v)} />;
    return fmt(v);
  };
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key ? sort.dir : null;
              if (!c.sortable) return <th key={c.key}>{c.label}</th>;
              return (
                <th key={c.key} aria-sort={active === 'asc' ? 'ascending' : active === 'desc' ? 'descending' : 'none'}>
                  <button type="button" className={`sort${active ? ' active' : ''}`} onClick={() => setSort(nextSort(sort, c.key))}
                    title={active === 'desc' ? 'Back to sheet order' : `Sort by ${c.label.toLowerCase()}`}>
                    {c.label}<span className="sort-arrow" aria-hidden="true">{active ? ARROW[active] : '↕'}</span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={columns.length} className="tone-muted">No rows in this sheet yet.</td></tr>}
          {shown.map((r) => (
            <tr key={rowKey(r)} className={highlight?.(r) ? 'top' : undefined}>
              {columns.map((c) => (
                <td key={c.key} className={typeof r[c.key] === 'number' && !c.kind ? 'num' : undefined}>{cell(r, c)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
