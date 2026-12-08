// The one settings file: program.json at the repo root. Everything program-specific comes from it.
// Spreadsheet IDs are not secret; access is limited to the service account each sheet is shared with.
import raw from '../../program.json' with { type: 'json' };
import type { Row } from '../lib/rows.js';

export type DatasetId = string;
export type Direction = 'higher' | 'lower';
export type ColumnKind = 'text' | 'number' | 'pill' | 'dot';
export type StandardTab = 'home' | 'health' | 'roadmap' | 'risks';
export const STANDARD_TABS: StandardTab[] = ['home', 'health', 'roadmap', 'risks'];

export interface Theme {
  accent: string; accentDark: string; text: string; muted: string; line: string;
  panel: string; background: string; ok: string; warn: string; bad: string;
  /** Optional color for On track / In progress; the accent when not set. */
  progress?: string;
}
export const THEME_KEYS: (keyof Theme)[] = ['accent', 'accentDark', 'text', 'muted', 'line', 'panel', 'background', 'ok', 'warn', 'bad'];

/** dataset id → tab name in the spreadsheet */
export interface Source { label: string; spreadsheetId: string; tabs: Record<DatasetId, string> }
export interface TabColumn { key: string; label: string; kind?: ColumnKind }
export interface OptionalTab {
  id: string; label: string; layout: 'table' | 'summary' | 'trend'; dataset: DatasetId; intro?: string;
  columns?: TabColumn[];
  /** table and summary: a column whose "yes" rows are shaded */
  highlight?: string;
  /** summary: the column to count by, and the order of its values */
  groupBy?: string; order?: string[];
  /** trend: the numeric columns to draw, by month */
  series?: { key: string; label: string }[];
}
export interface ProgramConfig {
  program: { name: string; purpose: string; data: 'real' | 'simulated'; docs: { label: string; url: string }[]; badge?: string; statusNote?: string };
  theme: Theme;
  /** Optional dark-mode colors; any key left out is generated (see darkTheme in lib/contrast). */
  themeDark?: Partial<Theme>;
  sources: Source[];
  headline: { label: string; unit: string; direction: Direction; note?: string };
  tabs: { labels?: Partial<Record<StandardTab, string>>; optional: OptionalTab[] };
}

/** The sheet tabs every program has, with the columns each must have. */
export const STANDARD_DATASETS: Record<string, string[]> = {
  metric_monthly: ['month', 'value', 'target'],
  workstreams: ['workstream', 'owner', 'status', 'pct_complete'],
  health_items: ['item', 'owner', 'value', 'unit', 'target', 'direction', 'amber_band'],
  milestones: ['milestone', 'date', 'owner', 'status'],
  risks: ['rank', 'risk', 'likelihood', 'impact', 'mitigation', 'owner', 'status', 'top3'],
};

/** Placeholder spreadsheet id: the app serves sample/data.json instead of reading Google. */
export const SAMPLE_ID = 'SAMPLE';

const LAYOUTS = ['table', 'summary', 'trend'];
const KINDS = ['text', 'number', 'pill', 'dot'];
// oxlint-disable-next-line typescript/no-explicit-any
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isColor = (v: unknown) => typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v);

/** Checks program.json and returns every problem at once, each naming the field. */
export function validateProgram(input: unknown): { ok: true; program: ProgramConfig } | { ok: false; errors: string[] } {
  if (!isObj(input)) return { ok: false, errors: ['program.json must be an object'] };
  const errors: string[] = [];
  const need = (cond: boolean, msg: string) => { if (!cond) errors.push(msg); };

  const p = isObj(input.program) ? input.program : {};
  need(isObj(input.program), 'program is required');
  need(isText(p.name), 'program.name is required');
  need(isText(p.purpose), 'program.purpose is required');
  need(p.data === 'real' || p.data === 'simulated', 'program.data must be "real" or "simulated"');
  need(Array.isArray(p.docs) && p.docs.every((d: unknown) => isObj(d) && isText(d.label) && isText(d.url)),
    'program.docs must be a list of { label, url }');
  need(p.badge === undefined || isText(p.badge), 'program.badge must be text when given');
  need(p.statusNote === undefined || isText(p.statusNote), 'program.statusNote must be text when given');

  const theme = isObj(input.theme) ? input.theme : {};
  for (const k of THEME_KEYS) need(isColor(theme[k]), `theme.${k} must be a #RRGGBB color`);
  need(theme.progress === undefined || isColor(theme.progress), 'theme.progress must be a #RRGGBB color');
  if (input.themeDark !== undefined) {
    if (!isObj(input.themeDark)) errors.push('themeDark must be an object of theme colors');
    else for (const [k, v] of Object.entries(input.themeDark)) {
      if (![...THEME_KEYS, 'progress'].includes(k as keyof Theme)) errors.push(`themeDark.${k} is not a theme color`);
      else need(isColor(v), `themeDark.${k} must be a #RRGGBB color`);
    }
  }

  const sources: unknown[] = Array.isArray(input.sources) ? input.sources : [];
  need(sources.length > 0, 'sources must list at least one spreadsheet');
  const datasets = new Set<string>();
  sources.forEach((s, i) => {
    if (!isObj(s) || !isText(s.label) || !isText(s.spreadsheetId) || !isObj(s.tabs)) {
      errors.push(`sources[${i}] needs a label, spreadsheetId and tabs`);
      return;
    }
    for (const [id, tab] of Object.entries(s.tabs)) {
      need(isText(tab), `sources[${i}].tabs.${id} must be a tab name`);
      need(!datasets.has(id), `dataset '${id}' comes from more than one source`);
      datasets.add(id);
    }
  });
  for (const id of Object.keys(STANDARD_DATASETS)) need(datasets.has(id), `no source provides the standard dataset '${id}'`);
  const samples = sources.filter((s) => isObj(s) && s.spreadsheetId === SAMPLE_ID).length;
  need(samples === 0 || samples === sources.length, 'sources: use SAMPLE for every spreadsheet or for none');

  const h = isObj(input.headline) ? input.headline : {};
  need(isText(h.label), 'headline.label is required');
  need(typeof h.unit === 'string', 'headline.unit must be text (it can be empty)');
  need(h.direction === 'higher' || h.direction === 'lower', 'headline.direction must be "higher" or "lower"');

  const tabs = isObj(input.tabs) ? input.tabs : {};
  if (tabs.labels !== undefined) {
    if (!isObj(tabs.labels)) errors.push('tabs.labels must be an object');
    else for (const [k, v] of Object.entries(tabs.labels)) {
      need((STANDARD_TABS as string[]).includes(k), `tabs.labels.${k} is not a standard tab`);
      need(isText(v), `tabs.labels.${k} must be text`);
    }
  }
  const optional: unknown[] = Array.isArray(tabs.optional) ? tabs.optional : [];
  need(Array.isArray(tabs.optional), 'tabs.optional must be a list (it can be empty)');
  const ids = new Set<string>(STANDARD_TABS);
  optional.forEach((t, i) => {
    const at = `tabs.optional[${i}]`;
    if (!isObj(t)) { errors.push(`${at} must be an object`); return; }
    if (!isText(t.id) || !/^[a-z0-9-]+$/.test(t.id)) errors.push(`${at}.id must be lowercase letters, digits or dashes`);
    else if (ids.has(t.id)) errors.push(`${at}.id '${t.id}' is used twice`);
    else ids.add(t.id);
    need(isText(t.label), `${at}.label is required`);
    need(LAYOUTS.includes(t.layout), `${at}.layout must be "table", "summary" or "trend"`);
    need(isText(t.dataset) && datasets.has(t.dataset), `${at}.dataset must be a dataset listed in sources`);
    const cols = (list: unknown, name: string) => {
      if (!Array.isArray(list) || list.length === 0) { errors.push(`${at}.${name} must list at least one column`); return; }
      list.forEach((c, j) => {
        if (!isObj(c) || !isText(c.key) || !isText(c.label)) errors.push(`${at}.${name}[${j}] needs a key and label`);
        else need(c.kind === undefined || KINDS.includes(c.kind), `${at}.${name}[${j}].kind must be text, number, pill or dot`);
      });
    };
    if (t.layout === 'table' || t.layout === 'summary') cols(t.columns, 'columns');
    if (t.layout === 'summary') {
      need(isText(t.groupBy), `${at}.groupBy is required for a summary tab`);
      need(t.order === undefined || (Array.isArray(t.order) && t.order.every(isText)), `${at}.order must be a list of values`);
    }
    if (t.layout === 'trend') cols(t.series, 'series');
  });

  return errors.length ? { ok: false, errors } : { ok: true, program: input as unknown as ProgramConfig };
}

/** Checks that the columns program.json names exist in the data (used against sample/data.json). */
export function checkAgainstData(program: ProgramConfig, datasets: Record<DatasetId, Row[]>): string[] {
  const errors: string[] = [];
  const columnsOf = (id: string): Set<string> | null => {
    const rows = datasets[id];
    if (!rows || rows.length === 0) { errors.push(`dataset '${id}' has no rows to check`); return null; }
    return new Set(Object.keys(rows[0]));
  };
  for (const [id, required] of Object.entries(STANDARD_DATASETS)) {
    const have = columnsOf(id);
    if (have) for (const c of required) if (!have.has(c)) errors.push(`dataset '${id}' is missing column '${c}'`);
  }
  program.tabs.optional.forEach((t, i) => {
    const have = columnsOf(t.dataset);
    if (!have) return;
    const check = (key: string | undefined, where: string) => {
      if (key && !have.has(key)) errors.push(`tabs.optional[${i}].${where}: column '${key}' not found in dataset '${t.dataset}'`);
    };
    (t.columns ?? []).forEach((c, j) => check(c.key, `columns[${j}]`));
    (t.series ?? []).forEach((c, j) => check(c.key, `series[${j}]`));
    check(t.groupBy, 'groupBy');
    check(t.highlight, 'highlight');
  });
  return errors;
}

function load(): ProgramConfig {
  const result = validateProgram(raw);
  if (!result.ok) throw new Error(`program.json has problems:\n- ${result.errors.join('\n- ')}`);
  return result.program;
}

/** The validated program.json. A broken file stops the build and the tests with every problem listed. */
export const PROGRAM: ProgramConfig = load();
export const SOURCES: Source[] = PROGRAM.sources;
export const isSampleMode = (program: ProgramConfig = PROGRAM): boolean =>
  program.sources.every((s) => s.spreadsheetId === SAMPLE_ID);
export const sheetUrl = (spreadsheetId: string): string =>
  `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
