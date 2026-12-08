import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmt } from '../lib/format';
import { num, type Row } from '../lib/rows';

export interface Series { key: string; label: string; dashed?: boolean }

/** One line per series by month; dashed series (targets) are drawn thinner and grey. */
export function TrendChart({ rows, series, ariaLabel, unit = '' }: { rows: Row[]; series: Series[]; ariaLabel: string; unit?: string }) {
  if (!rows.length) return <p className="tone-muted">No trend data yet.</p>;
  const data = rows.map((r) => Object.fromEntries([['month', String(r.month)], ...series.map((s) => [s.key, num(r[s.key])])]));
  const first = String(rows[0].month), last = String(rows[rows.length - 1].month);
  return (
    <div role="img" aria-label={`${ariaLabel}, ${first} to ${last}`}>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: -12 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={{ stroke: 'var(--line)' }} />
          <YAxis tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} unit={unit} />
          <Tooltip formatter={(v, name) => [`${fmt(v as number)}${unit}`, series.find((s) => s.key === name)?.label ?? String(name)]} />
          {series.map((s) => s.dashed
            ? <Line key={s.key} type="linear" dataKey={s.key} stroke="var(--muted)" strokeDasharray="5 4" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            : <Line key={s.key} type="linear" dataKey={s.key} stroke="var(--accent)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--accent)' }} isAnimationActive={false} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
