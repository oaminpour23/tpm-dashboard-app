import { describe, expect, it } from 'vitest';
import { changePhrase, fmt, signedPts } from './format';

describe('fmt', () => {
  it('shows numbers with up to three decimals and thousands separators', () => {
    expect(fmt(99.993)).toBe('99.993');
    expect(fmt(98.54)).toBe('98.54');
    expect(fmt(4200)).toBe('4,200');
  });
  it('shows a dash for missing numbers and passes text through', () => {
    expect(fmt(NaN)).toBe('—');
    expect(fmt('Sev 2')).toBe('Sev 2');
    expect(fmt('')).toBe('');
  });
});

describe('signedPts', () => {
  it('signs a change in points', () => {
    expect(signedPts(6)).toBe('+6 pts');
    expect(signedPts(-2)).toBe('−2 pts');
    expect(signedPts(0)).toBe('0 pts');
  });
});

describe('missing north star change (blank latest cell)', () => {
  it('shows a dash instead of 0 pts', () => {
    expect(signedPts(NaN)).toBe('—');
  });
  it('gives no up/down phrase', () => {
    expect(changePhrase(NaN)).toBeNull();
  });
  it('phrases real changes', () => {
    expect(changePhrase(6)).toBe('up 6 points');
    expect(changePhrase(-2.5)).toBe('down 2.5 points');
    expect(changePhrase(0)).toBe('unchanged');
  });
});
