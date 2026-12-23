# Tests

The v1 test scope. No ADR: these choices are cheap to change before the code grows. Specs are colocated `*.spec.ts` files run by Vitest; test data lives in `tests/fixtures/`.

## Seams

- `src/domain/`: Vitest in the Node environment, through the exported functions only. The formulas are checked against the golden record below.
- `src/sync/`: Vitest with `fake-indexeddb` and an in-memory fake of the GitHub Contents API stubbed at `fetch`. The fake keeps one file and its SHA and answers 409 when the SHA sent is stale. Tests drive `drainQueue()` and assert on the fake's final file: one `PUT` at a time, rebase and a single retry on 409, the queued edit wins on a cell changed on both sides.
- `netlify/functions/`: the specs are copied with the functions from `french-gas-stations-scraper` and adapted to the data repo and the login allowlist. They guard the app's security boundary. `github-data-check` also has a `.real.spec.ts` that calls the real GitHub API and skips itself unless `GH_TEST_TOKEN` is set: `GH_TEST_TOKEN=$(gh auth token) pnpm exec vitest run netlify/functions/github-data-check/github-data-check.real`.
- Components: a component gets a spec only when it does not duplicate the spec of a Vue-free module or composable, with `@vue/test-utils` and `happy-dom`. They mount the real period composable over a fixture period file and mock `src/sync/` with `vi.mock`, including the local stores (`patchQueue`, `periodCopies`): they are IndexedDB, which `flushPromises` does not wait for. A global alias in `vitest.config.ts` stubs the plugin's `virtual:pwa-register/vue` helper; the one spec that drives it mocks it itself. The shadcn-vue components are not tested.
- Pages: a page whose state comes from a composable that has its own spec gets a page spec only for what the composable spec cannot guarantee: the route parameter reaching the composable, the element shown for each state, the rendering of the data (labels, order) and bugs that live in the template.
- Build test: `tests/build/pwa.spec.ts` reads the production build in `dist/`, so it needs `pnpm run build` first and has its own config, `vitest.build.config.ts`, run by `pnpm run test:build`, not by `pnpm test`. It drives the built service worker in `node:vm` and tests its behaviour, not its minified text. It is not a browser: a real browser test is a separate ticket.
- End to end: no Playwright in v1. Sign-in goes through real GitHub OAuth, and the two risky paths (formulas, save queue) are covered above.

## Golden record

The formula specs assert every computed cell of the sheet `Période-092025-092026` of "Suivi des charges de location (v2).xlsx": per month and section the deltas, the bill, the landlord share and the tenant share, the column N totals, the balance (line 6) and the settlement amount and direction (line 5). Values are compared with `toBeCloseTo(expected, 6)`, so a different summation order cannot fail a test while a mistake under a cent still does.

The repo is public and the spreadsheet holds private consumption data (`*.xlsx` is gitignored), so the fixture is built from a randomized copy of the sheet, with Excel still computing the expected values. Issue #18 builds `scripts/extract-golden.py` first (real mode: the private 2025-2026 period file); issue #56 then adds its randomized mode and `scripts/randomize-golden.py`:

1. `uv run scripts/randomize-golden.py` copies the workbook and writes randomized inputs into the copy, leaving the formulas untouched and forcing recalculation on open. The randomization is seeded, so a rerun gives the same values.
2. Open the copy in Excel and save it, so Excel recalculates every formula.
3. `uv run scripts/extract-golden.py --randomized` reads the inputs and the cached results from the copy and writes:
   - `tests/fixtures/golden-period.json`: the randomized period file, a closed schema 4 file, valid in the shape of `docs/period-file.md` (ADR 0010), water indexes in litres as integers;
   - `tests/fixtures/golden-expected.json`: every computed cell listed above, keyed by month and section, plus the period totals, the balance and the settlement. It carries no schema version.

The scripts are Python with `openpyxl`, declared in a PEP 723 header so `uv run` needs no virtual environment. Both scripts and both fixtures are committed; the workbook copy stays gitignored.

What the randomization changes:

- Each water and electricity meter's monthly delta, and each water softener purchase (its unit price), is multiplied by a random factor between 0.85 and 1.15. Indexes are rebuilt from each meter's first previous index plus the new deltas (the first previous index is itself scaled by a factor, so no real index is committed; a zero stays zero; a previous index typed in a later month keeps its scaled gap with the month before), so they keep increasing, and rounded to whole litres (water) or whole kWh (electricity). Softener amounts keep two decimals.
- The internet bill is set to 30 every month.
- The heat pump maintenance is set to 169 in the months that already have one; the other months stay empty.

Everything else keeps its real value: unit prices and fees (public tariffs), end dates, occupant counts, tariff modes, the monthly tenant bill advance and the advances received.

## Continuous integration

`.github/workflows/pull-request.yml` runs the type check, lint, the tests with coverage, the build, the build test and the SonarCloud scan on every pull request. Since `main` only moves through merged pull requests, it guards what Netlify deploys; Netlify's build command only builds. Coverage has no fixed threshold: it is shown as a table in the job summary (`scripts/coverage-summary.mjs`), and the SonarCloud quality gate judges the coverage of the new code. `.github/workflows/sonar-scans-main.yml` runs the tests and the SonarCloud scan on every push to `main`, because the pull request scan never analyses `main` itself and its analysis would go stale.
