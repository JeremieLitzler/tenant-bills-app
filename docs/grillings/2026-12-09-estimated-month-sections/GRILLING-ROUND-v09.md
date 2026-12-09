# Grilling round v09 — Estimated month sections (#197)

## Settled in v08

- Q7b (reverses Q7): the estimated state gets a new key `estimatedKeys`, the array of the `<section>.<field>` keys still estimated. Q8f then dropped `estimated` from v3.
- Q7c: a non-empty `estimatedKeys` means the month is estimated; an empty one means it is not.
- Q7d: the last confirm writes `estimatedKeys: []`; a month without the key reads the same as `[]` (Q8f removed the `estimated: false` half).
- Q7e: a file holding `estimated: true` without `estimatedKeys` reads as every value the twelfth-month initialization estimates, as Q8 and Q8c settled; the banner already recommends its upgrade. The IndexedDB copy must live until the upgrade, because only it knows which indexes are still estimated.
- Q8e (reverses Q8c and takes back Q8's rejected option b for the upgrade): the v2 > v3 upgrade fills `estimatedKeys` from the IndexedDB copy and removes `estimated`. Your "B stays" could not be placed and is read as superseded by the rest of your answer.
- Q8f (reverses Q7b and Q7d): v3 drops `estimated`; `estimatedKeys` alone says whether the month is estimated, and every reader of `estimated` (closing, settlement state, period table badge) reads `estimatedKeys`. A v2 file keeps `estimated: true`.
- Q8d: `schemaVersion` becomes 3 with the opt-in upgrade of Q15 to Q26. The app keeps supporting v2; a later issue, done with v2 of the app, removes that support once "all clients had the notice for long enough".
- Q8g: the upgrade writes into `estimatedKeys` the indexes whose value still equals this device's IndexedDB copy, plus `heatPumpMaintenance.billedAmount`; without a copy, the full list.
- Q12b (reverses Q12): the IndexedDB `estimates` store stays in #197 and is dropped with IndexedDB version 5 by that later v2 issue.
- Q5b: typing a value equal to the estimate leaves it estimated; only "Confirmer" confirms it.

## Q16b - Closed v2 periods once v2 support goes

Q16 (v04): closed v2 periods stay v2 forever. Q8d: a later issue removes v2 support. Both cannot hold as written.

A closed period never holds an estimated month (closing is refused while one exists), so a closed v2 file has no `estimated` key: its content already reads as v3.

- a. The later issue removes only the v2 upgrade path (the read-only notice, the banner, the `estimated: true` reading, the IndexedDB store); the app still reads a closed v2 file, as its content is valid v3.
- b. The later issue also upgrades closed periods to v3 (reverses Q16).
- c. The later issue makes closed v2 periods unreadable.

➡️ Recommendation: a. Nothing in a closed v2 file differs from v3, so keeping it readable costs one version check; b reopens Q16 for no change of content.

### Answer to Q16b

b. The later issue also upgrades closed periods to v3 (reverses Q16 for that issue; in #197 closed periods stay v2).

## Q27 - The follow-up issue dropping v2 support

- a. Create it when this grilling ends, with the Q23 issue, after you approve its text: drop the v2 path of #197 (the read-only notice for v2, `UpgradePeriodFileFromV2ToV3`, the `estimated: true` reading) and the IndexedDB `estimates` store with version 5.
- b. No issue now.

➡️ Recommendation: a. Otherwise it lives only in this summary, like Q23's.

### Answer to Q27

b. No issue now.
