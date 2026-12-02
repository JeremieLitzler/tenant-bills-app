# Tests

The v1 test scope, settled in `docs/grillings/2026-10-29-v1-test-scope/` (issue #6). None of these choices met the ADR bar: they are cheap to change before the code grows.

Tests are colocated `*.spec.ts` files run by Vitest; test data lives in `tests/fixtures/` (see `docs/architecture.md`). There are no end-to-end tests in v1.

## Which module is tested at which seam

- `src/domain/` (formulas, patch apply): Vitest in the Node environment, through the exported functions only. The formulas are checked against the golden record below.
- `src/sync/` (IndexedDB patch queue and period copies, `drainQueue()`, `loadPeriodWithCopy()`, 409 rebase, SHA check, ADR 0010): Vitest with `fake-indexeddb` and an in-memory fake of the GitHub Contents API stubbed at `fetch`. The fake keeps one file and its SHA and answers 409 when the SHA sent is stale. Tests drive `drainQueue()` and assert on the fake's final file: one `PUT` at a time, rebase and a single retry on 409, the queued edit wins on a cell changed on both sides.
- `netlify/functions/`: the specs are copied with the functions from `french-gas-stations-scraper` and adapted to the data repo and the login allowlist. They guard the app's security boundary (the allowlist in `github-auth-callback`, the repo restriction in `github-api-proxy`). `github-data-check` (#104) has its own spec with `fetch` stubbed (no cookie, the repo cause, the branch cause, no cause, a missing or malformed variable, GitHub failing), and a `.real.spec.ts` that calls the real GitHub API and skips itself unless `GH_TEST_TOKEN` is set (`GH_TEST_TOKEN=$(gh auth token) pnpm exec vitest run netlify/functions/github-data-check/github-data-check.real`).
- Components: a component may have a spec as long as it does not duplicate the spec of a Vue-free module or composable (the period table, the "Saisie du mois" form, the period list row, the settlement view the update prompt, the install prompt and the not-found page so far), with `@vue/test-utils` and `happy-dom`. The components are mounted with the real period composable over a fixture period file, and `src/sync/` is mocked with `vi.mock` (issue #8, see "State" in `docs/architecture.md`), including the local stores (`patchQueue`, `periodCopies`), which are IndexedDB that `flushPromises` does not wait for; the dom project still loads `fake-indexeddb` for the specs that do not mock them; the tests assert the patch `{ period, month, field, value }` handed to its enqueue function on blur. The update prompt (`UpdatePrompt.spec.ts`, #90) mocks the plugin's `virtual:pwa-register/vue` helper (a global alias in `vitest.config.ts` stubs it for every other spec) and drives its `needRefresh`, reading the toast it raises through `ToastStack`. Other components and the shadcn-vue ones are not tested, except as the rule below allows.
- Pages: a page whose state comes from a composable that has its own spec (`usePeriod` for the period page) gets a page spec only for what the composable spec cannot guarantee: the route parameter reaching the composable, the element shown for each state, the rendering of the data (labels, order) and bugs that live in the template. It does not repeat the states the composable spec already proves. Until F5 (#32) replaces it with the period table, the period page (`src/pages/periods/[period]/index.spec.ts`) and the month page (`src/pages/periods/[period]/months/[month].spec.ts`) are the pages with such a spec; the first came from issue #45, see `docs/implementation-feedbacks/2026-11-12-issue-45/GRILLING-SUMMARY.md`.
- Router: `src/router/index.spec.ts` drives the real router and the real session cookie hint: the redirect rules of the guard, and an unknown path, which shows the not-found page to a signed-in visitor and goes through sign-in first for a signed-out one (#218).
- App shell: `src/App.spec.ts` in happy-dom mounts `App.vue` with the real file-based router at `/`. One smoke spec asserts the page renders inside the app shell (the happy-dom environment and the routing wiring); one spec asserts the queue is drained on load and on `online`, only when signed in (#49).
- Repo config: `eslint.config.spec.ts` in the Node environment lints code placed in `src/domain/` and `src/sync/` through the ESLint API and asserts that a Vue import is reported, so the Vue-free rule cannot be dropped silently. The folder list lives in `vue-free-folders.ts`, shared with the Vitest Node project.
- Build test: `tests/build/pwa.spec.ts` in the Node environment reads the production build output in `dist/` (so it needs `pnpm run build` first, and has its own config, `vitest.build.config.ts`, run by `pnpm run test:build`, not by `pnpm test`). It asserts the manifest (name, short name, colours, `lang`, icons and their real sizes, `display: standalone`), then drives the built service worker with the real Workbox file in `node:vm` (a fake worker scope, a fake Cache API, a fake network serving `dist/`): after `install` every file `dist/index.html` references and every icon is precached, a deep link is answered with the app shell while the network is down, and a navigation or a fetch to `/.netlify/functions/*` is never answered by the worker (#89). It tests the worker's behaviour, not its minified text, and it is not a browser: a real browser test (Playwright) is a separate ticket, against the "no Playwright in v1" line below.
- End to end: no Playwright in v1. Sign-in goes through real GitHub OAuth, and the two risky paths (formulas, save queue) are covered above.

## Golden record

The formula specs assert every computed cell of the sheet `Période-092025-092026` of "Suivi des charges de location (v2).xlsx": per month and section the deltas, the bill, the landlord share and the tenant share, the column N totals, the balance (line 6) and the settlement amount and direction (line 5). Values are compared with `toBeCloseTo(expected, 6)`, so a different summation order cannot fail a test while a mistake under a cent still does.

The repo is public and the spreadsheet holds private consumption data (`*.xlsx` is gitignored), so the fixture is built from a randomized copy of the sheet, with Excel still computing the expected values. Issue #18 builds `scripts/extract-golden.py` first (real mode: the private 2025-2026 period file); issue #56 then adds its randomized mode and `scripts/randomize-golden.py`:

1. `uv run scripts/randomize-golden.py` copies the workbook and writes randomized inputs into the copy, leaving the formulas untouched and forcing recalculation on open. The randomization is seeded, so a rerun gives the same values.
2. Open the copy in Excel and save it, so Excel recalculates every formula.
3. `uv run scripts/extract-golden.py --randomized` reads the inputs and the cached results from the copy and writes:
   - `tests/fixtures/golden-period.json`: the randomized period file, valid in the shape of `docs/period-file.md` (ADR 0010), water indexes in litres as integers;
   - `tests/fixtures/golden-expected.json`: every computed cell listed above, keyed by month and section, plus the period totals, the balance and the settlement.

The scripts are Python with `openpyxl`, declared in a PEP 723 header so `uv run` needs no virtual environment. Both scripts and both fixtures are committed; the workbook copy stays gitignored.

What the randomization changes:

- Each water and electricity meter's monthly delta, and each water softener purchase (its unit price), is multiplied by a random factor between 0.85 and 1.15. Indexes are rebuilt from each meter's first previous index plus the new deltas (the first previous index is itself scaled by a factor, so no real index is committed; a zero stays zero; a previous index typed in a later month keeps its scaled gap with the month before), so they keep increasing, and rounded to whole litres (water) or whole kWh (electricity). Softener amounts keep two decimals.
- The internet bill is set to 30 every month.
- The heat pump maintenance is set to 169 in the months that already have one; the other months stay empty.

Everything else keeps its real value: unit prices and fees (public tariffs), end dates, occupant counts, tariff modes, the monthly tenant bill advance and the advances received.

## Continuous integration

A GitHub Actions workflow (`.github/workflows/pull-request.yml`) runs when a pull request is opened and on each push to it, with the pnpm version pinned by `packageManager` and the Node version by `.node-version`. Its steps, in order: `pnpm install --frozen-lockfile`, `pnpm audit signatures`, `pnpm run type-check`, `pnpm run lint`, `vitest run --coverage`, then `pnpm run build` and `pnpm run test:build` (the build test). Since `main` only moves through merged pull requests, this check guards what Netlify deploys; Netlify's build command only builds.

Coverage has no threshold. It is shown as a table in the workflow run's job summary (written by `scripts/coverage-summary.mjs` from the `json-summary` report), with no pull request comment.
