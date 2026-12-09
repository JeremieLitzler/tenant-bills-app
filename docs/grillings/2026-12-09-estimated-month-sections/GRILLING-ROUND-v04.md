# Grilling round v04 — Estimated month sections (#197)

## Settled in v03

- Q10: the issue your Q9 note meant is #20; your question is discarded and #20 stays separate.
- Q8: a file holding `common.estimated: true` means every value the twelfth-month initialization estimates is still estimated (the indexes of the month's tariff mode and the heat pump amount). Reopened as Q8c below, because of Q8b.
- Q8b: `schemaVersion` becomes `3`. The upgrade is opt-in from the user interface: when the app sees a non-closed period whose `schemaVersion` is lower than the latest, it offers an upgrade; a new route loads a component `UpgradePeriodFileFromV2ToV3` that patches the file on a click. Production is at month 3, so no file holds an estimated month today. Goal: practice an upgrade strategy users opt in to whenever they decide.
- Q11: on a tariff mode switch, v1 clears the estimated indexes of the tariff no longer read and drops their ids from the list, as today. Re-estimating the new tariff's registers is a v2 enhancement (a follow-up issue).
- Q12: delete `src/sync/estimateCopies.ts` and its calls, and drop the `estimates` store with an IndexedDB version 5 upgrade.
- Q13: `GLOSSARY.md` now has **Estimated value** and the rewritten **Estimated month** (done).
- Q14: an estimated input shows the `hourglass` icon before it, with an "Estimé" label for screen readers.
- Q14b: the confirm button is a text button "Confirmer", accessible name "Confirmer l'estimation de <line label>" (you first picked the icon-only check, then changed it).
- Q6b: the notice gets a call to action inviting to scroll down; wording in Q6c.

## Reopened

- Q8 comes back as Q8c: with an explicit v2 > v3 upgrade, the conversion of `true` into a list can happen once in the upgrade instead of on every read.

## Q6c - The notice wording with a call to action

- a. "Ce mois contient des valeurs estimées, marquées ⌛ dans les sections ci-dessous. Faites défiler pour saisir chaque valeur réelle ou confirmer son estimation."
- b. Your own wording.

➡️ Recommendation: a. It names the sign to look for and says where to go.

### Answer to Q6c

"Ce mois contient des valeurs estimées, marquées ⌛ dans les sections ci-dessous. Faites défiler la page pour saisir chaque valeur réelle ou confirmer son estimation."

## Q8c - Where `estimated: true` becomes a list

- a. In the v2 > v3 upgrade: it writes the full list (Q8's rule) in place of `true`. A v3 file only ever holds a list, and the app reads only lists.
- b. On every read: the app keeps reading `true` as the full list, in v2 and v3 files alike.

➡️ Recommendation: a. The conversion runs once, where the version changes, and the reader keeps one shape. b keeps a v2 rule alive in the v3 code forever.

### Answer to Q8c

b. On every read.

## Q15 - A non-closed v2 period before its upgrade

Today a file whose `schemaVersion` is not the supported one gets the `schema-version` problem, which makes the period read-only with a notice.

```mermaid
flowchart LR
    L[Open v2 period loaded] --> R[Read-only + notice with link to the upgrade page]
    R -->|click Upgrade| U[Upgrade page] --> V3[v3 file, editable]
```

- a. Read-only, as today, and its notice links to the upgrade page.
- b. Editable as before, with the upgrade offered beside.

➡️ Recommendation: a. It reuses the existing `schema-version` path; b would let v3 code write v3 shapes (a list in `common.estimated`) into a v2 file.

### Answer to Q15

a. Read-only, and the notice links to the upgrade page.

## Q16 - Closed v2 periods

A closed period is read-only and can never hold an estimated month (closing is refused while one exists).

- a. They stay v2 forever: the app reads a closed v2 file without the `schema-version` notice, and never offers its upgrade.
- b. They are offered the upgrade too.

➡️ Recommendation: a. It matches your Q8b ("non-closed periods"); nothing in a closed file changes with v3.

### Answer to Q16

a. Closed periods stay v2 forever.

## Q17 - Where the upgrade is offered and its route

- a. Per period: the read-only notice on the period page (Q15) links to `/periods/<period>/upgrade`, which upgrades that one period.
- b. App-wide: one banner on the home page lists every period to upgrade and links to `/upgrade`, which upgrades them one by one.

➡️ Recommendation: a. With one open period at a time (two from mid-August to October), a per-period page is enough and fits the existing period routes.

### Answer to Q17

b. App-wide.
