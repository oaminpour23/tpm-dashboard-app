import { describe, expect, it } from 'vitest';
import { num, parseValues } from './rows';

describe('parseValues', () => {
  it('uses the first row as column names, drops blank rows, fills missing trailing cells', () => {
    expect(parseValues([['a', 'b'], ['1', 'x'], ['', ''], ['2.5']])).toEqual([{ a: 1, b: 'x' }, { a: 2.5, b: '' }]);
  });

  it('turns numeric text into numbers and leaves other text alone', () => {
    expect(parseValues([['v'], ['-3'], ['99.993'], ['Jan (next year)'], ['Q3 2027']]))
      .toEqual([{ v: -3 }, { v: 99.993 }, { v: 'Jan (next year)' }, { v: 'Q3 2027' }]);
  });

  it('reads numbers formatted with thousands commas, as Google Sheets returns them', () => {
    expect(parseValues([['v'], ['2,400'], ['-1,234.5'], ['1,2'], ['12,3456']]))
      .toEqual([{ v: 2400 }, { v: -1234.5 }, { v: '1,2' }, { v: '12,3456' }]);
  });

  it('reads percent and currency cells as plain numbers (the unit lives in its own column)', () => {
    expect(parseValues([['v'], ['95%'], ['98.9 %'], ['$1,200'], ['-$40.5'], ['€3,000'], ['£12'], ['%'], ['$']]))
      .toEqual([{ v: 95 }, { v: 98.9 }, { v: 1200 }, { v: -40.5 }, { v: 3000 }, { v: 12 }, { v: '%' }, { v: '$' }]);
  });

  it('returns no rows for a missing or empty tab', () => {
    expect(parseValues(undefined)).toEqual([]);
    expect(parseValues([])).toEqual([]);
    expect(parseValues([['only', 'header']])).toEqual([]);
  });
});

describe('num', () => {
  it('reads numbers and numeric text, and gives NaN for blanks and other text', () => {
    expect(num(98.9)).toBe(98.9);
    expect(num('98.9')).toBe(98.9);
    expect(num('')).toBeNaN();
    expect(num(undefined)).toBeNaN();
    expect(num('n/a')).toBeNaN();
    expect(num('3,100')).toBe(3100);
    expect(num('95%')).toBe(95);
  });
});
