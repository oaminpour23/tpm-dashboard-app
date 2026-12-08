import { describe, expect, it } from 'vitest';
import sample from '../../sample/data.json' with { type: 'json' };
import { parseValues } from './rows';
import { headlineLatest, healthItems, itemStatus, overallStatus, tone } from './status';

const rows = (id: keyof typeof sample.datasets) => parseValues(sample.datasets[id] as unknown[][]);

describe('itemStatus', () => {
  it('higher is better: on target, within the band, beyond it, blank', () => {
    expect(itemStatus(98, 98, 'higher', 2)).toBe('Healthy');
    expect(itemStatus(96.5, 98, 'higher', 2)).toBe('Watch');
    expect(itemStatus(95.9, 98, 'higher', 2)).toBe('Action needed');
    expect(itemStatus(NaN, 98, 'higher', 2)).toBe('No data');
  });
  it('lower is better: the band sits above the target', () => {
    expect(itemStatus(30, 30, 'lower', 10)).toBe('Healthy');
    expect(itemStatus(35, 30, 'lower', 10)).toBe('Watch');
    expect(itemStatus(45, 30, 'lower', 10)).toBe('Action needed');
  });
  it('treats a blank band as zero', () => {
    expect(itemStatus(97.9, 98, 'higher', NaN)).toBe('Action needed');
  });
  it('gives No data when the target is blank', () => {
    expect(itemStatus(50, NaN, 'higher', 2)).toBe('No data');
  });
});

describe('healthItems', () => {
  it('rates every item in the sample', () => {
    expect(healthItems(rows('health_items')).map((h) => [h.item, h.status])).toEqual([
      ['Migration success rate', 'Healthy'],
      ['Invoice accuracy', 'Watch'],
      ['Time to recover', 'Action needed'],
      ['Support tickets per 1,000 customers', 'Healthy'],
      ['Customer satisfaction', 'No data'],
    ]);
  });
  it('gives No data for an unknown direction', () => {
    const r = parseValues([['item', 'owner', 'value', 'unit', 'target', 'direction', 'amber_band'], ['X', 'A', '5', '', '4', 'up', '1']]);
    expect(healthItems(r)[0].status).toBe('No data');
  });
});

describe('headlineLatest', () => {
  it('gives the latest month and the change since three months earlier', () => {
    expect(headlineLatest(rows('metric_monthly'))).toEqual({ month: 'Oct', value: 55, target: 70, change: 17 });
  });
  it('uses the first month when there are fewer than four', () => {
    const r = parseValues([['month', 'value', 'target'], ['Jan', '10.25', '20'], ['Feb', '12.3', '20']]);
    expect(headlineLatest(r)).toEqual({ month: 'Feb', value: 12.3, target: 20, change: 2.1 });
  });
  it('is null with no rows', () => {
    expect(headlineLatest([])).toBeNull();
  });
});

describe('overallStatus', () => {
  it('is the worst status, ignoring No data', () => {
    expect(overallStatus(['Healthy', 'Watch', 'No data'])).toBe('Watch');
    expect(overallStatus(['Healthy', 'Action needed', 'Watch'])).toBe('Action needed');
    expect(overallStatus(['Healthy'])).toBe('Healthy');
  });
  it('is No data when nothing has data', () => {
    expect(overallStatus(['No data'])).toBe('No data');
    expect(overallStatus([])).toBe('No data');
  });
});

describe('tone', () => {
  it('maps statuses to colors', () => {
    for (const s of ['Healthy', 'Done', 'Complete', 'On target', 'Closed']) expect(tone(s)).toBe('ok');
    for (const s of ['Watch', 'At risk', 'Needs decision', 'Below target']) expect(tone(s)).toBe('warn');
    for (const s of ['Action needed', 'Blocked', 'Fail: totals differ']) expect(tone(s)).toBe('bad');
    for (const s of ['On track', 'In progress', 'Open']) expect(tone(s)).toBe('prog');
    for (const s of ['Not started', 'No data', '']) expect(tone(s)).toBe('muted');
  });
});
