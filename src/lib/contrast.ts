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
    '--ok': theme.ok, '--warn': theme.warn, '--bad': theme.bad, '--prog': theme.progress ?? theme.accent,
  };
}

/** color-mix(in srgb, a share, b): a at `share` (0 to 1) over b, as #RRGGBB. */
export function mix(a: string, b: string, share: number): string {
  const c = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(c(a, i) * share + c(b, i) * (1 - share)).toString(16).padStart(2, '0').toUpperCase()).join('');
}

/** Colors the page draws that are mixed from the theme (see styles.css). */
const derived = (t: Theme) => ({
  white: '#FFFFFF',
  shadedRow: mix(t.accent, t.background, 0.08), // .table tr.top: accent 8% over the page background
  bannerBackground: mix(t.bad, t.panel, 0.07),  // .banner
  heroLabel: '#FFFFFF',                           // .hero .label/.note: solid white over the lighter end of the hero
});
type Key = Exclude<keyof Theme, 'progress'> | 'progress' | keyof ReturnType<typeof derived>;
const NAMES: Partial<Record<Key, string>> = { white: 'white text', shadedRow: 'shaded top rows', bannerBackground: 'the error banner', heroLabel: 'hero label' };

/** [text, background] pairs the page actually draws. */
export const CONTRAST_PAIRS: [Key, Key][] = [
  ['text', 'background'], ['text', 'panel'], ['muted', 'background'], ['muted', 'panel'],
  ['accent', 'panel'], ['accent', 'background'],
  ['ok', 'panel'], ['warn', 'panel'], ['bad', 'panel'],
  ['ok', 'background'], ['warn', 'background'], ['bad', 'background'],
  ['text', 'shadedRow'], ['muted', 'shadedRow'], ['ok', 'shadedRow'], ['warn', 'shadedRow'], ['bad', 'shadedRow'],
  ['bad', 'bannerBackground'],
  ['white', 'accent'], ['white', 'accentDark'], ['heroLabel', 'accent'],
  ['progress', 'panel'], ['progress', 'background'], ['progress', 'shadedRow'],
];

export function contrastProblems(theme: Theme): string[] {
  const all: Record<Key, string> = { ...theme, progress: theme.progress ?? theme.accent, ...derived(theme) };
  const name = (k: Key) => NAMES[k] ?? `theme.${k}`;
  return CONTRAST_PAIRS.flatMap(([fg, bg]) => {
    const ratio = contrastRatio(all[fg], all[bg]);
    return ratio >= 4.5 ? [] : [`${name(fg)} on ${name(bg)} is ${ratio.toFixed(1)}:1, needs 4.5:1`];
  });
}
