export type SortState = { key: string; dir: 'asc' | 'desc' } | null;

/** Header click: ascending → descending → back to sheet order. */
export function nextSort(current: SortState, key: string): SortState {
  if (!current || current.key !== key) return { key, dir: 'asc' };
  return current.dir === 'asc' ? { key, dir: 'desc' } : null;
}

/**
 * Sorted copy of rows. With `order`, values sort by their place in it (e.g. pipeline stages),
 * and values not in it go last. Ties keep the sheet order.
 */
export function sortRows<T extends object>(rows: T[], sort: SortState, order?: string[]): T[] {
  if (!sort) return rows;
  const value = (r: T) => String((r as Record<string, unknown>)[sort.key] ?? '');
  const rank = (v: string) => {
    const i = order ? order.indexOf(v) : -1;
    return i === -1 ? Infinity : i;
  };
  const sign = sort.dir === 'asc' ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const va = value(a.row), vb = value(b.row);
      if (order) {
        const ra = rank(va), rb = rank(vb);
        if (ra !== rb) {
          if (ra === Infinity) return 1; // unknown values stay last in both directions
          if (rb === Infinity) return -1;
          return (ra - rb) * sign;
        }
      } else {
        const c = va.localeCompare(vb, 'en', { numeric: true });
        if (c !== 0) return c * sign;
      }
      return a.index - b.index;
    })
    .map(({ row }) => row);
}
