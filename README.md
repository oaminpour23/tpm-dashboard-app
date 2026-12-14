# Omid's TPM Dashboard App

A live program dashboard for technical programs, set up by one file. Each program gets its own copy of this template, its own Google Sheets, and its own free Vercel site. The sheets are the source of truth: change a cell, press **Refresh data**, and the dashboard follows.

The sample program in this repo, **Project Lighthouse (sample)**, is fictional. Its data lives in `sample/data.json`, so the app runs with no Google account at all.

![The Program Home tab for the fictional sample program, Project Lighthouse: the headline metric against its target, overall status, and four workstreams](docs/screenshot.jpg)

## What every dashboard shows

| Tab | What it shows | Sheet it reads |
|---|---|---|
| Program Home | The headline metric against its target, overall status, workstreams, source sheets, program documents | `metric_monthly`, `workstreams`, `health_items` |
| Health | The headline trend, and each health item rated Healthy, Watch, Action needed or No data | `metric_monthly`, `health_items` |
| Roadmap | Milestones with dates, owners and status | `milestones` |
| Risks | The risk register, top three shaded | `risks` |

Every dashboard has **light and dark mode**. It follows the reader's system setting, and the header toggle (☾/☀) overrides it and is remembered in that browser.

Programs can add **optional tabs** in three layouts: a sortable `table`, a `summary` (count cards by stage or status, then the table), or a `trend` chart.

## The one settings file: `program.json`

| Section | What it holds |
|---|---|
| `program` | Name, one-line purpose, `data` (`"real"` or `"simulated"`, shown as a badge), document links, an optional `badge` (extra header label, e.g. "Interview case"), and an optional `statusNote` (the line under the overall status pill on Home; default "The worst status among the health items."). The data badge links to the source sheet. |
| `theme` | Ten colors (`#RRGGBB`): accent, accentDark, text, muted, line, panel, background, ok, warn, bad, plus an optional `progress` color for On track / In progress (the accent when not set; useful when the accent is red). A test fails any pair below WCAG 4.5:1 contrast, in light and dark mode. |
| `themeDark` | Optional. Dark-mode colors for any of the theme keys. Anything left out is generated: grey surfaces (`#121212` page, `#1E1E1E` cards), softer status colors, and the accent and progress colors lightened until they pass 4.5:1. |
| `sources` | Each spreadsheet: a label, its ID, and which tab holds which dataset. Use `"SAMPLE"` for every ID to serve `sample/data.json`. |
| `headline` | The program's one metric: label, unit, whether higher or lower is better, an optional note |
| `tabs` | Optional renames for the standard tabs, and the optional tabs |

A mistake in `program.json` stops the build and the tests with every problem listed by field.

### Standard sheet layouts (row 1 is the column names)

| Dataset | Columns |
|---|---|
| `metric_monthly` | month, value, target |
| `workstreams` | workstream, owner, status, pct_complete |
| `health_items` | item, owner, value, unit, target, direction (`higher` or `lower`), amber_band |
| `milestones` | milestone, date, owner, status |
| `risks` | rank, risk, likelihood, impact, mitigation, owner, status, top3 (`yes` or `no`) |

Status rule for health items: at or better than target is **Healthy**, within the amber band is **Watch**, beyond it is **Action needed**, and a blank value is **No data** (never zero). The program's overall status is the worst of these. Targets and bands live in the sheet, so changing one needs no redeploy.

## Run it locally

```bash
npm install
npm run dev
```

To preview a program's layout from its `sample/data.json` without a Google key: `SAMPLE_DATA=1 npm run dev`.

Checks: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. The build checks `program.json` first and stops with every problem listed.

## Connect real sheets

1. Share each Google Sheet (Viewer) with your Google service account's email.
2. Put the sheet IDs and tab names in `program.json` `sources`.
3. For local runs, copy `.env.example` to `.env.local` and fill in `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_PRIVATE_KEY`. For Vercel, add the same two names under Project Settings → Environment Variables.

The key is read only by the server function (`api/sheets.ts`). It never reaches the browser, the repo, or the logs.

## How it works

- `api/sheets.ts` (a Vercel function) signs in as the service account and reads every source with one request per spreadsheet.
- The browser calls `/api/sheets` on load and on **Refresh data**. A failed refresh keeps the last good data on screen with the error beside it.
- Built with Vite, React and TypeScript; charts by Recharts; tests by Vitest. Runs on Vercel's free tier.

## License

MIT
