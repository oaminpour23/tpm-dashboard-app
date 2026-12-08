import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Header } from '../components/Header';
import type { ProgramConfig } from '../config/program';
import { TEST_PROGRAM as PROGRAM, testPayload } from '../test/fixture';
import type { SheetsPayload } from '../data/types';
import { Health } from './Health';
import { Home } from './Home';
import { Risks } from './Risks';
import { Roadmap } from './Roadmap';
import { OptionalTabPage } from './OptionalTab';
import { tabsFor } from './tabs';

const payload = testPayload();
const empty: SheetsPayload = { fetchedAt: payload.fetchedAt, datasets: {} };
const render = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const withProgram = (edit: (p: ProgramConfig) => void) => { const p = structuredClone(PROGRAM); edit(p); return p; };

describe('tabsFor', () => {
  it('lists the four standard tabs, then the optional ones', () => {
    expect(tabsFor(PROGRAM).map((t) => [t.id, t.path, t.label])).toEqual([
      ['home', '/', 'Program Home'], ['health', '/health', 'Health'], ['roadmap', '/roadmap', 'Roadmap'],
      ['risks', '/risks', 'Risks'], ['vendors', '/vendors', 'Vendors'], ['cutover', '/cutover', 'Cutover'],
    ]);
  });
  it('lets program.json rename a standard tab', () => {
    const p = withProgram((x) => { x.tabs.labels = { health: 'Health & Metrics' }; });
    expect(tabsFor(p).map((t) => t.label).slice(0, 2)).toEqual(['Program Home', 'Health & Metrics']);
  });
});

describe('Home', () => {
  const html = render(<Home payload={payload} program={PROGRAM} />);
  it('explains the overall status with the default line, or the program\'s statusNote', () => {
    expect(text(html)).toContain('The worst status among the health items.');
    const p = withProgram((x) => { x.program.statusNote = 'Shift the Q1 target by 4 weeks.'; });
    const custom = text(render(<Home payload={payload} program={p} />));
    expect(custom).toContain('Shift the Q1 target by 4 weeks.');
    expect(custom).not.toContain('The worst status among the health items.');
  });
  it('shows the headline against its target and the overall status', () => {
    expect(text(html)).toContain('Customers on the new platform');
    expect(text(html)).toContain('55%');
    expect(text(html)).toContain('target 70%');
    expect(html).toMatch(/Overall status[\s\S]*?pill tone-bad[^>]*>Action needed/);
  });
  it('shows one card per workstream, the source sheets and the documents', () => {
    for (const w of ['Billing engine', 'Customer migration', 'Data and reporting', 'Support readiness']) expect(html).toContain(w);
    for (const s of ['Program tracker', 'Metrics', 'Migration tracker']) expect(html).toContain(s);
    expect(html).toContain('href="https://example.com/program-hub"');
    expect(html).toContain('href="https://example.com/kickoff-deck"');
  });
  it('does not link sample sheets to Google', () => {
    expect(html).not.toContain('docs.google.com');
  });
  it('links real sheets to Google', () => {
    const p = withProgram((x) => { x.sources = x.sources.map((s, i) => ({ ...s, spreadsheetId: `real-${i}` })); });
    expect(render(<Home payload={payload} program={p} />)).toContain('href="https://docs.google.com/spreadsheets/d/real-0/edit"');
  });
});

describe('Health', () => {
  const html = render(<Health payload={payload} program={PROGRAM} />);
  it('rates each health item', () => {
    expect(html).toMatch(/Invoice accuracy[\s\S]*?tone-warn[\s\S]*?Watch/);
    expect(html).toMatch(/Time to recover[\s\S]*?tone-bad[\s\S]*?Action needed/);
    expect(html).toMatch(/Customer satisfaction[\s\S]*?tone-muted[\s\S]*?No data/);
  });
  it('labels the trend chart', () => {
    expect(html).toContain('aria-label="Customers on the new platform over time against target, Mar to Oct"');
  });
});

describe('Roadmap and Risks', () => {
  it('lists every milestone with its date and status', () => {
    const html = render(<Roadmap payload={payload} program={PROGRAM} />);
    expect(html).toMatch(/Half of customers moved[\s\S]*?Nov 2026[\s\S]*?pill tone-warn[^>]*>At risk/);
    expect((html.match(/<tr/g) ?? []).length).toBe(7);
  });
  it('shades exactly the top three risks', () => {
    const html = render(<Risks payload={payload} program={PROGRAM} />);
    expect((html.match(/<tr class="top"/g) ?? []).length).toBe(3);
  });
});

describe('Header', () => {
  it('shows the program name, the data label and what needs action', () => {
    const html = text(render(<Header program={PROGRAM} payload={payload} refreshing={false} onRefresh={() => {}} />));
    expect(html).toContain('Project Lighthouse (sample)');
    expect(html).toContain('Simulated data');
    expect(html).toContain('Action needed: Time to recover.');
  });
  it('names the earlier row the headline change is measured from, not a fixed period', () => {
    const html = text(render(<Header program={PROGRAM} payload={payload} refreshing={false} onRefresh={() => {}} />));
    expect(html).toContain('since Jul.');
    expect(html).not.toContain('three months');
  });
  it('has a dark mode toggle', () => {
    const html = render(<Header program={PROGRAM} payload={payload} refreshing={false} onRefresh={() => {}} />);
    expect(html).toContain('aria-label="Switch to dark mode"');
  });
  it('shows the optional badge beside the data label', () => {
    const p = withProgram((x) => { x.program.badge = 'Interview case'; });
    expect(text(render(<Header program={p} payload={payload} refreshing={false} onRefresh={() => {}} />))).toContain('Interview case');
  });
  it('links the data badge to the sheet when there is one spreadsheet', () => {
    const p = withProgram((x) => { x.sources = [{ ...x.sources[0], spreadsheetId: '1abcREAL', tabs: Object.assign({}, ...x.sources.map((s: { tabs: object }) => s.tabs)) }]; });
    const html = render(<Header program={p} payload={payload} refreshing={false} onRefresh={() => {}} />);
    expect(html).toMatch(/<a class="badge badge-link" href="https:\/\/docs\.google\.com\/spreadsheets\/d\/1abcREAL\/edit"[^>]*target="_blank"[^>]*>Simulated data<\/a>/);
  });
  it('links the data badge to the Home tab when there are several spreadsheets', () => {
    const p = withProgram((x) => { x.sources.forEach((s: { spreadsheetId: string }, i: number) => { s.spreadsheetId = `1REAL${i}`; }); });
    const html = render(<Header program={p} payload={payload} refreshing={false} onRefresh={() => {}} />);
    expect(html).toMatch(/<a class="badge badge-link" href="\/"[^>]*>Simulated data<\/a>/);
  });
  it('leaves the data badge as plain text in sample mode', () => {
    const html = render(<Header program={PROGRAM} payload={payload} refreshing={false} onRefresh={() => {}} />);
    expect(html).toContain('<span class="badge">Simulated data</span>');
  });
  it('says Live data for a real program', () => {
    const p = withProgram((x) => { x.program.data = 'real'; });
    expect(text(render(<Header program={p} payload={payload} refreshing={false} onRefresh={() => {}} />))).toContain('Live data');
  });
});

describe('empty sheets', () => {
  it('every standard tab renders with no rows', () => {
    for (const Page of [Home, Health, Roadmap, Risks]) {
      expect(() => render(<Page payload={empty} program={PROGRAM} />)).not.toThrow();
    }
    expect(render(<Roadmap payload={empty} program={PROGRAM} />)).toContain('No rows in this sheet yet.');
    expect(text(render(<Header program={PROGRAM} payload={empty} refreshing={false} onRefresh={() => {}} />))).toContain('Project Lighthouse');
  });
});

describe('optional tabs', () => {
  const [vendors, cutover] = PROGRAM.tabs.optional;
  it('table: shows the chosen columns in order, pills, and shades flagged rows', () => {
    const html = render(<OptionalTabPage payload={payload} tab={vendors} />);
    const headers = [...html.matchAll(/<th[^>]*>(?:<button[^>]*>)?([^<]+)/g)].map((m) => m[1]);
    expect(headers).toEqual(['Vendor', 'Owner', 'What they provide', 'Renewal', 'Status']);
    expect(html).toMatch(/Example Payments Co\.[\s\S]*?pill tone-warn[^>]*>At risk/);
    expect((html.match(/<tr class="top"/g) ?? []).length).toBe(1);
    expect(html).toContain(vendors.intro);
  });
  it('summary: one count card per stage in order, including zero, then the table', () => {
    const html = render(<OptionalTabPage payload={payload} tab={cutover} />);
    const cards = [...html.matchAll(/<p class="label">([^<]+)<\/p><div class="big">(\d+)<\/div>/g)].map((m) => [m[1], m[2]]);
    expect(cards).toEqual([['Not started', '1'], ['In progress', '2'], ['Done', '2']]);
    const zero = render(<OptionalTabPage payload={payload} tab={{ ...cutover, order: ['Paused', ...cutover.order!] }} />);
    expect(zero).toContain('<p class="label">Paused</p><div class="big">0</div>');
    expect(html).toContain('<td class="num">2,400</td>');
  });
  it('summary: values missing from order still get a card, after the ordered ones', () => {
    const html = render(<OptionalTabPage payload={payload} tab={{ ...cutover, order: ['Done'] }} />);
    const labels = [...html.matchAll(/<p class="label">([^<]+)<\/p><div class="big">/g)].map((m) => m[1]);
    expect(labels).toEqual(['Done', 'In progress', 'Not started']);
  });
  it('trend: draws one line per series', () => {
    const html = render(<OptionalTabPage payload={payload} tab={{ id: 'growth', label: 'Growth', layout: 'trend', dataset: 'metric_monthly',
      series: [{ key: 'value', label: 'Customers moved' }, { key: 'target', label: 'Goal' }] }} />);
    expect(html).toContain('aria-label="Growth: Customers moved, Goal over time, Mar to Oct"');
  });
  it('shows an empty state when the dataset has no rows', () => {
    expect(render(<OptionalTabPage payload={empty} tab={vendors} />)).toContain('No rows in this sheet yet.');
    expect(render(<OptionalTabPage payload={empty} tab={cutover} />)).toContain('No rows in this sheet yet.');
  });
});
