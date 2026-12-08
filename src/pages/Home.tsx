import { StatusPill } from '../components/StatusPill';
import { SAMPLE_ID, sheetUrl } from '../config/program';
import { fmt, withUnit } from '../lib/format';
import { num } from '../lib/rows';
import { headlineLatest, healthItems, overallStatus } from '../lib/status';
import { rowsOf, type PageProps } from './props';

export function Home({ payload, program }: PageProps) {
  const h = headlineLatest(rowsOf(payload, 'metric_monthly'));
  const unit = program.headline.unit;
  const overall = overallStatus(healthItems(rowsOf(payload, 'health_items')).map((i) => i.status));
  const workstreams = rowsOf(payload, 'workstreams');
  return (
    <section>
      <div className="grid-2">
        <div className="card hero">
          <p className="label">{program.headline.label}</p>
          <div className="big">{h ? withUnit(h.value, unit) : '—'}</div>
          {h && <p className="note">{program.headline.note ? `${program.headline.note} · ` : ''}target {withUnit(h.target, unit)} · as of {h.month}</p>}
        </div>
        <div className="card">
          <p className="label">Why this program matters</p>
          <p style={{ margin: 0 }}>{program.program.purpose}</p>
          <p className="label" style={{ marginTop: 16 }}>Overall status</p>
          <StatusPill status={overall} />
          <p className="note">{program.program.statusNote ?? 'The worst status among the health items.'}</p>
        </div>
      </div>

      <h2 className="h2">Workstreams</h2>
      {workstreams.length === 0 ? <p className="tone-muted">No rows in this sheet yet.</p> : (
        <div className="grid">
          {workstreams.map((w) => {
            const pct = num(w.pct_complete);
            return (
              <div className="card" key={String(w.workstream)}>
                <div className="strong">{String(w.workstream)}</div>
                <div className="note">{String(w.owner)}</div>
                <div className="note"><StatusPill status={String(w.status)} /> {fmt(pct)}% complete</div>
                <div className="bar"><span style={{ width: `${Math.max(0, Math.min(100, pct || 0))}%` }} /></div>
              </div>
            );
          })}
        </div>
      )}

      <h2 className="h2">Where the numbers come from</h2>
      <p className="intro">Every view reads live from the sheets below. Change a sheet, press Refresh, and the dashboard follows.</p>
      <div className="links">
        {program.sources.map((s) => s.spreadsheetId === SAMPLE_ID
          ? <span key={s.label} className="link">{s.label} (sample)</span>
          : <a key={s.label} className="link" href={sheetUrl(s.spreadsheetId)} target="_blank" rel="noopener noreferrer">{s.label}</a>)}
      </div>

      {program.program.docs.length > 0 && <>
        <h2 className="h2">Program documents</h2>
        <div className="links">
          {program.program.docs.map((d) => <a key={d.url} className="link" href={d.url} target="_blank" rel="noopener noreferrer">{d.label}</a>)}
        </div>
      </>}
    </section>
  );
}
