// Status rules shared by every program. Targets and amber bands come from the sheets,
// so changing a threshold is a sheet edit, not a code change.
import type { Direction } from '../config/program.js';
import { num, type Row } from './rows.js';

export type Health = 'Healthy' | 'Watch' | 'Action needed' | 'No data';
export type Tone = 'ok' | 'warn' | 'bad' | 'prog' | 'muted';

const round1 = (v: number) => Math.round(v * 10) / 10;
const str = (v: Row[string] | undefined) => String(v ?? '');

/** On target → Healthy; within the amber band → Watch; beyond → Action needed; blank → No data. */
export function itemStatus(value: number, target: number, direction: Direction, band: number): Health {
  if (Number.isNaN(value) || Number.isNaN(target)) return 'No data';
  const b = Number.isNaN(band) ? 0 : band;
  const higher = direction === 'higher';
  if (higher ? value >= target : value <= target) return 'Healthy';
  if (higher ? value >= target - b : value <= target + b) return 'Watch';
  return 'Action needed';
}

export function healthItems(rows: Row[]) {
  return rows.map((r) => {
    const direction = str(r.direction).toLowerCase();
    const value = num(r.value), target = num(r.target);
    const known = direction === 'higher' || direction === 'lower';
    return {
      item: str(r.item), owner: str(r.owner), value, unit: str(r.unit), target,
      direction: direction as Direction,
      status: known ? itemStatus(value, target, direction, num(r.amber_band)) : 'No data' as Health,
    };
  });
}

/** Latest row of the headline metric, and its change since three rows earlier (or the first row), named by that row's label. */
export function headlineLatest(rows: Row[]) {
  if (!rows.length) return null;
  const last = rows[rows.length - 1];
  const before = rows[Math.max(0, rows.length - 4)];
  return { month: str(last.month), value: num(last.value), target: num(last.target), change: round1(num(last.value) - num(before.value)), since: str(before.month) };
}

const RANK: Record<Health, number> = { 'No data': -1, Healthy: 0, Watch: 1, 'Action needed': 2 };

/** The worst status among items that have data; No data when none do. */
export function overallStatus(statuses: Health[]): Health {
  return statuses.reduce<Health>((worst, s) => (RANK[s] > RANK[worst] ? s : worst), 'No data');
}

export function tone(status: string): Tone {
  const s = status.trim().toLowerCase();
  if (['healthy', 'done', 'complete', 'completed', 'on target', 'closed', 'pass'].includes(s)) return 'ok';
  if (['watch', 'at risk', 'needs decision', 'below target', 'pending', 'delayed'].includes(s)) return 'warn';
  if (['action needed', 'blocked', 'off track'].includes(s) || s.startsWith('fail')) return 'bad';
  if (['on track', 'in progress', 'open'].includes(s)) return 'prog';
  return 'muted';
}
