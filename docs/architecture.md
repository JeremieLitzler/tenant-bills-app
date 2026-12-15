# Architecture

Package manager, router and folder layout of the app (issue #4). None of these choices met the ADR bar: they are cheap to change before the scaffold grows. How shared state is held is in the "State" section below (issue #8), the message of each commit to the data repo in the "Data commits" section (issue #11), and how the period table is built is in the "Period table" section (issue #9).

What is tested, at which seam, and how the golden record fixture is produced: see `docs/architecture-tests.md`.

The environment variables the Netlify functions read, per environment, and how local development gets them: see `docs/environment-variables.md` (issue #10).

## Package manager and runtime

- pnpm, pinned through `"packageManager": "pnpm@12.19.0"` in `package.json` so Netlify's Corepack installs the same major as local development (Netlify's default is `10.x`). Bump it by hand when pnpm is upgraded locally.
- Node pinned with a `.node-version` file at the root, set to `24`.
- This differs from `french-gas-stations-scraper` (npm): its scripts and `netlify.toml` are adapted to `pnpm run ...`.

## Repository layout

One `package.json` at the repo root for the app and the Netlify functions; no workspace.

```
/
├── .node-version
├── package.json
├── netlify.toml
├── vite.config.ts
├── vitest.build.config.ts          # the build test, run after the build
├── GLOSSARY.md
├── docs/
├── netlify/
│   └── functions/
│       ├── github-auth-start/
│       ├── github-auth-callback/   # refuses logins outside the allowlist
│       ├── github-auth-logout/
│       ├── github-api-proxy/       # limited to the data repo
│       ├── github-data-check/      # tells a wrong data repo or branch from a missing folder (#104)
│       └── lib/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── layout/                 # app shell
│   │   └── ui/                     # shadcn-vue
│   ├── composables/
│   ├── domain/                     # Vue-free: formulas, period file types, patch apply, period totals and settlement
│   │   └── figures/                # the figures of each section, one file and one spec per section
│   ├── i18n/                       # fr.ts: every UI string, a plain typed object
│   ├── lib/                        # shadcn-vue's cn helper, safeRedirect, the gh_login cookie reader
│   ├── pages/                      # file-based routes
│   ├── router/
│   └── sync/                       # Vue-free: IndexedDB (patch queue, period copies, meter photos), attachmentsApi/meterPhotos (meter pictures), drainQueue(), loadPeriodWithCopy(), 409 rebase, SHA check
├── public/                         # PWA icons and favicon (generated from src/assets/app-icon.svg by scripts/generate-icons.mjs)
└── tests/
    ├── build/                      # the build test: reads dist/ after the build
    ├── helpers/                    # spec helpers (Netlify event builder)
    └── fixtures/                   # sheet values, example period files
```

- `src/domain/` and `src/sync/` import nothing from Vue, enforced by the `app/vue-free` block of `eslint.config.js` (guarded by `eslint.config.spec.ts`). The UI reaches `src/sync/` through two composables: `usePeriods.ts` (the loaded periods) and `useSaveQueue.ts` (the queue), which only `usePeriods.ts` imports.
- Imports are explicit: no auto-import plugin, so the lint rule above sees every Vue import.
- Types live with the code that owns them; there is no `src/types/`. Other folders (`utils/`, `services/`, ...) are created only when something needs them.
- Tests are colocated `*.spec.ts` files next to the code they test.
- UI strings are French and live in one plain typed object, `src/i18n/fr.ts`; components and composables import from it. No i18n library (decided in issue #28, replacing the earlier "inline in the components" line).
- The four functions are duplicated from `french-gas-stations-scraper` for now; a shared module is to be grilled in issue #14.

## PWA

`vite-plugin-pwa` (issue #89, spec F9 #36) makes the app installable and opens its shell offline. Registration type is `prompt`: a new version waits until the landlord clicks "Recharger" in the info toast `UpdatePrompt.vue` raises (issue #90), built on the plugin's `useRegisterSW`; the page is never reloaded by itself. `InstallPrompt.vue`, next to it, keeps the browser's `beforeinstallprompt` event and offers "Installer" in a persistent info toast once signed in (issue #204); a `success` toast confirms `appinstalled`. Safari on iOS fires no such event and is not tested: there is no install offer there.

- The service worker precaches the built app shell only: `index.html`, the hashed scripts and styles, the manifest and the icons. There is no runtime caching.
- Offline data comes from IndexedDB (see "State"), not from the worker. The "signed in" hint is a cookie, so the router guard passes offline.
- The Netlify functions (`/.netlify/functions/*`: sign-in, logout, the data proxy) are never cached and are excluded from the navigation fallback, so they always reach the server. Caching them would break sign-in.
- The identity (name, short name, description, theme and background colours `#115E59`, `lang: fr`, `display: standalone`, icons) comes from issue #88. The icons are generated from `src/assets/app-icon.svg`; the maskable one is the full-bleed brand colour with the artwork in the 80% safe zone.
- The build test (`docs/architecture-tests.md`) guards the manifest, the precache list and the function exclusion.

## Routing

`vue-router` 5 with file-based routing from `src/pages/`. Paths are in English, like the rest of the code.

- `/sign-in`: sign-in page, public.
- `/`: home page, listing the periods with their open or closed status. `/periods` redirects to `/` (router).
- `/upgrade`: lists the open schema v2 periods and upgrades them with one button (ADR 0013, #266); with none to upgrade it says so and links home.
- `/periods/[period]`: period table, `[period]` as `2026-2027`.
- `/periods/[period]/months/[month]`: "Saisie du mois", `[month]` as `2026-10`, the period file's own month identifier.
- `/periods/[period]/settlement`: settlement view.
- `/periods/[period]/print`: the Settlement statement (_Bilan de consommation et charges_) as a letter, reached by the "Imprimer en PDF" button of the settlement view (#244). Its "Imprimer" button calls `window.print()`: no PDF library, no server function, no generated file. The paper size, the margins and the browser's header and footer are the user's print dialog settings, and the PDF is the browser's "Save as PDF" destination. The print style (`print:hidden`) hides the buttons, the read-only notice, the app header, the sync badge and the toasts, so only the letter prints; the settlement view has no print style. The route sets the document title to `Bilan de consommation et charges - <period>` (the saved PDF's default name) and restores it on leaving. Its figures come from `settlementStatementFigures`, shared with the settlement view. Monthly detail is not printed. The landlord can upload a photo of each of the three meters (#247, ADR 0014, `useMeterPhotos`): resized in the browser (longest side 1600 px, JPEG quality 0.8), saved at `period-attachments/<period>/<meter>.jpg` in the data repo (`electricity`, `softened-water`, `non-softened-water`), and printed on page 2 (forced page break, none without a picture) with its label. Uploading needs a connection (the inputs are disabled with a message offline); the pictures already uploaded print offline from the IndexedDB `meter-photos` store. A closed period accepts uploads.
- Any other path: `src/pages/[...path].vue`, the shared `NotFound` component ("Page introuvable." and a link "Retour à la liste des périodes" to `/`), never a redirect. It is not public, so a signed-out visitor signs in first (#15). An unknown period or month reuses `NotFound` with its own message and link (#219, #220).

One global `router.beforeEach` guard requires a session on every route unless the page declares `meta: { public: true }`. Without a session, it redirects to `/sign-in?redirect=<path>`. A signed-in visitor who opens `/sign-in` is sent to `redirect` (or `/`), unless the page has an error to show. After the OAuth round trip, the callback function redirects straight to the asked page, so the sign-in page is only a button and the error messages.

## State

Settled in issue #8. No ADR: a Pinia setup store's body is the composable's body, so the choice is cheap to reverse.

Shared state is held in **singleton composables**, as in `french-gas-stations-scraper` (its ADR-002): module-level refs declared outside `useX()`, so every caller shares them. No Pinia.

### Periods: `src/composables/usePeriods.ts`

One module, the only one a consumer calls, with two functions over the same module-level state. It reaches `src/sync/` for the period files (`loadPeriodWithCopy()`, see "Local copies" below) and, for the queue, through `useSaveQueue.ts` (below).

```ts
// Collection-wide: the period list, the queue, the sync status.
usePeriods(): {
  periodIds: Readonly<Ref<string[]>>                 // files in the data repo, e.g. ['2025-2026', '2026-2027']
  listStatus: Readonly<Ref<'idle' | 'loading' | 'ready' | 'error' | 'misconfigured'>>  // state of the period list request
  loadPeriodIds(): Promise<void>                     // lists the periods folder; a 401 calls the session's expire()
  pendingCount: Readonly<Ref<number>>                // whole queue, shown in the app shell
  syncState: Readonly<Ref<'idle' | 'saving' | 'offline' | 'error'>>
  pendingCountFor(id: string): number                // gates "Rafraîchir" on one period
  periodsToUpgrade: ComputedRef<{ id: string; estimatedMonths: string[] }[]>  // open schema v2 periods among those loaded (ADR 0013)
  upgradePeriods(copiesByPeriod: Record<string, EstimateCopies>): Promise<void>  // queues one upgrade patch per period, then drains
  createPeriod(id: string, values: NewPeriodValues): Promise<void>  // tenantName, advance, heat pump estimate, start date
  clear(): void                                      // drops in-memory periods, keeps the queue
}

// "Nouvelle période": eligibility and the advance prefill, from the latest period in the list.
useNewPeriod(): {
  eligibility: Readonly<Ref<'loading' | 'allowed' | 'refused' | 'unknown'>>  // refused: no twelfth month yet; unknown: previous period not loadable
  suggestedAdvance: Readonly<Ref<number | undefined>>  // the previous settlement's next advance, estimated or actual
}

// One period, called by a page on setup with the [period] route param.
usePeriod(id: MaybeRefOrGetter<string>, options?: { checkRemote?: boolean }): {
  status: Readonly<Ref<'loading' | 'ready' | 'not-found' | 'error' | 'misconfigured'>>
  file: Readonly<Ref<ReadonlyPeriodFile | undefined>>  // local copy, queued patches applied (F3); read-only in code
  sha: Readonly<Ref<string | undefined>>              // kept for later writes
  problems: Readonly<Ref<PeriodFileProblem[]>>        // the "Validation" rules the file breaks: a code and the months at fault
  isReadOnly: Readonly<Ref<boolean>>                  // at least one problem: shown with a notice, never written
  refreshStatus: Readonly<Ref<'idle' | 'refreshing' | 'up-to-date' | 'updated' | 'failed'>>  // last "Rafraîchir"
  canRefresh: Readonly<Ref<boolean>>                  // ready and pendingCountFor(id) is zero
  refresh(): Promise<void>                           // compares the remote SHA, replaces the copy only if it differs
  figures: Readonly<Ref<PeriodFigures | undefined>>  // computed once from src/domain/
  isClosed: Readonly<Ref<boolean>>
  drainQueued(): Promise<void>  // sends the queue and gives each written period its new SHA; called by App.vue on app load and on `online`, never by a page
  setCell(month: string | null, field: string, value: unknown): Promise<void>  // enqueues a patch (ADR 0010), applies it to the loaded copy, drains; null month for a top-level value; throws when the period is not ready, read-only or closed
  initializeNextMonth(): void                        // copies the last month into a new one, one patch carrying the whole month (ADR 0007); the twelfth month also gets the estimate (docs/period-file.md, "The estimated twelfth month")
  close(): Promise<void>                             // "Clôturer la période": a top-level `closedOn` patch dated today (local); a failure is told by a toast
  canClose: boolean                                  // the five checks below all hold (and the file is not read-only)
  closeChecks: { notClosed, twelveMonths, allComplete, noneEstimated, notReadOnly: boolean } | undefined  // undefined until the twelfth month exists
  incompleteMonths: { month: string, sections: SectionName[] }[]  // the months failing `allComplete`, with their incomplete sections
  monthsWithoutAdvance: string[]                     // listed by the closing confirmation, never blocking
}
```

- Issue #45 built the loading half of `usePeriod(id)`: `status`, `file`, `sha` (kept for later writes), `problems` and `isReadOnly`. The rest of the interface above arrives with F3 (#30). A file breaking a rule of "Validation" in `docs/period-file.md` (`src/domain/validatePeriodFile.ts`) is `ready` with `isReadOnly` true; JSON not shaped like a period file (no `periodName` or `months`) is an `error`. A `ready` period is not fetched again, but a page passing `checkRemote` (the period and month pages) compares the remote SHA with the held one each time it opens the period, quietly, and pulls the file when they differ, unless edits are queued for it (#50); a `not-found` or `error` one is asked again on the next opening. The page is `src/pages/periods/[period]/index.vue`, a placeholder until F5 (#32).
- `createPeriod` needs the network (decided in #54): it sends the creation `PUT` at once and nothing is queued, so offline it rejects, and an existing period is refused (GitHub's 422 becomes `PeriodExistsError`, the remote file untouched). Creation queued as a whole-file create is left to a grilling under F9 (#36).
- Every period loaded so far is kept, keyed by its identifier, for the browser session. Periods are loaded lazily: initializing the twelfth month and `createPeriod` load the previous period themselves.
- The computed figures are computed once per period, in a `computed()` over `src/domain/`. The table, the form and the settlement view only read them.
- Views never write `file`. Every edit, estimate or close goes through the queue as a patch.
- Each page asks for its period on setup and shows a loader while `status` is `loading`. The router has no loading step and there is no `<Suspense>` orchestrator. One page reads one period, so the sibling race of the reference project's ADR-013 does not arise.
- Components call composables in setup, never in handlers: a composable that is not a singleton would break there.
- The sync status is app-wide, because one `drainQueue()` drains one queue across all periods. The app shell shows the pending-count badge on every route, so progress stays visible when you move from one period to another.

- The list comes from `listPeriodIds()` in `src/sync/periodsApi.ts`, which asks the proxy for `?path=periods`. A missing periods folder on an existing data repo and branch (GitHub 404, then `github-data-check` answering no cause) is an empty list, not an error; a wrong repo or branch is a configuration problem (#104, see "Data proxy" below). The list is shown by `src/components/periods/PeriodList.vue` on the home page `/`; each row (`PeriodListItem.vue`) loads its period with `usePeriod` to read `closedOn` (#80).

### Save queue: `src/composables/useSaveQueue.ts`

Settled in issue #48. The queue, the drain, the pending-count mirror (`pendingPatches.ts`) and the last error live here, apart from the loaded periods, because they change for their own reasons (#50 sync status, #51 sign-in drain, #52 409).

- `enqueue(patch)` stores the patch in IndexedDB and refreshes the per-period counts. `drain()` calls `drainQueue()` and resolves with the new SHA of every period written, even when another period failed. `lastError` holds the error of the last failed drain and is cleared by the next successful one; it is also written with `console.error`. `syncState` (`offline` when the browser is offline, else `saving` during a drain, else `error` while `lastError` is set, else `idle`) is read through `usePeriods().syncState` by the sync badge (`src/components/layout/SyncBadge.vue`), which `AppShell.vue` places in `main` just before the page, so it stays visible on mobile; the green `idle` bar hides after 5 s like a success toast (#272) while its `role="status"` region stays, and any other state stays shown; connectivity is `src/composables/useOnline.ts`. A 401 ends the session.
- It never touches the loaded periods. `usePeriod(id).setCell` is the only door for a consumer that edits: it refuses an edit when the period cannot be edited, enqueues the patch, applies it to the loaded copy, drains, and writes the new SHAs into the entries. Consumers never orchestrate the queue themselves; the one exception is `App.vue`, which calls `usePeriods().loadPendingCounts()` (the badge, and the gate of the SHA check) and `usePeriods().drainQueued()` on app load and when the browser comes back online (`useOnline().online`, the same ref the sync status reads), only when signed in (the sign-in trigger is #51's).

### Local copies (#49)

IndexedDB (`tenant-bills`, version 5, `src/sync/localDb.ts`) holds the patch queue, the `meter-photos` store (the meter pictures of the Settlement statement, ADR 0014), the `estimates` store, the `period-list` store and `period-copies`, the last remote file of each period with its SHA. `loadPeriodWithCopy(id)` (`src/sync/loadPeriod.ts`) reads the remote file and saves it as the copy; when the read fails for any reason except 401, 404 and a misconfigured proxy (offline, a 5xx), it returns the last copy instead, and `usePeriods` tells the landlord with an info toast ("L'application présente les données sauvegardées sur votre appareil."). Either way the queued patches are applied on top, so a reload shows unsaved edits; a file breaking a validation rule is read-only and gets no patches. A drain and "Rafraîchir" refresh the copy. The copy store is a cache: its failures are ignored. The list of period identifiers has its own cache, the `period-list` store (IndexedDB version 4, `src/sync/periodListCopy.ts`): `loadPeriodIdsWithCopy()` (`src/sync/loadPeriodList.ts`) overwrites it on each successful list load and, with the same fallback rule as a period, returns it when the read fails, and `usePeriods` tells the landlord with an info toast (the same toast, "L'application présente les données sauvegardées sur votre appareil."); a created period is added to it, and the list page reloads a displayed cache once when the browser comes back online (issue #155).

- Until F5 (#32) builds the table, the period page exposes `window.setCell(month, field, value)` in development only, to try an edit from the console.

### Data proxy: `netlify/functions/github-api-proxy`

Issue #44. One function forwarding three operations to the GitHub Contents API of `DATA_REPO`, with the token from the `gh_token` cookie:

- `GET ?path=periods` lists the periods folder; `GET ?path=periods/2026-2027.json` gets one period file (content and SHA).
- `PUT { path, message, content, sha? }` puts one period file; without `sha` GitHub creates it. `GET` of one file is called by `usePeriod` (#45); no `PUT` caller until F3 (#30) and F7 (#34).
- `GET ?path=period-attachments/2026-2027` lists one period's pictures, `GET ?path=period-attachments/2026-2027/electricity.jpg` returns the picture as binary, and a `PUT` to that file path writes it: only a `YYYY-YYYY` period, the three meter names and `.jpg` are accepted, the content must be a JPEG (else 415) of at most 2 MB (else 413). The commit message is `data(<period>): <meter> meter picture`.
- Only paths under `periods/` (and the picture paths above) are accepted (no empty, `.` or `..` segment, no backslash), and an `owner` or `repo` that is not `DATA_REPO` is refused with 403. The client does not need to send them.
- The branch is set from `DATA_BRANCH` on every request (`ref` on reads, `branch` on writes); a `ref` or `branch` sent by the client is ignored.
- No cookie, or GitHub answering 401 (the dead token cookie is then cleared): 401. GitHub's 404 and 409 are passed through. A missing or malformed `DATA_REPO` or `DATA_BRANCH`: 500 `{ "error": "misconfigured" }`. The cookie is checked before the configuration, so an anonymous request always gets 401 and never learns that the configuration is wrong; the app then shows the error toast `misconfiguredToast` (with the "Ouvrir Netlify" link) and the page's "Réessayer" button instead of the period list or page, and touches no local storage (a successful period read does save its copy, see "Local copies").

A well-formed but wrong `DATA_REPO` or `DATA_BRANCH` also makes GitHub answer 404, as a missing folder or file does (#104). So `loadPeriodWithCopy()` (on a `NotFoundError`) and `loadPeriodIdsWithCopy()` (on an empty list, which is how a missing folder reads) call `throwWhenDataLocationIsWrong()` (`src/sync/dataLocationCheck.ts`, a module of its own because it checks the configuration, not a period). It calls `netlify/functions/github-data-check`, which takes no input: with the token of the cookie it makes two status-only calls on `api.github.com`, the repo of `DATA_REPO` then the branch of `DATA_BRANCH`, and answers `{ "cause": "repo" | "branch" | null }` (`repo`: missing, or not visible to the token, GitHub answers the same; `branch`: only the branch is missing; `null`: both exist, so the folder or file is what is missing). A cause throws `MisconfiguredError` with `dataCause`; the status is `misconfigured`, the toast (`misconfiguredToastFor(cause)`) adds the line naming `DATA_REPO` or `DATA_BRANCH` (never its value), and no local copy is shown or overwritten. With no cause the reading stays (empty list, `NotFoundError`). A 401 of the check ends the session; any other failure of the check keeps the reading and is written with `console.error`. The queue drain, the refresh and the SHA lookups do not run the check, it is not cached, and a 404 of a `PUT` is not checked. The proxy is not involved.

### Theme: `src/composables/useTheme.ts`

Singleton `useTheme(): { mode: Readonly<Ref<'system' | 'light' | 'dark'>>, cycle() }` (#229). `cycle()` goes system > light > dark > system, stores a forced choice in `localStorage` under `themeMode` (the key is removed for `system`) and toggles `.dark` on `<html>`. The inline script in `index.html` reads the same key before the first paint, so the rule exists twice; blocked storage falls back to the system setting in both. The header button is in `AppShell.vue`.

### Session: `src/composables/useSession.ts`

```ts
useSession(): {
  login: Readonly<Ref<string | null>>   // GitHub login from the gh_login cookie, null when signed out
  isSignedIn: Readonly<Ref<boolean>>
  signIn(redirect?: string): void       // goes to github-auth-start
  signOut(): Promise<void>              // confirmation when patches are queued, then github-auth-logout
  expire(): void                        // called by the period state on a 401
  setPendingCountSource(source: () => number): void  // wired by the period state (F3)
}
```

- The "signed in" hint is the `gh_login` cookie: set by the callback next to the token, not HttpOnly, 8 hours, holding only the login (not a secret). The token sits in an HttpOnly cookie the app cannot read, and the app must open offline as a PWA, so it cannot ask a function at start-up; the guard reads the hint synchronously. It is only a hint (a visitor can set it), the token cookie is the truth, and a stale hint is corrected by the first 401. This replaces the IndexedDB hint of the original spec; F9 (#36) decides whether to keep the cookie or add an IndexedDB hint.
- `signOut()` clears the local state (including the `gh_login` cookie) even when the logout call fails offline; the HttpOnly token cookie then ends by itself after 8 hours.
- The sign-out confirmation reads a pending count that F3 wires through `setPendingCountSource()`; until then it is zero.
- The global `beforeEach` guard reads `isSignedIn` and is the only place holding the redirect rules between the app and `/sign-in`. The redirect rule for a path of this site exists twice, in `src/lib/safeRedirect.ts` and `netlify/functions/lib/redirect.ts`; sharing one pure file is planned with #39.

### Wiring between the two

- Dependencies are one-way: the period state imports the session state, never the reverse.
- On a 401 from the proxy, the period state calls `expire()`. It does not redirect.
- The app shell, mounted on every route, watches the session. When it turns signed-out, it re-runs the current route with `router.replace(route.fullPath)`, so the guard redirects. F3 adds the clearing of the periods held in memory.
- Queued patches survive a 401 and an explicit "Se déconnecter". Signing out while patches are queued asks for confirmation first ("N modifications pas encore enregistrées"). After the next sign-in, the periods are re-loaded from GitHub and the queued patches are re-applied on top.

### Sign-in round trip

The page and the login travel through the OAuth round trip as follows (issue #28):

1. The sign-in page sends the visitor to `github-auth-start?redirect=<path>`. Start stores a CSRF `state` and the requested path (only a path of this site: no scheme, no host, no `//`) in two short-lived `SameSite=Lax` cookies and redirects to GitHub.
2. `github-auth-callback` checks the `state`, exchanges the `code`, reads the signed-in `login` from `GET https://api.github.com/user`, and compares it, case-insensitively, with `ALLOWED_LOGINS`. Only an allowed login gets the `gh_token` cookie (HTTP-only, `SameSite=Strict`, `Secure` on https, 8 hours) and the `gh_login` hint cookie.
3. On success, the callback redirects to the asked path, or `/` when none was asked. On a refusal it redirects to `/sign-in?error=not-allowed|misconfigured|failed`. `failed` is the catch-all and covers a denied authorization, a `state` mismatch, a rejected `code` and an unreadable login.

## Data commits

Settled in issue #11. No ADR: the format only affects future commits in the data repo.

Each GitHub Contents API `PUT` writes one period file, so it is one commit in `JeremieLitzler/tenant-bills-data`. A drain holding patches for two periods makes one commit per period file. Author and committer are the signed-in GitHub user; only the message is set by the app.

### Drain commits

The subject is `data(<period>): <n> edit(s) in <where>`:

- `<n>` is the number of patches in the `PUT`, that is the distinct cells written, removals (`value: null`) included. A retyped cell replaces its patch in the queue, so it counts once. After a 409 rebase, the count stays the number of patches sent, even if the other device had already written the same value. One edit is `1 edit`, otherwise `edits`.
- `<where>` names a single month by its `YYYY-MM` key, or counts several months (`12 months`). Patches of the top-level values (`closedOn`, `monthlyTenantBillAdvance`, `heatPumpInvoiceEstimate`) add `settings`, after the months and joined with `and`.

```text
data(2026-2027): 1 edit in settings
data(2026-2027): 3 edits in 2026-10
data(2026-2027): 6 edits in 2 months
data(2026-2027): 4 edits in 2026-10 and settings
data(2026-2027): 7 edits in 2 months and settings
```

When more than one group is edited (several months, or months and settings), a plain-text body follows a blank line, with one `<group>: <n> edit(s)` line per month in period order, then one for settings:

```text
data(2026-2027): 7 edits in 2 months and settings

2026-10: 4 edits
2026-11: 2 edits
settings: 1 edit
```

- The twelfth month's estimate and "Clôturer la période" are ordinary patches: they drain with other edits and are counted like them. Closing alone reads `1 edit in settings`.
- A retried write after a 409 keeps exactly the same message; nothing marks the retry.
- A drain whose patches include a month initialization (a patch whose value is a whole month object, ADR 0010) uses the subject `data(<period>): initialize <YYYY-MM>`; any other edit queued with it is counted in the body as usual.

### Period creation commit

"Nouvelle période" creates the file with a `PUT` without `sha`, committed as `data(<period>): create period`, with no body. The values typed in the creation form (the monthly tenant bill advance, the heat pump maintenance split) are part of that commit and are not counted as edits. Edits typed afterwards go in later drains.

## Period table

Settled in issue #9, after a prototype of three versions in `prototypes/period-table/`. No ADR: swapping the table's rendering later touches one component and its line definitions, not the period file or the queue.

### Approach

The period table (F5) uses shadcn-vue's plain `Table` components (`src/components/ui/table/`), with rows built by our own code. No TanStack Table.

- The table keeps the spreadsheet's orientation: one row per line of a section, one column per month present in the file (up to twelve), plus a label column. That is transposed from TanStack's row model, which expects one data object per row. Right after the label column sits a read-only "Total annuel" column (not sticky, an uncomputable month counts as 0, see the provisional warning on the "Solde"): the advance line carries the advances total, and each section's tenant share total is on its header row, so a closed section still shows it. On a phone the column is a panel like a month, and a section header row also shows, once and sticky next to the label column, "Total annuel : <section total>".
- The shape is fixed (about 60 lines, up to 12 months). Sorting, filtering, pagination and row selection, TanStack's main features, go unused.
- In the prototype, TanStack was harder for sections (two grouping features, a column that exists only to group by, then filtered out of every row) and simpler for nothing. A plain `<table>` with Tailwind only was no simpler than the shadcn-vue components either, so those stay for one table style across the app.

### Rows and cells

- The rows come from a list of line definitions: section, key, French label, input or computed, and tariff mode for the electricity lines. Each section starts with a header row.
- One cell component renders every month cell. It reads the period's file and computed figures from `usePeriod(id)` and never writes: the table is read-only, and a month is edited in its "Saisie du mois" form (issue #148). No ADR: cheap to reverse.
- A cell shows its value as stored, or computed (read-only). Implausible values carry a warning (red ring, ⚠️, and a bubble with the explanation under the cell while it is selected) and are never blocked.
- The apply dialog (ADR 0007) lives in the form, not in the table.
- Every electricity row is always shown. In a month in `base`, the HC and HP cells are empty and styled as not applicable, and the reverse in `hchp`. The period file keeps the other mode's keys, but no formula of that month reads them.

### Keyboard and mouse

The table has a selection mode only: no cell can be edited. Neither shadcn-vue nor TanStack provides it: it is our own code.

- The table is a single Tab stop (ARIA grid pattern, `aria-activedescendant` on the table's container). Tab leaves it.
- The arrows move one cell up, down, left (previous month) or right (next month), stopping at the edges. They visit every month cell, computed or not (the Total column is skipped), and the section header rows too; the rows of closed sections are skipped. On a header row, right opens its section and left closes it. An arrow pressed with Alt, Ctrl or Meta is ignored, so Alt+Left and Alt+Right stay the browser's back and forward.
- Each section is closed on arrival; the common lines are always shown. A header row holds a button with `aria-expanded` (not a Tab stop). Enter or Space on the selected header row, or a click on its button, opens or closes the section. Closing the section of the selected cell moves the selection to its header row. The open sections live in the URL query `?open=electricity,internet` (unknown names ignored), shared with the form.
- Enter on the selected cell opens the "Saisie du mois" form of that cell's month, with the cell's field focused and its section open (route `/periods/<period>/months/<month>?field=<line id>`). On a computed cell, which has no field, the form simply opens.
- Mouse: a click selects a cell, and a double click selects it and opens the form the same way.
- Typing a character does nothing.

### Layout

- The month header and the label column are sticky. The label column has a fixed width.
- The table's scroll container has scroll padding matching the sticky header and label column, so the selected cell is never scrolled under them. Section titles are sticky inside their full-width header cell, so they stay visible when scrolling sideways.
- shadcn-vue's `Table.vue` renders a scroll container `div` around the `<table>`. Attributes fall through to that container, but its `class` prop goes to the `<table>`. The container's classes (height, scroll padding) are set by editing `Table.vue`, which is our code once added.
- The "Saisie du mois" form stays the phone screen for entering a month: touch is clumsy with a selection mode. On a phone, the table only needs to be readable. A CSS-only media query does that: a narrower label column with wrapped labels, each month column taking the rest of the width, and horizontal scrolling that snaps one month at a time.

### Prototype

`prototypes/period-table/` stays in the repo for a test on a phone. It is not part of the app: run it with `pnpm install` and `pnpm dev` from that folder, and switch versions with `?variant=shadcn|tanstack|native`.
