// The palette in program.json becomes CSS variables; every text pair must pass WCAG AA (4.5:1).
import type { Theme } from '../config/program.js';

const channel = (hex: string, i: number) => {
  const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function themeVars(theme: Theme): Record<string, string> {
  return {
    '--accent': theme.accent, '--accent-d': theme.accentDark, '--fg': theme.text, '--muted': theme.muted,
    '--line': theme.line, '--panel': theme.panel, '--bg': theme.background,
    '--ok': theme.ok, '--warn': theme.warn, '--bad': theme.bad,
  };
}

type Key = keyof Theme | 'white';
/** [text, background] pairs the page actually draws. */
export const CONTRAST_PAIRS: [Key, Key][] = [
  ['text', 'background'], ['text', 'panel'], ['muted', 'background'], ['muted', 'panel'],
  ['accent', 'panel'], ['accent', 'background'], ['ok', 'panel'], ['warn', 'panel'], ['bad', 'panel'],
  ['white', 'accent'], ['white', 'accentDark'],
];

export function contrastProblems(theme: Theme): string[] {
  const color = (k: Key) => (k === 'white' ? '#FFFFFF' : theme[k]);
  const name = (k: Key) => (k === 'white' ? 'white text' : `theme.${k}`);
  return CONTRAST_PAIRS.flatMap(([fg, bg]) => {
    const ratio = contrastRatio(color(fg), color(bg));
    return ratio >= 4.5 ? [] : [`${name(fg)} on ${name(bg)} is ${ratio.toFixed(1)}:1, needs 4.5:1`];
  });
}
