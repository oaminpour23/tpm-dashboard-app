# Dark mode: design

**Intent.** Every dashboard made from the template gets a light/dark option that readers can toggle in the header. Dark colors should make sense for the brand with no extra work per program. Omid asked for the standard approach used across the web.

**Goals:** follow the reader's system setting by default; a header toggle that overrides it and is remembered; readable dark colors for every program; both palettes checked for 4.5:1 contrast.
**Non-goals:** more than two themes; a three-state light/dark/system control; dark versions of charts beyond what CSS variables already give.
**Anti-goals:** a flash of the wrong mode on load; brand fills (hero card, Refresh button) losing the brand color; any dark text pair below 4.5:1.

## Approaches
- **A. Hand-picked dark palette per program.** Full control, but every program needs ten more colors.
- **B. Generated dark palette.** No work per program, but saturated brand colors can come out muddy or unreadable.
- **Chosen: B with an override, following the standard.** The template ships Material-style dark defaults (grey surfaces, desaturated status colors). The accent and progress colors are lightened toward white until they pass 4.5:1. An optional `themeDark` block in `program.json` overrides any key. Omid approved this on 2026-12-08.

## Standard pieces (sources: MDN light-dark(), web.dev prefers-color-scheme and theme switch, CSS-Tricks dark mode guide, Material dark theme)
- `:root { color-scheme: light dark }`, plus `<meta name="color-scheme" content="light dark">`.
- Each theme variable is `light-dark(<light>, <dark>)`. The toggle sets `data-theme="light|dark"` on `<html>`, which sets `color-scheme`, and every color follows.
- A small blocking script in `index.html` applies the saved choice (`localStorage` key `tpm-dashboard-theme`) before first paint.
- A two-state toggle button in the header. With no saved choice it follows the system setting, including live changes.

## Colors
- Dark defaults: background `#121212`, panel `#1E1E1E`, text `#E8E8E8`, muted `#A8A8A8`, line `#3A3A3A`, ok `#7DCB8E`, warn `#E9B35F`, bad `#FF8A80`.
- Dark accent and progress: the light color mixed with white in 5% steps until it reaches 4.5:1 on the panel, the background and the shaded rows. For example, `#EB1700` becomes `#F05140`.
- Solid fills (hero card, Refresh button) use `--fill` and `--fill-d`, which are the light accent and accentDark in both modes, so white text stays checked.
- Contrast: light pairs as today, plus dark pairs except white-on-fill (unchanged from light), reported as "dark mode: ...". The same rule goes in `check_palette.py`.

## Left to the builder
Toggle wording and icon, focus style, file layout.
