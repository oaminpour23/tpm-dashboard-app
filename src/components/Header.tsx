import { NavLink } from 'react-router-dom';
import { SAMPLE_ID, sheetUrl, type ProgramConfig } from '../config/program';
import type { SheetsPayload } from '../data/types';
import { changeWithUnit, withUnit } from '../lib/format';
import { headlineLatest, healthItems } from '../lib/status';
import { tabsFor } from '../pages/tabs';
import { ThemeToggle } from './ThemeToggle';

function Takeaway({ program, payload }: { program: ProgramConfig; payload: SheetsPayload }) {
  const h = headlineLatest(payload.datasets.metric_monthly ?? []);
  const unit = program.headline.unit;
  const change = h ? changeWithUnit(h.change, unit) : null;
  const bad = healthItems(payload.datasets.health_items ?? []).filter((i) => i.status === 'Action needed').map((i) => i.item);
  return (
    <p className="sub">
      {h && !Number.isNaN(h.value) && <>{program.headline.label} is at <b>{withUnit(h.value, unit)}</b> against a {withUnit(h.target, unit)} target
        {change && h ? `, ${change} since ${h.since}` : ''}.{' '}</>}
      {bad.length ? `Action needed: ${bad.join(', ')}.` : 'All health items are on target or within their amber band.'}
    </p>
  );
}

/** "Simulated data" / "Live data", linked to the source: the sheet if there is one, the Home tab's sheet list if there are several. */
function DataBadge({ program }: { program: ProgramConfig }) {
  const label = program.program.data === 'simulated' ? 'Simulated data' : 'Live data';
  const real = program.sources.filter((s) => s.spreadsheetId !== SAMPLE_ID);
  if (real.length === 0) return <span className="badge">{label}</span>;
  if (real.length === 1) {
    return <a className="badge badge-link" href={sheetUrl(real[0].spreadsheetId)} target="_blank" rel="noopener noreferrer"
      title={`Open the source sheet: ${real[0].label}`}>{label}</a>;
  }
  return <a className="badge badge-link" href="/" title="See the source sheets on Program Home">{label}</a>;
}

interface Props { program: ProgramConfig; payload: SheetsPayload | null; refreshing: boolean; onRefresh: () => void }

export function Header({ program, payload, refreshing, onRefresh }: Props) {
  const refreshedAt = payload ? new Date(payload.fetchedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }) : null;
  return (
    <>
      <header className="head">
        <div>
          <h1 className="title">{program.program.name}</h1>
          {payload ? <Takeaway program={program} payload={payload} /> : <p className="sub">Reading the source sheets…</p>}
        </div>
        <div className="tools">
          {program.program.badge && <span className="badge">{program.program.badge}</span>}
          <DataBadge program={program} />
          <button className="btn" type="button" onClick={onRefresh} disabled={refreshing}>
            {refreshing ? 'Refreshing…' : 'Refresh data'}
          </button>
          {refreshedAt && <span className="note" aria-live="polite">Last refreshed {refreshedAt}</span>}
          <ThemeToggle />
        </div>
      </header>
      <nav className="tabs" aria-label="Dashboard sections">
        {tabsFor(program).map((t) => (
          <NavLink key={t.path} to={t.path} end className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>{t.label}</NavLink>
        ))}
      </nav>
    </>
  );
}
