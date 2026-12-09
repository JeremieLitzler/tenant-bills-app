# Grilling round v06 — Estimated month sections (#197)

## Settled in v05

- Q18: the upgrade banner shows on every page, under the header.
- Q19: the `/upgrade` page has one button that upgrades every listed period, and a paragraph lists the periods impacted.
- Q19b: one component per version step, `UpgradePeriodFileFromV2ToV3` the only one today; a later step adds its own, run in order.
- Q20: the upgrade is one queued top-level patch `schemaVersion: 3` per period, through the existing queue (works offline).
- Q21: after the click, the home page, then a success toast (same cost as toast-then-home, since toasts are app-wide).
- Q22: write ADR 0013 "Period files are upgraded to a new schema version on the user's click, open periods only".
- Q23: create the follow-up issue for re-estimating a new tariff mode's registers at the end of the grilling, after you approve its text.

## Q24 - How the app knows which periods need the upgrade

The banner shows on every page (Q18), but today the app holds a period file only once a page loaded it: the home page loads every period's file (one per tile), a period page loads its own.

- a. From the files already loaded: after the home page, every period is known; a deep link to a period knows only that one, and its read-only notice (Q15) links to `/upgrade` anyway.
- b. At app start, load every period file to check its version, whatever the page.

➡️ Recommendation: a. No extra request; the home page is the usual entry, and the period notice covers the deep link. b adds one request per period on every start, closed ones included.

### Answer to Q24

on home page, we need to read all periods to identify the opened ones and filter from that the ones that needs an upgrade. on period page or month form page, the period is known so check the load period. I Know that contradicts a previous question where I said (show the banner on every page). If I sigin with the URL of a closed period, then the banner won't show, that's fine. Same for siging-in with a return URL to a v3 period. As soon as the user goes to home or an opened period in v2, the banner shows.

## Q18b - Where the banner shows, given Q24 (reopens Q18)

Q24 keeps a.: the banner uses the files already loaded. That kills "every page always knows", so Q18 "every page" narrows. What stays live: once the home page loaded every period, the app knows the v2 open periods. Then the user opens a v3 period, or a closed one.

- a. The banner stays on every page once known: it shows on that v3 or closed period page too, because the app still knows other periods need the upgrade.
- b. The banner shows only on the home page and on the pages of an open v2 period (period page, month form); never on a v3 or closed period page.

➡️ Recommendation: a. The banner reads one list held app-wide, the same on every page; b needs each page to decide whether it shows the banner. a also matches what you wrote: the banner shows "as soon as the user goes to home or an opened period in v2".

### Answer to Q18b

a. Once known, the banner shows on every page, v3 and closed period pages included.

## Q25 - The banner itself

```
┌──────────────────────────────────────────────────────────────┐
│ Des périodes doivent être mises à niveau.  [Mettre à niveau] │
└──────────────────────────────────────────────────────────────┘
```

- a. One line `role="status"` with a link to `/upgrade`; hidden on the `/upgrade` page itself.
- b. Your own wording or layout.

➡️ Recommendation: a.

### Answer to Q25

a. One line `role="status"` with a link to `/upgrade`, hidden on `/upgrade`.
