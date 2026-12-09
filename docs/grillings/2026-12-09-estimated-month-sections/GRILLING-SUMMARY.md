# Grilling summary — Estimated month sections (#197)

## Shared understanding

#197 started as a display bug: the water and electricity sections of the twelfth month showed the green check while holding only estimates, and which indexes were still estimated lived only in IndexedDB on the device that initialized the month. The issue asked for a visible estimated state, a confirm button per input, and the end of "Confirmer le relevé réel".

```mermaid
flowchart TB
    I[Twelfth month initialized] --> E["common.estimatedKeys = keys still estimated<br/>(indexes of the tariff mode + heat pump billedAmount)"]
    E --> F["Month form: each estimated input in warning color,<br/>under it: Saisissez la valeur réelle ou [Confirmer]"]
    F -->|Confirmer, or a different value typed| D["Key removed from estimatedKeys; after the last confirm, estimatedKeys: []"]
    E --> S[Section icon: hourglass instead of the check; a warning wins]
    E --> N[Notice on the month: call to scroll down]
```

The estimated state moves into the period file, as a new key `common.estimatedKeys`: the `<section>.<field>` keys still estimated on the twelfth month, such as `waterConsumption.mainMeter`. They are the current indexes of the month's tariff mode and, because the landlord knows the real bill by month 12, that month's heat pump `billedAmount`.

A non-empty `estimatedKeys` means the month is estimated; an empty or missing one means it is not. In v3, `estimated` is gone: every reader of it (closing, settlement state, period table badge) reads `estimatedKeys`.

Confirming, or typing a value different from the estimate, removes a key; typing the same value does not.

`monthCompleteness` is unchanged: only the form changes. An estimated input shows in warning color with the message "Saisissez la valeur réelle ou [Confirmer]" under it; its section shows the Lucide `hourglass` (ADR 0012) instead of the check, and a warning icon wins over the hourglass. The dialog goes; a notice with a call to scroll stays.

```mermaid
flowchart TB
    HP[Home page loads every period] --> B[App-wide list of open v2 periods]
    PP[Period page loads its own period] --> B
    MF[Month form page loads its own period] --> B
    B --> BN[Banner on every page once known, role=status, link to /upgrade]
    BN --> UP["/upgrade: paragraph listing the periods, one button"]
    UP --> Q["One queued patch per period: schemaVersion: 3,<br/>and on an estimated month estimatedKeys filled, estimated removed"]
    Q --> H[Home page, then success toast]
```

`schemaVersion` becomes 3 (Q8b: "With #197, it becomes 3"). Production data is at month 3, so no file holds an estimated month yet, but you used the bump to practise the question "if many users were to use the app, what's the upgrade strategy that the users can opt in whenever they decide?".

Open v2 periods are read-only until the user clicks the upgrade. In #197, closed v2 periods stay v2: they are not listed for the upgrade, the app reads them as they are without the `schema-version` notice, and nothing in them changes with v3 (closing is refused while an estimated month exists, so a closed file has no `estimated` key). A v2 `estimated: true` reads as every value the initialization estimates. The upgrade is app-wide (banner, `/upgrade` page, one button), runs one component per version step (`UpgradePeriodFileFromV2ToV3` today), and writes through the existing patch queue, so it works offline. On an estimated month it fills `estimatedKeys` from the device's IndexedDB copy (the indexes still equal to it, plus the heat pump amount), or the full list without a copy, and removes `estimated`. So the IndexedDB `estimates` store stays in #197. The app learns which periods need the upgrade only from the files it already loaded, so the banner appears once the home page or an open v2 period was visited.

A later issue, done with app version 2 once "all clients had the notice for long enough", drops schema v2 support: the schema v2 reading path and the IndexedDB store (version 5). That issue also upgrades the closed schema v2 periods to v3 (how: ADR 0013). An open schema v2 period never upgraded by then stays read-only. No issue is created for it now. On a tariff mode switch, #197 keeps today's behaviour; re-estimating the new tariff's registers is a follow-up issue created at the end of this grilling. Estimating any month stays in #20.

## Never grilled, decided to produce this summary

- In v3, the twelfth-month initialization writes `estimatedKeys` only (no `estimated`), and no longer writes the IndexedDB copy: the copy is needed only for months initialized before this change. `estimateCopies.ts` keeps its read for the upgrade (Q12b undid Q12's deletion).
  - Correct
- After the upgrade patch is queued, the app-wide list drops those periods at once (the local copy holds v3), so the banner disappears offline too.
  - Corrrect
- ADR 0013 also records that an upgrade step may change data, not only `schemaVersion` (Q8e), and that the v2 support goes in a later issue.
  - Correct
