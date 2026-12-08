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
