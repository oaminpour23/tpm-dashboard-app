import { describe, expect, it } from 'vitest';
import { TEST_PROGRAM as PROGRAM } from '../test/fixture';
import { CONTRAST_PAIRS, contrastProblems, contrastRatio, darkTheme, DARK_DEFAULTS, mix, paletteProblems, themeVars } from './contrast';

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
    const withProg = { ...PROGRAM.theme, progress: '#191919' };
    expect(themeVars(withProg, darkTheme(withProg))['--prog']).toBe(`light-dark(#191919, ${darkTheme(withProg).progress})`);
    expect(themeVars(PROGRAM.theme, darkTheme(PROGRAM.theme))['--prog']).toBe(`light-dark(${PROGRAM.theme.accent}, ${darkTheme(PROGRAM.theme).accent})`);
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
  it('maps both palettes to light-dark() CSS variables, plus fills that keep the light accent', () => {
    const dark = darkTheme(PROGRAM.theme);
    const vars = themeVars(PROGRAM.theme, dark);
    expect(vars['--accent']).toBe(`light-dark(${PROGRAM.theme.accent}, ${dark.accent})`);
    expect(vars['--bg']).toBe(`light-dark(${PROGRAM.theme.background}, #121212)`);
    expect(vars['--fill']).toBe(PROGRAM.theme.accent);
    expect(vars['--fill-d']).toBe(PROGRAM.theme.accentDark);
    expect(Object.keys(vars)).toHaveLength(13);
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

const DOORDASH = { accent: '#EB1700', accentDark: '#B81200', text: '#191919', muted: '#5C5C5C', line: '#E6E6E6',
  panel: '#FFFFFF', background: '#FFFFFF', ok: '#1F7A3A', warn: '#8A5200', bad: '#A3001B', progress: '#191919' };

describe('darkTheme', () => {
  it('uses grey surfaces and lightens the accent until it is readable', () => {
    const d = darkTheme(DOORDASH);
    expect(d.background).toBe('#121212');
    expect(d.panel).toBe('#1E1E1E');
    expect(d.accent).toBe('#F05140');
    expect(d.accentDark).toBe('#B81200');
  });
  it('lightens a near-black progress color', () => {
    expect(darkTheme(DOORDASH).progress).toBe('#8C8C8C');
  });
  it('leaves progress unset when the light theme has none', () => {
    expect(darkTheme(PROGRAM.theme).progress).toBeUndefined();
  });
  it('lets themeDark override any color', () => {
    expect(darkTheme(DOORDASH, { accent: '#FF7A6B', panel: '#202020' })).toMatchObject({ accent: '#FF7A6B', panel: '#202020' });
  });
  it('defaults pass contrast for the template and DoorDash palettes', () => {
    expect(contrastProblems(darkTheme(PROGRAM.theme), 'dark')).toEqual([]);
    expect(contrastProblems(darkTheme(DOORDASH), 'dark')).toEqual([]);
    expect(DARK_DEFAULTS.background).toBe('#121212');
  });
});

describe('dark mode contrast', () => {
  it('skips white-on-fill pairs, which keep the light accent', () => {
    const d = { ...darkTheme(DOORDASH), accent: '#FFB3A8' }; // white on this would fail
    expect(contrastProblems(d, 'dark').some((p) => p.includes('white') || p.includes('hero'))).toBe(false);
  });
  it('names dark problems with a prefix', () => {
    const problems = paletteProblems({ theme: DOORDASH, themeDark: { muted: '#444444' } });
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.every((p) => p.startsWith('dark mode: theme.muted'))).toBe(true);
  });
  it('reports light problems without a prefix', () => {
    expect(paletteProblems({ theme: { ...DOORDASH, muted: '#BBBBBB' } })[0]).toMatch(/^theme\.muted/);
  });
});
