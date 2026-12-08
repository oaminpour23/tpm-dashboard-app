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

/**
 * Both palettes as CSS variables: light-dark(light, dark), picked by the page's color-scheme.
 * --fill and --fill-d (hero card, buttons) keep the light accent in both modes, so white text on them stays checked.
 */
export function themeVars(light: Theme, dark: Theme): Record<string, string> {
  const both = (l: string, d: string) => `light-dark(${l}, ${d})`;
  return {
    '--accent': both(light.accent, dark.accent), '--accent-d': both(light.accentDark, dark.accentDark),
    '--fg': both(light.text, dark.text), '--muted': both(light.muted, dark.muted),
    '--line': both(light.line, dark.line), '--panel': both(light.panel, dark.panel), '--bg': both(light.background, dark.background),
    '--ok': both(light.ok, dark.ok), '--warn': both(light.warn, dark.warn), '--bad': both(light.bad, dark.bad),
    '--prog': both(light.progress ?? light.accent, dark.progress ?? dark.accent),
    '--fill': light.accent, '--fill-d': light.accentDark,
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

/** Text pairs drawn on the solid fills; in dark mode the fills keep the light accent, so these are checked in light only. */
const ON_FILL: Key[] = ['white', 'heroLabel'];

export function contrastProblems(theme: Theme, mode: 'light' | 'dark' = 'light'): string[] {
  const all: Record<Key, string> = { ...theme, progress: theme.progress ?? theme.accent, ...derived(theme) };
  const name = (k: Key) => NAMES[k] ?? `theme.${k}`;
  const prefix = mode === 'dark' ? 'dark mode: ' : '';
  return CONTRAST_PAIRS.filter(([fg]) => mode === 'light' || !ON_FILL.includes(fg)).flatMap(([fg, bg]) => {
    const ratio = contrastRatio(all[fg], all[bg]);
    return ratio >= 4.5 ? [] : [`${prefix}${name(fg)} on ${name(bg)} is ${ratio.toFixed(1)}:1, needs 4.5:1`];
  });
}

/** Dark surfaces and desaturated status colors (Material dark theme guidance), used unless themeDark overrides them. */
export const DARK_DEFAULTS = {
  background: '#121212', panel: '#1E1E1E', text: '#E8E8E8', muted: '#A8A8A8', line: '#3A3A3A',
  ok: '#7DCB8E', warn: '#E9B35F', bad: '#FF8A80',
} as const;

/** The color mixed with white in 5% steps until it reaches 4.5:1 on every background `bgs` gives for it. */
function lightenUntilReadable(color: string, bgs: (candidate: string) => string[]): string {
  for (let step = 0; step <= 20; step++) {
    const candidate = mix('#FFFFFF', color, step / 20);
    if (bgs(candidate).every((bg) => contrastRatio(candidate, bg) >= 4.5)) return candidate;
  }
  return '#FFFFFF';
}

/** The dark palette: defaults, the accent and progress lightened until readable, then any themeDark overrides. */
export function darkTheme(light: Theme, override: Partial<Theme> = {}): Theme {
  const surfaces = { ...DARK_DEFAULTS, ...override };
  const bg = surfaces.background, panel = surfaces.panel;
  const accent = override.accent ?? lightenUntilReadable(light.accent, (c) => [panel, bg, mix(c, bg, 0.08)]);
  const shaded = mix(accent, bg, 0.08);
  const progress = override.progress ?? (light.progress ? lightenUntilReadable(light.progress, () => [panel, bg, shaded]) : undefined);
  const theme: Theme = { ...surfaces, accent, accentDark: override.accentDark ?? light.accentDark };
  return progress ? { ...theme, progress } : theme;
}

/** Every contrast problem in both modes: light first, then dark ones prefixed "dark mode: ". */
export function paletteProblems(program: { theme: Theme; themeDark?: Partial<Theme> }): string[] {
  return [...contrastProblems(program.theme), ...contrastProblems(darkTheme(program.theme, program.themeDark), 'dark')];
}
