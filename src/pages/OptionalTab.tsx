import { DataTable, type Column } from '../components/DataTable';
import { TrendChart } from '../components/TrendChart';
import type { OptionalTab } from '../config/program';
import type { SheetsPayload } from '../data/types';
import type { Row } from '../lib/rows';
import { rowsOf } from './props';

const isYes = (v: Row[string] | undefined) => String(v ?? '').trim().toLowerCase() === 'yes';

function Table({ rows, tab }: { rows: Row[]; tab: OptionalTab }) {
  const columns: Column<Row>[] = (tab.columns ?? []).map((c) => ({
    key: c.key, label: c.label,
    kind: c.kind === 'pill' || c.kind === 'dot' ? c.kind : undefined,
    sortable: c.kind === 'pill' || c.key === tab.groupBy,
    order: c.key === tab.groupBy ? tab.order : undefined,
  }));
  return <DataTable<Row> rows={rows} columns={columns} rowKey={(r) => JSON.stringify(r)}
    highlight={tab.highlight ? (r) => isYes(r[tab.highlight!]) : undefined} />;
}

/** Count of rows per value of groupBy: values in `order` first (zeros included), then any others as they appear. */
function counts(rows: Row[], groupBy: string, order: string[] = []) {
  const seen = rows.map((r) => String(r[groupBy] ?? '').trim()).filter(Boolean);
  const values = [...order, ...seen.filter((v, i) => !order.includes(v) && seen.indexOf(v) === i)];
  return values.map((value) => ({ value, n: seen.filter((v) => v === value).length }));
}

export function OptionalTabPage({ payload, tab }: { payload: SheetsPayload; tab: OptionalTab }) {
  const rows = rowsOf(payload, tab.dataset);
  return (
    <section>
      {tab.intro && <p className="intro">{tab.intro}</p>}
      {tab.layout === 'summary' && rows.length > 0 && (
        <div className="grid" style={{ marginBottom: 16 }}>
          {counts(rows, tab.groupBy!, tab.order).map((c) => (
            <div className="card" key={c.value}><p className="label">{c.value}</p><div className="big">{c.n}</div></div>
          ))}
        </div>
      )}
      {tab.layout === 'trend'
        ? <div className="card"><TrendChart rows={rows} series={tab.series ?? []}
            ariaLabel={`${tab.label}: ${(tab.series ?? []).map((s) => s.label).join(', ')} over time`} /></div>
        : <Table rows={rows} tab={tab} />}
    </section>
  );
}
