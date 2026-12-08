import { describe, expect, it } from 'vitest';
import { TEST_PROGRAM as PROGRAM, TEST_PROGRAM_RAW as raw, testDatasets as sampleRows } from '../test/fixture';
import { checkAgainstData, validateProgram, type ProgramConfig } from './program';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const errorsOf = (edit: (p: any) => void) => {
  const p = clone(raw);
  edit(p);
  const r = validateProgram(p);
  return r.ok ? [] : r.errors;
};

describe('validateProgram', () => {
  it('accepts the test program', () => {
    expect(validateProgram(raw)).toEqual({ ok: true, program: raw });
    expect(PROGRAM.program.name).toBe('Project Lighthouse (sample)');
  });
  it('requires a program name', () => {
    expect(errorsOf((p) => { delete p.program.name; })).toContain('program.name is required');
  });
  it('requires a source for every standard dataset', () => {
    expect(errorsOf((p) => { for (const s of p.sources) delete s.tabs.risks; }))
      .toContain("no source provides the standard dataset 'risks'");
  });
  it('only allows real or simulated data', () => {
    expect(errorsOf((p) => { p.program.data = 'maybe'; })).toContain('program.data must be "real" or "simulated"');
  });
  it('only allows the known optional layouts', () => {
    expect(errorsOf((p) => { p.tabs.optional[0].layout = 'pie'; }))
      .toContain('tabs.optional[0].layout must be "table", "summary" or "trend"');
  });
  it('rejects duplicate optional tab ids and ids that clash with standard tabs', () => {
    expect(errorsOf((p) => { p.tabs.optional[1].id = p.tabs.optional[0].id; }))
      .toContain(`tabs.optional[1].id '${raw.tabs.optional[0].id}' is used twice`);
    expect(errorsOf((p) => { p.tabs.optional[0].id = 'health'; }))
      .toContain("tabs.optional[0].id 'health' is used twice");
  });
  it('requires #RRGGBB theme colors', () => {
    expect(errorsOf((p) => { p.theme.accent = 'orange'; })).toContain('theme.accent must be a #RRGGBB color');
    expect(errorsOf((p) => { delete p.theme.bad; })).toContain('theme.bad must be a #RRGGBB color');
  });
  it('accepts an optional progress color and badge, and checks them', () => {
    expect(errorsOf((p) => { p.theme.progress = '#191919'; p.program.badge = 'Interview case'; })).toEqual([]);
    expect(errorsOf((p) => { p.theme.progress = 'grey'; })).toContain('theme.progress must be a #RRGGBB color');
    expect(errorsOf((p) => { p.program.badge = ''; })).toContain('program.badge must be text when given');
  });
  it('accepts an optional themeDark with some colors, and checks it', () => {
    expect(errorsOf((p) => { p.themeDark = { accent: '#FF7A6B' }; })).toEqual([]);
    expect(errorsOf((p) => { p.themeDark = { accent: 'pink' }; })).toContain('themeDark.accent must be a #RRGGBB color');
    expect(errorsOf((p) => { p.themeDark = { glow: '#FFFFFF' }; })).toContain('themeDark.glow is not a theme color');
    expect(errorsOf((p) => { p.themeDark = 'dark'; })).toContain('themeDark must be an object of theme colors');
  });
  it('accepts an optional statusNote and checks it is text', () => {
    expect(errorsOf((p) => { p.program.statusNote = 'Decision needed Monday.'; })).toEqual([]);
    expect(errorsOf((p) => { p.program.statusNote = ''; })).toContain('program.statusNote must be text when given');
  });
  it('requires the headline direction to be higher or lower', () => {
    expect(errorsOf((p) => { p.headline.direction = 'up'; })).toContain('headline.direction must be "higher" or "lower"');
  });
  it('rejects a mix of SAMPLE and real spreadsheet ids', () => {
    expect(errorsOf((p) => { p.sources[0].spreadsheetId = '1abcREAL'; }))
      .toContain('sources: use SAMPLE for every spreadsheet or for none');
  });
  it('reports every problem at once, not just the first', () => {
    expect(errorsOf((p) => { delete p.program.name; p.theme.accent = 'x'; }).length).toBe(2);
  });
  it('rejects something that is not an object', () => {
    expect(validateProgram(null)).toEqual({ ok: false, errors: ['program.json must be an object'] });
  });
});

describe('checkAgainstData', () => {
  it('finds nothing wrong with the sample data', () => {
    expect(checkAgainstData(PROGRAM, sampleRows())).toEqual([]);
  });
  it('names an optional tab column the sheet lacks', () => {
    const p: ProgramConfig = clone(PROGRAM);
    p.tabs.optional[0].columns![1].key = 'nickname';
    expect(checkAgainstData(p, sampleRows()))
      .toEqual([`tabs.optional[0].columns[1]: column 'nickname' not found in dataset '${p.tabs.optional[0].dataset}'`]);
  });
  it('names a standard dataset missing a required column', () => {
    const rows = sampleRows();
    rows.milestones = rows.milestones.map(({ date: _date, ...r }) => r);
    expect(checkAgainstData(PROGRAM, rows)).toEqual(["dataset 'milestones' is missing column 'date'"]);
  });
  it('names a dataset with no rows', () => {
    const rows = sampleRows();
    rows.risks = [];
    expect(checkAgainstData(PROGRAM, rows)).toEqual(["dataset 'risks' has no rows to check"]);
  });
});
