# Grilling summary - period list available offline (issue 155)

## Shared understanding

Issue #155 asked how the period list should open offline, after #49 gave each period page a local copy and left the list out (`docs/implementation-feedbacks/2026-11-21-issue-49/GRILLING-SUMMARY.md`, Q1). The list now has its own cache: a `period-list` IndexedDB store (database version 4) holding the identifiers read at the last successful list load. When the list cannot be read for any reason except a 401, a 404 or a misconfigured proxy, the cached identifiers are shown with a new info toast, "Liste locale affichée.". With no cache the list keeps its error state.

The cache is the identifiers themselves, not a list derived from the period copies, because a period that was never opened has no copy and would be missing offline. Each successful load overwrites the cache, because the remote list is the truth and nothing deletes a period. The toast text is new, not "Copie locale affichée.", because that one names a period copy.

While the list page is open and displays the cache, it is reloaded once, when the browser comes back online (the trigger `App.vue` already uses to drain the queue). The list shows nothing more about the sync status: the app-wide badge and the toast already say it.

This was implemented in the branch of #90 (PR 203) at the user's request, in `src/sync/loadPeriodList.ts` and `src/sync/periodListCopy.ts`.

## Decision index

- Q1, v01: cache the list of period identifiers in its own IndexedDB store, written on each successful list load.
- Q2, v01: every successful list load overwrites the cache, and a successful period creation adds its identifier.
- Q3, v01: show the cached list with a new info toast, "Liste locale affichée.".
- Q4, v02: reload the list once when the network is back, while the list page displays the cache.
- Q5, v02: the list shows nothing more about the sync status.

## Rejected alternatives

- Q1: derive the list from the existing period copies; not chosen, a never-opened period would be missing offline.
- Q1: cache the list and also merge the copies' identifiers; not chosen.
- Q2: a successful load never removes cached identifiers; not chosen.
- Q3: reuse "Copie locale affichée."; not chosen, it names a period copy.
- Q3: show the cached list with no message; not chosen, it hides that the data may be stale.
- Q4: no reload, the cached list stays until the page is reopened; not chosen.
- Q4: a "Rafraîchir" button on the list while it displays the cache; not chosen.
- Q5: a persistent "Liste locale" line on the list; not chosen, the badge and the toast already cover it.

## Decided without being grilled

- The fallback rule is the one of a period page (#49): any failure except 401, 404 and misconfigured shows the cache; with no cache, the error state and its "Réessayer" button stay.
  - Approved
- A created period is added to the cache only when a list was already cached, so a first-ever creation never replaces a fuller list with one identifier.
  - Approved
- Period creation itself still needs the network (#54, #137); nothing offline was added for it.
- The reload on return online is a single reload per return, and only while the list displays the cache; a failing reload keeps the cached list (and its toast, shown once).
  - Correct
