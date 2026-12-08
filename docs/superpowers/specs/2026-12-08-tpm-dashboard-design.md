# Omid's TPM Dashboard App and the program-dashboard skill: design

Date: 2026-12-08. Status: draft for Omid's review.

## Intent

Omid built a live program dashboard for one program (DataIn) by hand-guiding Claude through many steps: Google Sheets as the data, a Vercel function that reads them with a service account, a React app with status rules and tests, and a free-tier deploy. He wants to do the same for every future program in a fraction of the time, with the same look and feel, and with a palette he picks.

Two deliverables:

1. **Omid's TPM Dashboard App**: one general dashboard app, kept as a GitHub template repo, `oaminpour23/tpm-dashboard-app`. Nothing in it is specific to DataIn. Each program's dashboard is a copy of it plus one settings file, `program.json`.
2. **The `program-dashboard` skill**: instructions in `~/.claude/skills/program-dashboard/SKILL.md` that walk Omid from "new program" to a live Vercel dashboard, running on its own (not chained to the spin-up prompt).

Why: speed and consistency on each new program, and a visible demonstration of how Omid works as a TPM (the template repo doubles as a portfolio piece).

## Goals

- A new program goes from a spin-up doc (or answers to the skill's questions) to a live dashboard in one Claude Code session, with Omid doing only the steps that need his accounts.
- Every dashboard looks like the same product: same layout, components, pills, sorting, header and tabs as DataIn, recolored by a palette in `program.json`.
- Changing what a dashboard shows usually means editing `program.json` or the sheets, not code.
- The shared code is tested once, in the template, and each program's settings are checked by tests too.

## Non-goals

- Any change to the existing `datain-dashboard` repo or its Vercel site. It stays as is; the deck links to it.
- Automatically pushing template fixes into existing dashboards. The skill offers a manual "pull app updates" step instead.
- Sign-in on the dashboard itself, write-back to sheets, or data sources other than Google Sheets (for now).
- Uploading the skill to the Claude account. It lives in `~/.claude/skills/` only.
- Pointing standard tabs at a team's existing trackers with different column names. First version always creates new sheets with the fixed headers; column mapping can come later (Claude's call).

## Anti-goals (would be failures even if it works)

- The Google service account key ever appears in a repo, in the browser, in the chat, or in a file Claude reads. It lives only in Vercel environment settings and a git-ignored `.env.local`.
- Any credit card, billing, or paid tier, anywhere.
- Content from DataIn or any employer (names, business units, metrics, links) left in the template.
- Dashboards that drift into different looks, or a palette whose text fails contrast.
- Invented numbers shown as real. Simulated data is always labeled as simulated on the page.

## Constraints

- Same stack as DataIn, which is proven on free tiers: Vite + React + TypeScript, `react-router-dom`, `recharts`, `google-auth-library` in a Vercel function at `api/sheets.ts`, Vitest, oxlint. Hosted on Vercel Hobby; repos on GitHub `oaminpour23`.
- Repos live under `~/Desktop/oaminpour23-github/`. That folder is in iCloud, so keep `scripts/nosync.mjs` (moves `node_modules` to `node_modules.nosync`).
- Omid's process: brainstorm, approved design, plan, branch, tests, preview, and ask before any push, merge, repo creation, or sharing.
- Verified claims only: every number on a dashboard comes from a sheet; assumptions are labeled.

## Approaches considered

1. **One reusable app driven by a settings file (chosen).** The template renders every tab from `program.json`. Trade-off: optional tabs are limited to the layouts the app supports; something unusual needs a new layout added to the template, which then serves all programs.
2. **Template plus freshly written pages per program.** Most flexible, but every dashboard is new code that needs its own tests and review, and dashboards drift apart.
3. **Written guidance only, build from scratch each time.** Slowest and least consistent. Dropped.

Where the master copy lives: a GitHub template repo (chosen) rather than a folder inside the skill, for version history, backup, one-step repo creation (`gh repo create --template`), and portfolio value.

## What Omid decided

- The skill runs on its own, with its own questions.
- Its first question: "Do you have a program spin-up doc or artifact to share?" If yes, it reads that first, fills in everything it can, and asks only about the gaps.
- Four standard tabs in every dashboard: **Home, Health, Roadmap, Risks**. Optional extra tabs are chosen per program.
- Each run asks whether the data is real (Omid fills it in) or simulated sample data for a demo.
- Option 1, generalized, named "Omid's TPM Dashboard App", master copy as a GitHub template repo.
- The skill lives in `~/.claude/skills/program-dashboard/`.
- Omid supplies the default palette during the build.
- Dashboards may hold real data on a public Vercel link with no sign-in. Omid accepts that anyone with the link can read it, and may add a sign-in option later. The skill reminds him of this when he picks real data, and of Vercel Hobby's personal, non-commercial terms.
- The template repo `oaminpour23/tpm-dashboard-app` is public: it gets a README and a clearly fictional sample program, and must hold no DataIn or employer content.

## The app

### What is generic, taken from DataIn

Kept nearly as is (with DataIn names removed): the Sheets reader (`server/readSheets.ts`, `api/sheets.ts`, `normalizeKey`, error types that never expose Google's reason to the browser), `useSheets` and the reducer that keeps the last good data on a failed refresh, the reload guard, `rows.ts`, `format.ts`, `sort.ts`, and the components `DataTable` (sortable), `StatusPill`, `TrendChart`, `Header`, `ErrorBanner`, `Skeleton`, `vercel.json` rewrites, `.env.example`, `nosync.mjs`.

Rewritten to be driven by settings: the sheet list (`src/config/sources.ts` becomes the `sources` section of `program.json`), the pages, the header takeaway line, and the status rules.

### `program.json`

One file at the repo root, validated at build and test time with clear error messages ("tabs[2].columns[1]: column 'owner' not found in dataset 'milestones'" style, checked against the template's sample data in tests; a real program's live sheets are checked by the skill's verify step on the deployed site, never at build time, because that would need the key (Claude's call)). Sections:

- `program`: name, one-line purpose ("why this program matters"), data label (`"real"` or `"simulated"`), document links (label + URL).
- `theme`: palette tokens that map to CSS variables (accent, accent-dark, text, muted text, line, panel, background, and the three status colors). A default palette ships in the template.
- `sources`: list of spreadsheets: label, spreadsheet ID, and dataset id → tab name. Spreadsheet IDs are not secret.
- `headline`: the program's one metric: dataset, value column, target column, label, unit, direction (higher or lower is better).
- Status thresholds are not in `program.json`: each health item's target, direction and amber band live in the `health_items` sheet, so Omid changes a threshold by editing the sheet, with no redeploy (Claude's call). Rule: on target → Healthy; within the amber band → Watch; beyond → Action needed; blank or non-numeric → No data (never zero). Overall program status on Home = the worst status among health items, ignoring No data (Claude's call).
- `tabs`: the four standard tabs are always present (their labels can be renamed); `optional` tabs each pick a layout and columns.

### Standard tabs and the sheet layouts behind them

The skill creates these tabs in the program's Google Sheets with these header rows:

| Tab | Dataset | Columns |
|---|---|---|
| Home | `metric_monthly` | month, value, target |
| Home | `workstreams` | workstream, owner, status, pct_complete |
| Health | `health_items` | item, owner, value, unit, target, direction, amber_band |
| Health | `metric_monthly` (trend chart) | as above |
| Roadmap | `milestones` | milestone, date, owner, status |
| Risks | `risks` | rank, risk, likelihood, impact, mitigation, owner, status, top3 |

- **Home:** headline metric against target with change over the last three months, overall status, workstream cards with progress bars, links to the source sheets, program documents.
- **Health:** status of every health item with pills, the headline trend chart.
- **Roadmap:** milestones table, sortable, with status pills.
- **Risks:** risk register, top-3 rows shaded.

The header shows program name, a one-sentence takeaway built from the data (headline vs target, and any item in Action needed), the data label (Simulated data / Live data), last refreshed time, and Refresh.

### Optional tab layouts (first version)

- `table`: any dataset, chosen columns, each column `text`, `number`, `pill` or `dot`; optional row highlight column.
- `summary`: count cards grouped by a status or stage column, plus the table below (covers DataIn's Migrations pattern).
- `trend`: a line chart of one or more numeric columns by month.

### Look and feel

Same CSS structure as DataIn (`styles.css`), with every color coming from `theme`. A test computes WCAG contrast for text on background, text on panel, muted text, accent on panel, and each status color on panel, and fails below 4.5:1. The hero card uses the accent color.

### Tests (in the template)

Carry over the DataIn tests that are generic (rows, format, sort, sheets state, readSheets, reload guard). Add: settings validation, status rules (Healthy / Watch / Action needed / No data, both directions), headline calculation, each standard tab rendering from sample data, each optional layout, and palette contrast. A program repo inherits all of them and runs them against its own `program.json`.

## The skill

`~/.claude/skills/program-dashboard/SKILL.md`, with a `references/` folder for the sheet layouts and the Vercel steps. Flow:

1. **Spin-up doc?** Ask whether Omid has a program spin-up doc or artifact. If yes, read it (local file, Google Doc, or Claude artifact) and draft answers from it.
2. **Fill the gaps**, one question at a time: program name and purpose, headline metric and target, workstreams, health items and thresholds, milestones, risks, document links, optional tabs, palette (default or a new one).
3. **Real or simulated data.** Simulated data is generated to match the program and labeled on the page.
4. **Confirm the plan** with Omid: repo name, sheet names, tabs. Nothing is created before he agrees.
5. **Create the repo** from the template (`gh repo create oaminpour23/<name> --template oaminpour23/tpm-dashboard-app --public --clone` into `~/Desktop/oaminpour23-github/`), on a branch.
6. **Create the Google Sheets** with the Sheets/Drive connectors, with the header rows above and real-blank or simulated rows. Share each with the service account email (Drive `share_file`, read-only).
7. **Write `program.json`**, install, run tests, typecheck, lint, and preview locally.
8. **Vercel, Omid's part:** import the repo in Vercel and paste `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_PRIVATE_KEY` into its environment settings himself. Claude never sees the key.
9. **Verify the live site** in the browser pane: every tab loads, numbers match the sheets, a sheet edit shows after Refresh.
10. **Ask before** merging and pushing; then report the live URL and the sheet links.
11. **Update mode:** for an existing dashboard, pull the latest template code into it on a branch, run its tests, ask before merging.

The skill also states the guardrails: never read `.env.local` or key files, ask before creating repos, sheets, shares or pushes, free tiers only.

## Accounts and visibility (decided by Omid)

- One general Google service account (for example `tpm-dashboards`), created once under the same Google login Omid used for DataIn, in its own free Google Cloud project. Every program reuses it; the DataIn account stays with DataIn. The skill includes the one-time setup steps and, on later runs, only asks for the account email.
- Each program's repo is public by default, like the template. Omid can make one private later.

## Left to the builder

- Exact `program.json` schema shape and validator (hand-written checks or a small schema library; prefer no new dependency).
- Component and file names inside the template, and how pages read settings.
- The default palette, until Omid supplies his.
- Whether the template ships a `program.json` with a neutral simulated example program so it runs and tests out of the box (recommended).
