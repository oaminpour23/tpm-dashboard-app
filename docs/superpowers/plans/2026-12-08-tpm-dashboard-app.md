# Omid's TPM Dashboard App and program-dashboard skill: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public GitHub template repo, `oaminpour23/tpm-dashboard-app`, that renders any program's dashboard from one `program.json`, plus a skill in `~/.claude/skills/program-dashboard/` that turns a new program into a live Vercel dashboard built from that template.

**Architecture:** Start from the generic pieces of `datain-dashboard` (Sheets reader, Vercel function, data hook, table/pill/chart components, reload guard). Replace every DataIn-specific file with code driven by `program.json`: sources, headline metric, four standard tabs (Home, Health, Roadmap, Risks), optional tabs in three layouts (table, summary, trend), and a palette mapped to CSS variables. A fictional sample program and sample data ship in the repo so it runs, tests and previews with no Google key.

**Tech Stack:** Vite, React 19, TypeScript, react-router-dom, recharts, google-auth-library, Vitest, oxlint. Vercel Hobby. No new dependencies (render tests use `react-dom/server`).

**Spec:** `docs/superpowers/specs/2026-12-08-tpm-dashboard-design.md` (in this repo).

## Global Constraints

- The Google service account key never appears in the repo, browser, chat, or any file Claude reads. It lives only in Vercel settings and git-ignored `.env.local`. Never read `.env.local` or key files.
- No billing, paid tiers or credit cards anywhere.
- No DataIn or employer content in the template (names, business units, metrics, sheet IDs, links). Check with a grep for the earlier program's names outside `docs/`; it must return nothing.
- Simulated data is labeled on the page ("Simulated data"); real data shows "Live data".
- Blank or non-numeric cells are "No data", never zero.
- Every palette text pair passes WCAG contrast 4.5:1.
- Repo lives at `~/Desktop/oaminpour23-github/tpm-dashboard-app/`; keep `scripts/nosync.mjs` (iCloud).
- Ask Omid before: creating the GitHub repo, pushing, merging, creating or sharing sheets, marking the repo as a template.
- Default palette until Omid sends his: Graphite and amber (accent `#A3561A`, text `#1D1C1A`, background `#F4F1EA`, panel `#FBFAF6`, line `#DDD6C8`, muted `#4A4640`).

## Review Focus

1. A `program.json` with a typo (missing standard dataset, optional tab naming a column the sheet lacks): expect a clear error naming the field, not a blank page.
2. A sheet with blank rows, blank cells or text in a number column: expect "No data" in that cell's status, and the rest of the page still renders.
3. A "lower is better" health item (for example time to recover): expect the amber band to apply above the target, not below.
4. A dataset with zero rows (new program, sheet only has headers): every tab renders an empty state, no crash.
5. A palette Omid supplies that fails contrast: the contrast test fails and names the pair.

---

## File structure

```
tpm-dashboard-app/
  program.json                  # the one settings file (sample program in the template)
  sample/data.json              # sample datasets, same shape as GET /api/sheets "datasets"
  api/sheets.ts                 # Vercel function (from DataIn, generic)
  server/readSheets.ts(+test)   # reads every source in program.json
  src/config/program.ts(+test)  # types, validateProgram, checkAgainstData, PROGRAM export
  src/lib/rows.ts, format.ts, sort.ts (+tests)   # from DataIn
  src/lib/status.ts(+test)      # itemStatus, healthItems, headlineLatest, overallStatus, tone
  src/lib/contrast.ts(+test)    # contrastRatio, themeVars
  src/data/useSheets.ts, sheetsState.ts(+test), types.ts
  src/components/ DataTable, StatusPill, TrendChart, Header, ErrorBanner, Skeleton
  src/pages/ Home, Health, Roadmap, Risks, OptionalTab
  src/pages/pages.test.tsx      # render tests from sample data
  src/App.tsx, main.tsx, styles.css
  index.html (reload guard), tests/reloadGuard.test.ts
  vite.config.ts (dev API + sample fallback), vercel.json, .env.example, README.md
~/.claude/skills/program-dashboard/
  SKILL.md
  references/sheet-layouts.md, google-setup.md, vercel-setup.md, update-mode.md
```

---

### Task 1: Start the repo from DataIn's generic pieces

**Files:** create the repo with copies of `datain-dashboard`'s `api/sheets.ts`, `server/readSheets.ts(+test)`, `src/lib/rows.ts`, `format.ts`, `sort.ts` (+tests), `src/data/*`, `src/components/{DataTable,StatusPill,TrendChart,ErrorBanner,Skeleton}.tsx`, `index.html`, `tests/reloadGuard.test.ts`, `scripts/nosync.mjs`, `vite.config.ts`, `vercel.json`, `.env.example`, `.gitignore`, `.oxlintrc.json`, `tsconfig*.json`, `package.json` (name `tpm-dashboard-app`). Do not copy pages, `status.ts`, `fixtures.ts`, `sources.ts`, `dashboard/`, `docs/` other than this plan and the spec.

- [ ] **Step 1:** `git init` in `~/Desktop/oaminpour23-github/tpm-dashboard-app` (the spec and this plan are already there), copy the files above, `npm install`.
- [ ] **Step 2:** Temporarily stub what the copied files import from removed files so the generic tests compile: a minimal `src/config/program.ts` exporting `type DatasetId = string` and a `SOURCES` array from the sample (replaced in Task 2), and a `tone` in `src/lib/status.ts` (replaced in Task 3). Rename the reload guard's storage key and any DataIn strings.
- [ ] **Step 3:** Run `npx vitest run src/lib tests server src/data`. Expected: rows, format, sort, sheetsState, readSheets and reloadGuard tests pass (fix only imports and names, not behavior).
- [ ] **Step 4:** Run the grep from Global Constraints. Expected: no output.
- [ ] **Step 5:** Commit on `main`: `chore: start from the generic pieces of the DataIn dashboard`. Then `git switch -c build/v1`.

### Task 2: Settings file, validation and sample program

**Files:** Create `src/config/program.ts`, `src/config/program.test.ts`, `program.json`, `sample/data.json`.

**Interfaces — Produces:**
```ts
export type Direction = 'higher' | 'lower';
export type ColumnKind = 'text' | 'number' | 'pill' | 'dot';
export interface Theme { accent: string; accentDark: string; text: string; muted: string; line: string; panel: string; background: string; ok: string; warn: string; bad: string }
export interface Source { label: string; spreadsheetId: string; tabs: Record<string, string> } // dataset id → tab name
export interface TabColumn { key: string; label: string; kind?: ColumnKind }
export interface OptionalTab { id: string; label: string; layout: 'table' | 'summary' | 'trend'; dataset: string; intro?: string;
  columns?: TabColumn[]; highlight?: string; groupBy?: string; order?: string[]; series?: { key: string; label: string }[] }
export interface ProgramConfig {
  program: { name: string; purpose: string; data: 'real' | 'simulated'; docs: { label: string; url: string }[] };
  theme: Theme; sources: Source[];
  headline: { label: string; unit: string; direction: Direction; note?: string };
  tabs: { labels?: Partial<Record<StandardTab, string>>; optional: OptionalTab[] };
}
export type StandardTab = 'home' | 'health' | 'roadmap' | 'risks';
export const STANDARD_DATASETS: Record<string, string[]>; // dataset → required columns, values below
export function validateProgram(raw: unknown): { ok: true; program: ProgramConfig } | { ok: false; errors: string[] };
export function checkAgainstData(program: ProgramConfig, datasets: Record<string, Row[]>): string[];
export const PROGRAM: ProgramConfig; // validated program.json; throws with all errors joined if invalid
```
`STANDARD_DATASETS` = `metric_monthly: [month, value, target]`, `workstreams: [workstream, owner, status, pct_complete]`, `health_items: [item, owner, value, unit, target, direction, amber_band]`, `milestones: [milestone, date, owner, status]`, `risks: [rank, risk, likelihood, impact, mitigation, owner, status, top3]`.

- [ ] **Step 1: Write failing tests** in `program.test.ts`:
  - `validateProgram(sample program.json)` → `ok: true`.
  - missing `program.name` → errors contain `"program.name is required"`.
  - a sources list lacking `risks` → errors contain `"no source provides the standard dataset 'risks'"`.
  - `data: "maybe"` → error mentions `program.data must be "real" or "simulated"`.
  - optional tab with `layout: "pie"` → error mentions `tabs.optional[0].layout`.
  - two optional tabs with the same `id`, or an id equal to a standard tab → error.
  - theme color not `#RRGGBB` → error naming `theme.accent`.
  - `checkAgainstData(sample, sample data)` → `[]`.
  - `checkAgainstData` with an optional tab column `owner` missing from its dataset → `["tabs.optional[0].columns[1]: column 'owner' not found in dataset 'vendors'"]` (match the sample's real ids).
  - a standard dataset missing a required column → `"dataset 'milestones' is missing column 'date'"`.
- [ ] **Step 2:** `npx vitest run src/config` → FAIL (functions not defined).
- [ ] **Step 3:** Write `program.json` and `sample/data.json` for a clearly fictional program. Name: **"Project Lighthouse (sample)"**, purpose "Fictional sample program that shows every part of the dashboard." `data: "simulated"`, default palette from Global Constraints, `ok #2E7D32`, `warn #9A5B00`, `bad #B3261E` (adjust until contrast passes in Task 4). Sources: three placeholder spreadsheets with id `"SAMPLE"`. Headline "Customers on the new platform", unit `%`, higher. 8 months of `metric_monthly`, 4 workstreams, 5 health items (at least one `lower`, one Watch, one Action needed, one blank value), 6 milestones, 6 risks (3 with `top3: yes`), and two optional tabs: `vendors` (`table`, with a pill column and highlight) and `cutover` (`summary`, groupBy `stage`, order `["Not started","In progress","Done"]`).
- [ ] **Step 4:** Implement `validateProgram` (hand-written checks, collect all errors, no new dependency), `checkAgainstData`, and `PROGRAM` (imports `../../program.json`). Replace Task 1's stub; `SOURCES` becomes `PROGRAM.sources`.
- [ ] **Step 5:** `npx vitest run` → all pass.
- [ ] **Step 6:** Commit `feat: program.json settings with validation and a sample program`.

### Task 3: Generic status rules

**Files:** Replace `src/lib/status.ts`; create `src/lib/status.test.ts`.

**Interfaces — Produces:**
```ts
export type Health = 'Healthy' | 'Watch' | 'Action needed' | 'No data';
export type Tone = 'ok' | 'warn' | 'bad' | 'prog' | 'muted';
export function itemStatus(value: number, target: number, direction: Direction, band: number): Health;
export function healthItems(rows: Row[]): { item: string; owner: string; value: number; unit: string; target: number; direction: Direction; status: Health }[];
export function headlineLatest(rows: Row[]): { month: string; value: number; target: number; change: number } | null;
export function overallStatus(statuses: Health[]): Health;
export function tone(status: string): Tone;
```
- [ ] **Step 1: Failing tests:**
  - `itemStatus(98, 98, 'higher', 2)` → Healthy; `(96.5, 98, 'higher', 2)` → Watch; `(95.9, 98, 'higher', 2)` → Action needed; `(NaN, 98, 'higher', 2)` → No data.
  - `itemStatus(30, 30, 'lower', 10)` → Healthy; `(35, …)` → Watch; `(45, …)` → Action needed.
  - blank `amber_band` is treated as 0: `itemStatus(97.9, 98, 'higher', NaN)` → Action needed.
  - `healthItems` on a row with `direction` other than `higher`/`lower` → status No data.
  - `headlineLatest` on the sample → latest month, value, target, change = latest − value three rows earlier (rounded to 1 dp); on one row → change 0; on `[]` → null.
  - `overallStatus(['Healthy','Watch','No data'])` → Watch; `(['Healthy','Action needed'])` → Action needed; `(['No data'])` and `([])` → No data.
  - `tone`: Healthy/Done/On track/On target → ok or prog as in DataIn; Watch/At risk → warn; Action needed/Blocked → bad; Not started → muted.
- [ ] **Step 2:** `npx vitest run src/lib/status.test.ts` → FAIL.
- [ ] **Step 3:** Implement. `tone` keeps DataIn's word lists minus DataIn-only words (`cut over`, `parity passed`, `client-facing`), plus `done`, `complete` → ok and `in progress` → prog.
- [ ] **Step 4:** `npx vitest run` → all pass. **Step 5:** Commit `feat: generic status rules`.

### Task 4: Palette and contrast

**Files:** Create `src/lib/contrast.ts`, `src/lib/contrast.test.ts`; modify `src/styles.css`, `src/main.tsx`.

**Interfaces — Produces:** `contrastRatio(a: string, b: string): number` (WCAG relative luminance); `themeVars(theme: Theme): Record<string, string>` mapping to `--accent, --accent-d, --fg, --muted, --line, --panel, --bg, --ok, --warn, --bad`; `CONTRAST_PAIRS: [keyof Theme, keyof Theme][]` = text/background, text/panel, muted/background, muted/panel, accent/panel, accent/background, ok/panel, warn/panel, bad/panel.

- [ ] **Step 1: Failing tests:** `contrastRatio('#000000','#FFFFFF')` → 21 (to 2 dp); `contrastRatio('#777777','#FFFFFF')` → 4.48 (to 2 dp); `themeVars` returns `--accent` equal to `theme.accent`; for every pair in `CONTRAST_PAIRS`, `PROGRAM.theme` passes ≥ 4.5, and the failure message names the pair (`"theme.muted on theme.panel is 3.9:1, needs 4.5:1"`); white on `theme.accent` ≥ 4.5 (buttons, hero card).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; in `styles.css` replace every DataIn color with the variables (the hero gradient becomes `var(--accent)` to `var(--accent-d)`, the selected-row tint uses `--accent`, the chart grid uses `--line`); `main.tsx` sets `themeVars(PROGRAM.theme)` on `document.documentElement.style` before render. **Step 4:** All tests pass. **Step 5:** Commit `feat: palette from program.json with contrast checks`.

### Task 5: Standard tabs, header and routing

**Files:** Create `src/pages/{Home,Health,Roadmap,Risks}.tsx`, `src/pages/tabs.ts`, `src/pages/pages.test.tsx`; rewrite `src/components/Header.tsx`, `src/App.tsx`; generalize `TrendChart` to `TrendChart({ rows, series, ariaLabel })` with `series: { key: string; label: string; dashed?: boolean }[]`.

**Interfaces — Produces:** `tabsFor(program: ProgramConfig): { id: string; path: string; label: string }[]` — standard tabs first (`/`, `/health`, `/roadmap`, `/risks`, labels default "Program Home", "Health", "Roadmap", "Risks", overridable by `tabs.labels`), then optional tabs at `/<id>`. Pages take `{ payload: SheetsPayload; program: ProgramConfig }`.

- [ ] **Step 1: Failing tests** (`renderToStaticMarkup` inside `MemoryRouter`, sample program + `sample/data.json` as payload):
  - `tabsFor(sample)` → 6 tabs in order with the paths above; a `labels.health` override changes only that label.
  - Home shows the headline value with `%`, its target, the overall status pill, one card per workstream, a link per source labeled with its `label`, one link per doc.
  - Health shows one row per health item with its status, and the trend chart's label.
  - Roadmap shows every milestone with its date and status pill.
  - Risks shades exactly the `top3: yes` rows (class `top`).
  - Header shows the program name, "Simulated data" when `data` is `simulated` and "Live data" when `real`, and a takeaway naming any item in Action needed.
  - Each page given empty datasets renders without throwing and shows an empty-state line ("No rows in this sheet yet.").
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement, reusing DataIn's markup and class names so it looks the same. **Step 4:** All tests pass. **Step 5:** Commit `feat: standard tabs driven by program.json`.

### Task 6: Optional tab layouts

**Files:** Create `src/pages/OptionalTab.tsx`; extend `pages.test.tsx`; route optional tabs in `App.tsx`.

**Interfaces — Consumes:** `OptionalTab`, `DataTable`, `TrendChart`. **Produces:** `OptionalTabPage({ payload, tab })`.

- [ ] **Step 1: Failing tests:** `table` renders the chosen columns in order with pills for `kind: 'pill'` and shades rows where `highlight` column is `yes`; `summary` renders one count card per value in `order` (including zero counts) and then the table, with `groupBy` column sortable in that order; `trend` renders the chart with one line per series; an optional tab whose dataset is missing from the payload shows "No rows in this sheet yet." Number columns right-align (`td.num`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** All pass. **Step 5:** Commit `feat: optional tab layouts`.

### Task 7: Run without a key, docs, and full checks

**Files:** Modify `vite.config.ts`, `api/sheets.ts`; create `README.md`; update `.env.example`.

- [ ] **Step 1: Failing test** in `server/readSheets.test.ts`: when every source's `spreadsheetId` is `"SAMPLE"`, `readSheets` returns `sample/data.json`'s datasets without calling `fetch` or `getToken` (so the template's own Vercel deploy and `npm run dev` work with no key). A mix of `SAMPLE` and real ids is a validation error added to `validateProgram` (test it in `program.test.ts`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; `api/sheets.ts` skips the missing-settings check when all sources are `SAMPLE`.
- [ ] **Step 4:** README: what it is (Omid's TPM Dashboard App), screenshot placeholder removed in favor of the live sample link once deployed, how `program.json` works (each section, with the standard sheet layouts table), running locally (`npm install`, `npm run dev`), deploying to Vercel (env var names only), the guardrails (key never in the repo), and that the sample program is fictional. MIT license file.
- [ ] **Step 5:** Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, and the grep. Expected: all pass, grep empty.
- [ ] **Step 6:** Preview with `npm run dev` in the browser pane: every tab renders, palette applied, "Simulated data" badge, sorting works, no console errors. Screenshot Home and one optional tab.
- [ ] **Step 7:** Commit `feat: sample mode, README and license`.

### Task 8: The skill

**Files:** Create `~/.claude/skills/program-dashboard/SKILL.md` and `references/{sheet-layouts,google-setup,vercel-setup,update-mode}.md`. Not in git (lives in the skills folder by Omid's choice).

- [ ] **Step 1:** Write `SKILL.md` with frontmatter `name: program-dashboard`, description that triggers on "build a dashboard for my program", "new program dashboard", "update my program dashboard". Body: the 11-step flow from the spec in order (spin-up doc first; one question at a time; real vs simulated with the public-link and Vercel Hobby reminder for real data; confirm plan; `gh repo create oaminpour23/<name> --template oaminpour23/tpm-dashboard-app --public --clone`; create sheets with the Sheets connector using `references/sheet-layouts.md` and share each read-only with the service account email via Drive `share_file`; write `program.json` and replace `sample/data.json` with this program's own rows (the simulated rows, or for real data a few clearly fake rows with the same headers) so the settings tests check this program's columns, then `npm install`, tests, preview; Omid adds the env vars in Vercel; verify the live site; ask before pushing/merging; update mode). Guardrails section verbatim from Global Constraints.
- [ ] **Step 2:** `references/sheet-layouts.md`: the five standard datasets with columns and meaning, the three optional layouts with their `program.json` fields, and a full annotated `program.json` example.
- [ ] **Step 3:** `references/google-setup.md`: one-time creation of the general service account under Omid's existing Google login (new free Google Cloud project, enable the Sheets API, create the service account, create a JSON key that Omid downloads and keeps himself, note the email); later runs only need the email. No billing step.
- [ ] **Step 4:** `references/vercel-setup.md`: import the GitHub repo in Vercel (Hobby), add `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_PRIVATE_KEY` in Project Settings → Environment Variables (Omid pastes them), redeploy, and how to check `/api/sheets`. `references/update-mode.md`: `git remote add template https://github.com/oaminpour23/tpm-dashboard-app`, fetch, merge on a branch keeping the program's `program.json` and `sample/`, run tests, ask before merging.
- [ ] **Step 4b: Memory across chats.** Create:
  - `references/lessons.md`: what earlier runs taught, one dated line each with why (seed it with DataIn's: service account key pasted in one line needs `\n` turned into line breaks; `node_modules` must stay out of iCloud via `nosync.mjs` and Vite `preserveSymlinks`; the reload guard is needed after redeploys; share each sheet with the service account or reads fail with a 403; blank cells are No data, never zero; check every number against its sheet before sharing).
  - `references/runs.md`: one entry per program built: date, program, repo, Vercel URL, sheet links, palette, optional tabs, open items.
  - In `SKILL.md`: step 0 reads `lessons.md` and `runs.md` (and the program repo's `docs/HANDOFF.md` in update mode) before asking anything; the last step proposes new lessons and a `runs.md` entry and writes them after Omid says yes; each program repo gets a `docs/HANDOFF.md` describing its current state; anything a run needed that the template lacks (a new layout, a fix) goes back into the template on a branch, so every later program gets it.
- [ ] **Step 5: Verify** with a dry run: a fresh subagent reads only the skill folder and the README, and lists the steps it would take for a made-up program; check it asks for a spin-up doc first, never asks for or reads the key, and asks before creating anything. Fix gaps it reveals.

### Task 9: Publish (ask first)

- [ ] **Step 1:** Ask Omid to approve: merging `build/v1` into `main`, creating the public repo `oaminpour23/tpm-dashboard-app`, pushing, and marking it as a template.
- [ ] **Step 2 (after yes):** `gh repo create oaminpour23/tpm-dashboard-app --public --source . --push`; `gh api -X PATCH repos/oaminpour23/tpm-dashboard-app -f is_template=true`. Expected: `gh repo view oaminpour23/tpm-dashboard-app --json isTemplate,visibility` → `{"isTemplate":true,"visibility":"PUBLIC"}`.
- [ ] **Step 3 (optional, ask):** Omid imports the template repo into Vercel so the fictional sample is live as a portfolio link; no env vars needed (sample mode).
