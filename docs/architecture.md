# Architecture

The structure decisions of the app that the code does not explain. None of them met the ADR bar: they are cheap to change before the scaffold grows.

Add a line here only for a reason or an invariant the code cannot show: why a choice beat another, a rule that spans several files, a gotcha no single file confesses. Name the file or test that already shows the fact first; when one does, leave the line out. Signatures, constants, versions, paths, status codes, message formats and issue numbers go stale in a doc: leave them to the code.

What is tested, at which seam, and how the golden record fixture is produced: see `docs/architecture-tests.md`.

The environment variables the Netlify functions read, per environment, and how local development gets them: see `docs/environment-variables.md`.

## Package manager and layout

- pnpm is pinned through `packageManager` in `package.json` so Netlify's Corepack installs the same major as local development (Netlify's default is `10.x`). Bump it by hand when pnpm is upgraded locally.
- One `package.json` at the repo root for the app and the Netlify functions; no workspace.
- `src/domain/` and `src/sync/` import nothing from Vue, enforced by the `app/vue-free` block of `eslint.config.js`. Imports are explicit, with no auto-import plugin, so that rule sees every Vue import. The UI reaches `src/sync/` through two composables: `usePeriods.ts` (the loaded periods) and `useSaveQueue.ts` (the queue), which only `usePeriods.ts` imports.
- Types live with the code that owns them; there is no `src/types/`. Folders such as `utils/` or `services/` are created only when something needs them. Specs are colocated `*.spec.ts` files.
- UI strings are French and live in one plain typed object, `src/i18n/fr.ts`. No i18n library.
- The four functions are duplicated from `french-gas-stations-scraper` for now; a shared module is for issue #14.

## PWA

- `vite-plugin-pwa` makes the app installable and opens its shell offline.
- Registration is `prompt`: a new version waits until the landlord clicks "Recharger" in the update toast. The page is never reloaded by itself.
- The worker precaches the built shell only, with no runtime caching. Offline data comes from IndexedDB (see "State"), and the "signed in" hint is a cookie so the router guard passes offline.
- The Netlify functions are never cached and are excluded from the navigation fallback: caching them would break sign-in. The build test guards this.
- Safari on iOS fires no `beforeinstallprompt` and is not tested, so there is no install offer there.

## Routing

- `vue-router` 5, file-based from `src/pages/`, which is the route list. Paths are in English.
- `/periods/[period]/print`: the Settlement statement as a letter. Its "Imprimer" button calls `window.print()`: no PDF library, no server function, no generated file. The paper size, the margins and the saved PDF are the user's print dialog settings. The route sets the document title (the saved PDF's default name) and restores it on leaving. Meter pictures: see ADR 0014.
- Any other path shows the shared `NotFound` component, never a redirect. It is not public, so a signed-out visitor signs in first. An unknown period or month reuses `NotFound` with its own message.
- One global `router.beforeEach` guard requires a session on every route unless the page declares `meta: { public: true }`, and redirects to `/sign-in?redirect=<path>`. After the OAuth round trip the callback function redirects straight to the asked page, so the sign-in page is only a button and the error messages.

## State

Settled in issue #8.

- Shared state is held in singleton composables: module-level refs declared outside `useX()`, so every caller shares them, as in `french-gas-stations-scraper` (its ADR-002). No Pinia: a setup store's body is the composable's body, so the choice is cheap to reverse.
- Views never write `file`. Every edit, estimate or close goes through the queue as a patch, and `usePeriod(id).setCell` is the only door for a consumer that edits: it refuses a period that is not ready, read-only or closed.
- The computed figures are computed once per period, in a `computed()` over `src/domain/`. The table, the form and the settlement view only read them.
- `createPeriod` needs the network: it sends the creation `PUT` at once and nothing is queued, so offline it rejects. Creation queued as a whole-file create is left to a grilling under F9 (#36).
- Each page asks for its period on setup and shows a loader while `status` is `loading`. There is no `<Suspense>` orchestrator, and one page reads one period, so the sibling race of the reference project's ADR-013 does not arise.
- Periods load lazily: initializing the twelfth month and `createPeriod` load the previous period themselves.
- Components call composables in setup, never in handlers: a composable that is not a singleton would break there.
- The sync status is app-wide, because one `drainQueue()` drains one queue across all periods. The app shell shows the pending-count badge on every route.

### Save queue and local copies

- The queue, the drain, the pending-count mirror and the last error live in `useSaveQueue.ts`, apart from the loaded periods, because they change for their own reasons (sync status, sign-in drain, 409). It never touches the loaded periods.
- Consumers never orchestrate the queue themselves. The one exception is `App.vue`, which loads the pending counts (the badge, and the gate of the SHA check) and drains on app load and when the browser comes back online, only when signed in. A 401 ends the session.
- Queued patches are applied on top of whatever file is loaded, remote or local copy, so a reload shows unsaved edits. A file breaking a validation rule is read-only and gets no patches, except that patches already queued for an open schema 3 file are still sent (`sendableProblems`).
- IndexedDB keeps the last remote file of each period with its SHA, and the list of period identifiers, as a cache whose failures are ignored. When a read fails for any reason except 401, 404 and a misconfigured proxy (offline, a 5xx), the app shows that copy with an info toast. 401, 404 and a misconfigured proxy never fall back to it.

### Data proxy and data location check

- `github-api-proxy` forwards the GitHub Contents API of `DATA_REPO` with the token from the `gh_token` cookie. It accepts only the paths under `periods/` and the meter picture paths (ADR 0014), deletes only the old `YYYY-YYYY` names (ADR 0015), refuses any other `owner` or `repo` with 403, and sets the branch from `DATA_BRANCH` itself, ignoring a `ref` or `branch` from the client. Its spec holds the exact rules.
- The cookie is checked before the configuration, so an anonymous request always gets 401 and never learns that the configuration is wrong. A missing or malformed `DATA_REPO` or `DATA_BRANCH` answers 500 `misconfigured`, and the app then shows an error toast with a retry button instead of the data, and touches no local storage.
- A well-formed but wrong `DATA_REPO` or `DATA_BRANCH` also makes GitHub answer 404, as a missing folder or file does, so a 404 alone cannot tell a misconfigured deploy from an empty data repo.
- So the loaders call `github-data-check` on a 404, or on an empty list (how a missing folder reads), to ask which one it is. A cause makes the status `misconfigured`, with no local copy shown or overwritten, and the toast names `DATA_REPO` or `DATA_BRANCH`, never its value. No cause keeps the plain reading. The check is not cached, and the queue drain, the refresh, the SHA lookups and a 404 of a `PUT` do not run it.

### Theme, session and sign-in

- Theme: the `themeMode` key in `localStorage` is read twice, by `useTheme.ts` and by the inline script in `index.html` before the first paint, so a change to the rule must be made in both. Blocked storage falls back to the system setting in both.
- The "signed in" hint is the `gh_login` cookie (not HttpOnly, only the login, 8 hours), set by the callback next to the token. The token cookie is HttpOnly so the app cannot read it, and the app must open offline as a PWA so it cannot ask a function at start-up: the guard reads the hint synchronously. It is only a hint, the token cookie is the truth, and a stale hint is corrected by the first 401. F9 (#36) decides whether to keep the cookie or add an IndexedDB hint.
- `signOut()` clears the local state even when the logout call fails offline; the HttpOnly token cookie then ends by itself after 8 hours.
- The redirect rule for a path of this site exists twice, in `src/lib/safeRedirect.ts` and `netlify/functions/lib/redirect.ts`; sharing one pure file is planned with #39.
- Dependencies are one-way: the period state imports the session state, never the reverse. On a 401 from the proxy the period state calls `expire()` and does not redirect; the app shell watches the session and re-runs the current route when it turns signed-out, so the guard redirects.
- Queued patches survive a 401 and an explicit sign-out, which asks for confirmation when patches are queued. After the next sign-in the periods are re-loaded from GitHub and the queued patches re-applied on top.
- Sign-in round trip: `github-auth-start` stores a CSRF `state` and the requested path (a path of this site only) in short-lived cookies. `github-auth-callback` checks the `state`, reads the signed-in login and compares it, case-insensitively, with `ALLOWED_LOGINS`: only an allowed login gets the `gh_token` and `gh_login` cookies. A refusal redirects to `/sign-in?error=not-allowed|misconfigured|failed`, where `failed` is the catch-all (denied authorization, `state` mismatch, rejected `code`, unreadable login).

## Data commits

- Settled in issue #11. No ADR: the format only affects future commits in the data repo.
- Each GitHub Contents API `PUT` writes one period file, so it is one commit in `JeremieLitzler/tenant-bills-data`: a drain with patches for two periods makes one commit per file. Author and committer are the signed-in GitHub user; only the message is set by the app.
- The message formats are documented at the top of `src/domain/commitMessage.ts` and pinned by its spec.
- The schema v3 to v4 upgrade (`src/sync/upgradeToV4.ts`) writes and deletes outside the queue, one commit per file or picture: `chore(schema-upgrade): add new v4 file`, `chore(schema-upgrade): discontinue v3 file`, `chore(schema-upgrade): add moved meter picture` and `chore(schema-upgrade): discontinue moved meter picture`.
- The values typed in the "Nouvelle période" form are part of the creation commit and are not counted as edits.

## Period table

- Settled in issue #9, after a prototype of three versions (`prototypes/period-table/`, whose README says how to run it). No ADR: swapping the table's rendering later touches one component and its line definitions, not the period file or the queue.
- The table uses shadcn-vue's plain `Table` components, with rows built by our own code. No TanStack Table: the shape is fixed (about 60 lines, up to 12 months), so sorting, filtering, pagination and row selection would go unused, and in the prototype TanStack was harder for sections (two grouping features, a column that exists only to group by) and simpler for nothing. A plain `<table>` with Tailwind only was no simpler than the shadcn-vue components, so those stay for one table style across the app.
- The table keeps the spreadsheet's orientation: one row per line of a section, one column per month, which is transposed from TanStack's row model (one data object per row).
- The table is read-only, with a selection mode only: no cell can be edited, and a month is edited in its "Saisie du mois" form. That form stays the phone screen for entering a month, because touch is clumsy with a selection mode; on a phone the table only needs to be readable. Neither shadcn-vue nor TanStack provides a selection mode, so it is our own code.
- The open sections live in the URL query, shared between the table and the form (`useOpenSections.ts`).
