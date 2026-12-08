import { describe, expect, it } from 'vitest';
import { TEST_PROGRAM as PROGRAM } from '../test/fixture';
import { CONTRAST_PAIRS, contrastProblems, contrastRatio, mix, themeVars } from './contrast';

describe('contrastRatio', () => {
  it('matches the WCAG formula', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 2);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#FFFFFF', '#777777')).toBeCloseTo(4.48, 2);
  });
});

describe('the backgrounds the page really draws on', () => {
  it('checks status colors on the page background, where the tables sit', () => {
    const problems = contrastProblems({ ...PROGRAM.theme, warn: '#9A6A1A' });
    expect(contrastRatio('#9A6A1A', PROGRAM.theme.panel)).toBeGreaterThanOrEqual(4.5); // fine on cards…
    expect(problems).toContain(`theme.warn on theme.background is ${contrastRatio('#9A6A1A', PROGRAM.theme.background).toFixed(1)}:1, needs 4.5:1`);
  });
  it('checks text on the shaded top rows and the error banner', () => {
    const labels = CONTRAST_PAIRS.map(([fg, bg]) => `${fg}/${bg}`);
    expect(labels).toEqual(expect.arrayContaining(['text/shadedRow', 'muted/shadedRow', 'bad/bannerBackground']));
  });
  it('checks the hero card label, which is white at 88% over the accent', () => {
    expect(CONTRAST_PAIRS.map(([fg, bg]) => `${fg}/${bg}`)).toContain('heroLabel/accent');
    expect(contrastProblems({ ...PROGRAM.theme, accent: '#B8743A', accentDark: '#7E4214' }).some((p) => p.startsWith('hero label'))).toBe(true);
  });
  it('mixes colors the way CSS color-mix does in sRGB', () => {
    expect(mix('#FFFFFF', '#000000', 0.5)).toBe('#808080');
    expect(mix('#A3561A', '#F4F1EA', 0.08)).toBe('#EEE5D9');
  });
});

describe('progress color', () => {
  it('colors On track and In progress with theme.progress, or the accent when not set', () => {
    expect(themeVars({ ...PROGRAM.theme, progress: '#191919' })['--prog']).toBe('#191919');
    expect(themeVars(PROGRAM.theme)['--prog']).toBe(PROGRAM.theme.accent);
  });
  it('checks the progress color on cards, the page and shaded rows', () => {
    const problems = contrastProblems({ ...PROGRAM.theme, progress: '#BBBBBB' });
    for (const bg of ['theme.panel', 'theme.background', 'shaded top rows']) expect(problems.some((p) => p.startsWith(`theme.progress on ${bg}`))).toBe(true);
  });
  it('treats the hero label as solid white', () => {
    expect(contrastProblems({ ...PROGRAM.theme, accent: '#EB1700', accentDark: '#B81200', background: '#FFFFFF', panel: '#FFFFFF' })
      .filter((p) => p.startsWith('hero label'))).toEqual([]);
  });
});

describe('themeVars', () => {
  it('maps the theme to CSS variables', () => {
    const vars = themeVars(PROGRAM.theme);
    expect(vars['--accent']).toBe(PROGRAM.theme.accent);
    expect(vars['--accent-d']).toBe(PROGRAM.theme.accentDark);
    expect(vars['--bg']).toBe(PROGRAM.theme.background);
    expect(Object.keys(vars)).toHaveLength(11);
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
