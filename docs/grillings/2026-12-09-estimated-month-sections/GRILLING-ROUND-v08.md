# Grilling round v08 — Estimated month sections (#197)

## Settled in v07

- Q26: `/upgrade` with an empty list stays and shows "Toutes les périodes sont à jour" with a link to the home page.

## Reopened

- Q7 comes back as Q7b: during the summary review, you proposed keeping `common.estimated` as a boolean and adding `common.estimatedKeys`, the array of the keys still estimated. This reverses Q7 (v02), where `common.estimated` became the list; it is Q7's option b, rejected then because two keys can disagree.
- Q8b comes back as Q8d: `docs/period-file.md` says adding an optional property is not a breaking change, and Q8b's reason for v3 was the type change of `common.estimated`, which Q7b removes.
- Q5 comes back as Q5b: your Q5 answer ("show a confirm button") did not pick between its two options.

## Q7b - The shape of the estimated state in the period file

```json
"common": {
  "estimated": true,
  "estimatedKeys": ["waterConsumption.mainMeter", "heatPumpMaintenance.billedAmount"]
}
```

Each key is the `<section>.<field>` path of an estimated input in the period file.

- a. Your proposal: `estimated` stays `true`, and a new `estimatedKeys` holds the keys still estimated.
- b. Keep Q7: `estimated` becomes the list itself.

➡️ Recommendation: a, your proposal. Every reader of `estimated` (closing, settlement state, period table badge) keeps its boolean, and the key added is optional. The two keys can disagree only if a write sets one without the other, which Q7c rules out.

### Answer to Q7b

a. `estimated` stays `true`, and a new `estimatedKeys` holds the keys still estimated.

## Q7c - Keeping `estimated` and `estimatedKeys` in step

- a. Confirming or typing a different value removes the key from `estimatedKeys`; removing the last key removes `estimatedKeys` and `estimated` in the same patch. `estimated: true` without `estimatedKeys` (a file written before this change) reads as every value the twelfth-month initialization estimates (Q8, Q8c).
- b. Your own rule.

➡️ Recommendation: a. One patch writes both keys, so they never disagree in the file; the old-file reading stays as Q8 and Q8c settled it.

### Answer to Q7c

non empty estimatedKeys is equivalent to `estimated=true` ; empty estimatedKeys is equivalent to `estimated=false`.

## Q7d - What the file holds once the last estimated value is confirmed

Your Q7c rule ties the two keys together. It leaves open what is written when the last key leaves `estimatedKeys`. Today a month that is not estimated has no `estimated` key at all.

- a. Both keys are removed in the same patch. A missing `estimatedKeys` reads as empty, a missing `estimated` as `false`, as today.
- b. The patch writes `estimatedKeys: []` and `estimated: false`.

➡️ Recommendation: a. Every month that was never estimated already has neither key, so a confirmed month looks the same as them; b gives two shapes for "not estimated".

### Answer to Q7d

B, but the period files without the keys is equivalent to B.

## Q7e - A file holding `estimated: true` without `estimatedKeys`

A file written before this change has `estimated: true` on its twelfth month and no `estimatedKeys`. Your Q7c rule does not cover a missing `estimatedKeys`.

- a. As Q8 and Q8c settled: it reads as every value the twelfth-month initialization estimates (the indexes of the month's tariff mode and the heat pump amount), and the first confirm writes `estimatedKeys` with the remaining keys.
- b. It reads as empty: the month is no longer estimated.

➡️ Recommendation: a. It never shows a value as confirmed when it was not; b silently lifts the close block (as Q8 option c, rejected).

### Answer to Q7e

A, but the banner to upgrade will show so the banner should recommend to upgrade. And that brings the "when" the temp indexedDb value is removed > after the upgrade because if the month is estimated, the upgrade can only through the indexedDb temp value which keys are still estimated.

## Q8e - What the v2 > v3 upgrade writes for an estimated month

Your Q7e answer moves the conversion into the upgrade. This reverses Q8c (v04: `true` read as the full list on every read, the upgrade only changing `schemaVersion`), and takes back Q8's option b, rejected in v03, for the upgrade only.

The banner already shows for that open v2 period (Q24, Q18b), so it already recommends the upgrade.

Fact from `src/sync/estimateCopies.ts`: the IndexedDB copy holds the estimated **indexes** by line id (keyed `<period>|<month>`), not the keys still estimated, and not the heat pump amount (new in #197). Today's dialog lists the indexes whose value still equals the copy.

- a. The upgrade patch writes `schemaVersion: 3` and, on an estimated twelfth month, `estimatedKeys` = the indexes whose value still equals this device's IndexedDB copy, plus `heatPumpMaintenance.billedAmount`; without a copy, the full list (Q7e). Upgraded on another device, the month gets the full list, and the landlord confirms the values again.
- b. The upgrade writes only `schemaVersion: 3`; the full-list reading of Q7e stays forever.

➡️ Recommendation: a. You asked for it, and the v3 code then reads only `estimatedKeys`. Production is at month 3, so no file holds an estimated month today: the IndexedDB path covers a case that may never happen before every period is v3.

### Answer to Q8e

B stays. Using keys from the IndexedDb copy, fill `estimatedKeys` and remove `estimated`.

## Q8f - Does a v3 file keep the `estimated` key?

Your Q8e answer has the upgrade remove `estimated`. That reverses Q7b (`estimated` stays `true` beside `estimatedKeys`) and Q7d (the last confirm writes `estimatedKeys: []` and `estimated: false`). "B stays" could not be placed: Q8e option b ("only `schemaVersion: 3`") is the opposite of filling `estimatedKeys`.

- a. v3 drops `estimated`: `estimatedKeys` alone says whether the month is estimated (non-empty = estimated, empty or missing = not, Q7c and Q7d). The upgrade fills `estimatedKeys` from the IndexedDB copy and removes `estimated`. Every reader of `estimated` (closing, settlement state, period table badge) reads `estimatedKeys` instead. A v2 file keeps `estimated: true`, read as the full list (Q7e).
- b. v3 keeps both keys (Q7b, Q7d); the upgrade fills `estimatedKeys` and keeps `estimated: true`.

➡️ Recommendation: a. One key, one source of truth, as in Q7's reason; with the version bump the readers change anyway, and the v2 reading covers older files.

### Answer to Q8f

a. v3 drops `estimated`; `estimatedKeys` alone says whether the month is estimated. The upgrade fills `estimatedKeys` and removes `estimated`.

## Q8g - The upgrade of an estimated month: heat pump amount and no IndexedDB copy

Your Q8e answer fills `estimatedKeys` from the IndexedDB copy. The copy holds only the estimated indexes, and only on the device that initialized the month.

- a. `estimatedKeys` = the indexes whose value still equals the copy, plus `heatPumpMaintenance.billedAmount`. Without a copy (another device), the full list (Q7e): the indexes of the month's tariff mode and the heat pump amount.
- b. Your own rule.

➡️ Recommendation: a. The heat pump amount was never tracked as an estimate before #197, so it is still to confirm; without a copy, the full list never shows a value as confirmed when it was not.

### Answer to Q8g

a. Indexes still equal to the copy, plus the heat pump amount; without a copy, the full list.

## Q12b - When the IndexedDB `estimates` store goes (reopens Q12)

Q12 (v03) dropped the store with an IndexedDB version 5 upgrade, which runs at the first app start of the new build, before any period upgrade. Your Q7e answer needs the store until the upgrade. This reverses Q12.

- a. The period upgrade deletes that period's entry from the `estimates` store. The empty store stays on the device, and `estimateCopies.ts` keeps only its read and delete.
- b. Keep the store now and drop it with IndexedDB version 5 in a later release, once every device has upgraded.

➡️ Recommendation: a. It frees the data right after its last use, with no version change; an empty store harms nothing (Q12 option a).

### Answer to Q12b

B with the v2 issue I talked in the previous question.

## Q8d - `schemaVersion` with the Q7b shape

- a. `schemaVersion` still becomes `3`, and everything settled for the upgrade (Q15 to Q26) stands.
- b. `schemaVersion` stays `2`: an optional key added is not a breaking change. The opt-in upgrade (Q15 to Q26, ADR 0013) is dropped from #197.

➡️ Recommendation: a. b is the smaller change, but your Q8b goal was to practise an upgrade users opt in to, and Q15 to Q26 already settled it; b buys a much smaller #197 if you are ready to practise the upgrade on a later schema change instead.

### Answer to Q8d

the app needs to support v2. A latter issue (to add with v2 of the app) removes it as "all clients had the notice for long enough"

## Q5b - Typing a value equal to the estimate

Today, leaving an input whose text did not change saves nothing.

- a. The value stays estimated; only the "Confirmer" button confirms it.
- b. Typing the same value counts as a confirmation.

➡️ Recommendation: a. The form cannot tell a retyped identical value from an untouched one, so b needs extra input tracking; the button is one click.

### Answer to Q5b

a. The value stays estimated; only the "Confirmer" button confirms it.
