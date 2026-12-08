const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

/** Numbers with up to 3 decimals ("99.993", "4,200"); missing numbers as a dash; text as is. */
export function fmt(v: string | number | undefined): string {
  if (typeof v === 'number') return Number.isNaN(v) ? '—' : NUMBER.format(v);
  return String(v ?? '');
}

/** A change in points with its sign: "+6 pts", "−2 pts"; a dash when unknown (blank cell). */
export function signedPts(v: number): string {
  if (Number.isNaN(v)) return '—';
  if (v > 0) return `+${fmt(v)} pts`;
  if (v < 0) return `−${fmt(-v)} pts`;
  return '0 pts';
}

/** "up 6 points" / "down 2 points" / "unchanged"; null when the change is unknown. */
export function changePhrase(v: number): string | null {
  if (Number.isNaN(v)) return null;
  if (v === 0) return 'unchanged';
  return `${v > 0 ? 'up' : 'down'} ${fmt(Math.abs(v))} points`;
}

/** A value with its unit: "55%", "52 min", "3.1"; a dash when unknown. */
export function withUnit(v: number, unit: string): string {
  if (Number.isNaN(v)) return '—';
  if (!unit) return fmt(v);
  return unit === '%' ? `${fmt(v)}%` : `${fmt(v)} ${unit}`;
}

/** "up 17 points" for %, "down 4 min" for other units; null when unknown. */
export function changeWithUnit(v: number, unit: string): string | null {
  if (Number.isNaN(v)) return null;
  if (v === 0) return 'unchanged';
  const size = unit === '%' ? `${fmt(Math.abs(v))} points` : unit ? `${fmt(Math.abs(v))} ${unit}` : fmt(Math.abs(v));
  return `${v > 0 ? 'up' : 'down'} ${size}`;
}
