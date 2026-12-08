import { NavLink } from 'react-router-dom';
import type { ProgramConfig } from '../config/program';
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
          <span className="badge">{program.program.data === 'simulated' ? 'Simulated data' : 'Live data'}</span>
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
