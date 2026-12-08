import { describe, expect, it } from 'vitest';
import { nextSort, sortRows } from './sort';

const rows = [
  { flow: 'a', stage: 'Shadow', owner: 'Workstream 2' },
  { flow: 'b', stage: 'Cut over', owner: 'Workstream 1' },
  { flow: 'c', stage: 'Legacy', owner: 'Workstream 2' },
  { flow: 'd', stage: 'Parity passed', owner: 'Workstream 1' },
];
const flows = (rs: typeof rows) => rs.map((r) => r.flow).join('');
const STAGES = ['Legacy', 'Shadow', 'Parity passed', 'Cut over'];

describe('sortRows', () => {
  it('keeps the sheet order when nothing is sorted', () => {
    expect(flows(sortRows(rows, null))).toBe('abcd');
  });
  it('sorts text A to Z and Z to A, keeping ties in sheet order', () => {
    expect(flows(sortRows(rows, { key: 'owner', dir: 'asc' }))).toBe('bdac');
    expect(flows(sortRows(rows, { key: 'owner', dir: 'desc' }))).toBe('acbd');
  });
  it('sorts stages in pipeline order, not alphabetically', () => {
    expect(flows(sortRows(rows, { key: 'stage', dir: 'asc' }, STAGES))).toBe('cadb');
    expect(flows(sortRows(rows, { key: 'stage', dir: 'desc' }, STAGES))).toBe('bdac');
  });
  it('puts values missing from the order last', () => {
    const withOdd = [...rows, { flow: 'e', stage: 'Paused', owner: '' }];
    expect(flows(sortRows(withOdd, { key: 'stage', dir: 'asc' }, STAGES))).toBe('cadbe');
  });
  it('does not change the rows it was given', () => {
    sortRows(rows, { key: 'owner', dir: 'asc' });
    expect(flows(rows)).toBe('abcd');
  });
});

describe('nextSort', () => {
  it('cycles a column through ascending, descending, then off', () => {
    const asc = nextSort(null, 'stage');
    expect(asc).toEqual({ key: 'stage', dir: 'asc' });
    const desc = nextSort(asc, 'stage');
    expect(desc).toEqual({ key: 'stage', dir: 'desc' });
    expect(nextSort(desc, 'stage')).toBeNull();
  });
  it('starts ascending when switching to another column', () => {
    expect(nextSort({ key: 'stage', dir: 'desc' }, 'owner')).toEqual({ key: 'owner', dir: 'asc' });
  });
});
