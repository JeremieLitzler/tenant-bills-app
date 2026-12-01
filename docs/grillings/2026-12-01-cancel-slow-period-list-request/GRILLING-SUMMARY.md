# Grilling summary - cancel a slow period list request (issue 207)

## Shared understanding

Issue #206 (closed as not planned) found that the period list network query can load for a long time before it fails, and only then does the cached list (#155) show. Issue #207 lets the user stop waiting. When a load of the list is still pending after 3 seconds, and a local copy exists, a `warning` toast "Le réseau répond lentement." appears with the action button "Afficher la copie locale". The button aborts the request with an `AbortController`, and the existing #155 fallback shows the cached list with the toast "Liste locale affichée.". If the request ends by itself first, the warning toast is dismissed.

The timer, the toast and the controller live in `loadPeriodIds` (`usePeriods.ts`), which passes an `AbortSignal` down through `loadPeriodIdsWithCopy` and `listPeriodIds` to `fetch`, so `src/sync` stays Vue-free. `notify` in `useToasts.ts` returns the toast id so `loadPeriodIds` can call `dismiss(id)` in a `finally`.

There is no hard timeout: the user decides. With no local copy, nothing is offered and the request keeps waiting, because a button promising a copy that does not exist is a false promise. The toast applies to every load, the reload on return online and the return to the list page included: while loading, the list page shows only "Chargement des périodes…" and hides the cached list, so the copy is never on screen during a load (Q4, reversed after the implementation, see below). After a cancel the list is refreshed only when the user reopens the page, in line with #155, which rejected a refresh button. Scope is the period list only, not the period pages.

## Decision index

- Settled before v01: scope is the period list only; no hard timeout; the toast shows after 3 seconds; this is a new issue.
- Q1, v01: the timer, toast and `AbortController` live in `loadPeriodIds`; the signal is passed down through `loadPeriodIdsWithCopy` and `listPeriodIds`.
- Q2, v01: `notify` returns the toast id, and `loadPeriodIds` dismisses the toast in a `finally`.
- Q3, v01: at 3 seconds, the cache is read first and the toast shows only if a copy exists; with no copy the request keeps waiting.
- Q4, v01, reversed: v01 decided that the toast is not shown during the reload on return online. The author found, on the built app, that coming back to the list after a cancel stayed on "Chargement…" with no toast, because the list page hides the cached list while loading. The toast is now armed on every load that has a copy.
- Q5, v01: after a cancel, the list is refreshed only when the page is reopened.
- Q6, v01: `warning` level, message "Le réseau répond lentement.", button "Afficher la copie locale", no timer; closing it with the cross leaves the request waiting.
- Q7, v01: unit tests only (aborted signal in `loadPeriodIdsWithCopy`; `loadPeriodIds` with fake timers).

## Rejected alternatives

- Q1: the timer in `loadPeriodIdsWithCopy` with a toast callback; not chosen, toasts and state belong to the composable.
- Q2: `dismissByMessage` in `useToasts.ts`; not chosen, the id is the toast's identity.
- Q2: leave the toast until the user closes it; not chosen, it leaves a false warning on screen.
- Q3: always show the toast and end on the error state with no copy; not chosen, the button would promise a copy that does not exist.
- Q4 (v01 answer, reversed): no toast on a reload; not kept, its premise ("the cached list is already visible") was false, since the list page hides it while loading.
- Q4 (reversal): keep the cached list visible during a reload and the toast on the first load only; not chosen, the author preferred dropping the check (less code, and the button then shows what the loading line hides).
- Q5: reload when the window regains focus; not chosen, it widens the scope.
- Q5: keep the error-style state with "Réessayer"; not chosen, the user chose the copy on purpose.
- Q7: add a Playwright test on a request that never answers; not chosen, it needs the route stubbing that #201 has not set up.

## Decided without being grilled

- The `listFromCopy` check that told a reload from the first load was removed with the Q4 reversal: `loadPeriodIds` always arms the toast (the copy check at 3 seconds and the guard against a second pending call stay). `listFromCopy` remains for the page's reload on return online.
  - Approved by the author ("go for A")
- If the request ends while the cache is being read at 3 seconds, no toast is shown (the check of the request's end comes after the read).
  - Correct
- The toast strings go in `src/i18n/fr.ts`. In `docs/design-system.md`, the warning toast with an action is not a new entry: the existing entry of the info toast with an action ("Recharger", "Installer") is rewritten as one entry, "a toast with an action button", covering both levels.
  - Feedback: the warning toast with an action is similar to the info toast with action; mutualize both.
- Implementation goes on the branch `feat/207-cancel-slow-period-list-request`, created for the round files.
  - Approved
