import { DataTable } from '../components/DataTable';
import { TrendChart } from '../components/TrendChart';
import { withUnit } from '../lib/format';
import { healthItems } from '../lib/status';
import { rowsOf, type PageProps } from './props';

export function Health({ payload, program }: PageProps) {
  const items = healthItems(rowsOf(payload, 'health_items')).map((i) => ({
    ...i, now: withUnit(i.value, i.unit),
    goal: Number.isNaN(i.target) ? '—' : `${i.direction === 'lower' ? 'at most' : 'at least'} ${withUnit(i.target, i.unit)}`,
  }));
  return (
    <section>
      <div className="card">
        <p className="label">{program.headline.label} over time</p>
        <TrendChart rows={rowsOf(payload, 'metric_monthly')} unit={program.headline.unit}
          ariaLabel={`${program.headline.label} over time against target`}
          series={[{ key: 'value', label: program.headline.label }, { key: 'target', label: 'Target', dashed: true }]} />
      </div>
      <h2 className="h2">Health items</h2>
      <p className="intro">Healthy at or better than target, Watch within the amber band, Action needed beyond it. Targets and bands live in the sheet.</p>
      <DataTable rows={items} rowKey={(r) => r.item} columns={[
        { key: 'item', label: 'Item' }, { key: 'owner', label: 'Owner', sortable: true }, { key: 'now', label: 'Now' },
        { key: 'goal', label: 'Target' },
        { key: 'status', label: 'Status', kind: 'pill', sortable: true, order: ['Action needed', 'Watch', 'Healthy', 'No data'] },
      ]} />
    </section>
  );
}
