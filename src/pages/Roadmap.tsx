import { DataTable } from '../components/DataTable';
import type { Row } from '../lib/rows';
import { rowsOf, type PageProps } from './props';

export function Roadmap({ payload }: PageProps) {
  return (
    <section>
      <h2 className="h2">Milestones</h2>
      <DataTable<Row> rows={rowsOf(payload, 'milestones')} rowKey={(r) => String(r.milestone)} columns={[
        { key: 'milestone', label: 'Milestone' }, { key: 'date', label: 'When' },
        { key: 'owner', label: 'Owner', sortable: true }, { key: 'status', label: 'Status', kind: 'pill', sortable: true },
      ]} />
    </section>
  );
}
