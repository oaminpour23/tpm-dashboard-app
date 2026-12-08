import { describe, expect, it } from 'vitest';
import { TEST_PROGRAM as PROGRAM } from '../test/fixture';
import { CONTRAST_PAIRS, contrastProblems, contrastRatio, themeVars } from './contrast';

describe('contrastRatio', () => {
  it('matches the WCAG formula', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 2);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#FFFFFF', '#777777')).toBeCloseTo(4.48, 2);
  });
});

describe('themeVars', () => {
  it('maps the theme to CSS variables', () => {
    const vars = themeVars(PROGRAM.theme);
    expect(vars['--accent']).toBe(PROGRAM.theme.accent);
    expect(vars['--accent-d']).toBe(PROGRAM.theme.accentDark);
    expect(vars['--bg']).toBe(PROGRAM.theme.background);
    expect(Object.keys(vars)).toHaveLength(10);
  });
});

describe('contrastProblems', () => {
  it('passes the test palette', () => {
    expect(contrastProblems(PROGRAM.theme)).toEqual([]);
  });
  it('names a failing pair', () => {
    const problems = contrastProblems({ ...PROGRAM.theme, muted: '#9A958C' });
    expect(problems[0]).toMatch(/^theme\.muted on theme\.(background|panel) is \d+\.\d:1, needs 4\.5:1$/);
  });
  it('checks white text on the accent (buttons and the hero card)', () => {
    expect(CONTRAST_PAIRS).toContainEqual(['white', 'accent']);
    expect(contrastProblems({ ...PROGRAM.theme, accent: '#E3A55A' })).toContain(
      `white text on theme.accent is ${contrastRatio('#FFFFFF', '#E3A55A').toFixed(1)}:1, needs 4.5:1`);
  });
});
