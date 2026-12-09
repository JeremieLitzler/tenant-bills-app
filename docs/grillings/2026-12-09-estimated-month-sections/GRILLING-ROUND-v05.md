# Grilling round v05 — Estimated month sections (#197)

## Settled in v04

- Q6c: the notice reads "Ce mois contient des valeurs estimées, marquées ⌛ dans les sections ci-dessous. Faites défiler la page pour saisir chaque valeur réelle ou confirmer son estimation." (your wording, written in v04).
- Q8c: the app keeps reading `common.estimated: true` as the full list (Q8's rule) on every read, in v2 and v3 files alike. So the v2 > v3 upgrade only changes `schemaVersion`.
- Q15: a non-closed v2 period is read-only, as today with the `schema-version` problem, and its notice links to the upgrade page.
- Q16: closed v2 periods stay v2 forever: read without the `schema-version` notice, never offered the upgrade.
- Q17: the upgrade is app-wide: a banner lists every period to upgrade and links to `/upgrade`, which upgrades them.

## Q18 - Where the upgrade banner shows

- a. On the home page only, above the period tiles. The period page's read-only notice (Q15) also links to `/upgrade`.
- b. On every page, under the header.

➡️ Recommendation: a. The home page is where the periods are listed, and the period page covers anyone who lands on a period directly.

### Answer to Q18

b. Every page.

## Q19 - The `/upgrade` page

```
Mettre à niveau les périodes
  2026-2027   version 2 > 3
  [Mettre à niveau]
```

- a. One list of the periods to upgrade and one button that upgrades them all.
- b. One button per period.

➡️ Recommendation: a. One click, as in your Q8b; with one or two open periods, a per-period choice buys nothing.

### Answer to Q19

A button for all, but a paragraph lists the periods impacted.

## Q19b - How the page picks the upgrade

- a. The page shows, for each listed period, the component of its version step: `UpgradePeriodFileFromV2ToV3` for a v2 file, the only one today. A later v3 > v4 adds its own component, and a v2 file then runs both in order.
- b. One generic component that only patches `schemaVersion` to the latest.

➡️ Recommendation: a. It is what you described, and it leaves room for a step that must also change data (a v2 step only patches the version).

### Answer to Q19b

a. One component per version step.

## Q20 - How the upgrade is written

- a. One queued patch per period, top-level `schemaVersion: 3`, through the same queue as the other edits (like `closedOn`). It works offline and is sent when the network is back.
- b. A direct whole-file write, online only.

➡️ Recommendation: a. It reuses the patch queue and its rebase on a conflict; b adds a second write path.

### Answer to Q20

a. Queued patch.

## Q21 - After the upgrade

- a. A success toast, then the home page.
- b. The page stays, showing "Toutes les périodes sont à jour".

➡️ Recommendation: a. The banner is gone from the home page, which shows the result.

### Answer to Q21

Home then toast if on par in complexity with a, otherwise a.

## Q22 - An ADR for the opt-in schema upgrade

It is surprising without context (why not migrate silently on read?), it is the result of a real trade-off, and every later schema change will follow it.

- a. Write ADR 0013 "Period files are upgraded to a new schema version on the user's click, open periods only".
- b. No ADR; `docs/period-file.md` describes it.

➡️ Recommendation: a.

### Answer to Q22

a. Write ADR 0013.

## Q23 - The follow-up issue for re-estimating a new tariff mode (Q11)

- a. Create it when this grilling ends, after you approve its text.
- b. No issue now.

➡️ Recommendation: a. Otherwise the "v2 enhancement" of Q11 lives only in this summary.

### Answer to Q23

a. Create it at the end of the grilling.
