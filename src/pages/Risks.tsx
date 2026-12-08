import { DataTable } from '../components/DataTable';
import type { Row } from '../lib/rows';
import { rowsOf, type PageProps } from './props';

export function Risks({ payload }: PageProps) {
  return (
    <section>
      <p className="intro">The top three risks (shaded) are reviewed every week.</p>
      <DataTable<Row> rows={rowsOf(payload, 'risks')} rowKey={(r) => String(r.rank)}
        highlight={(r) => String(r.top3).trim().toLowerCase() === 'yes'}
        columns={[
          { key: 'rank', label: '#' }, { key: 'risk', label: 'Risk' }, { key: 'likelihood', label: 'Likelihood', sortable: true },
          { key: 'impact', label: 'Impact', sortable: true }, { key: 'mitigation', label: 'Mitigation' },
          { key: 'owner', label: 'Owner', sortable: true }, { key: 'status', label: 'Status', kind: 'pill', sortable: true },
        ]} />
    </section>
  );
}
