import { tone } from '../lib/status';

export function StatusPill({ status }: { status: string }) {
  return <span className={`pill tone-${tone(status)}`}>{status}</span>;
}

export function StatusDot({ status }: { status: string }) {
  return <span className={`tone-${tone(status)}`}><span className="dot" aria-hidden="true" />{status}</span>;
}
