# The period file

Each period is one JSON file in the data repo `JeremieLitzler/tenant-bills-data`, at `periods/YYYY-MM-DD_YYYY-MM-DD.json`, or `periods/YYYY-YYYY.json` for a file from before schema v4 (ADR 0015; ADR 0010 for the one file per period, ADR 0007 for the months). It stores inputs only; every delta, share, bill and balance is computed (ADR 0008). Example: [`docs/examples/2026-2027.json`](examples/2026-2027.json). The formulas that consume these inputs are in [`docs/reference/sheet-formulas.md`](reference/sheet-formulas.md), the user journeys in [`docs/scenarios.md`](scenarios.md).

## Top level

```json
{
  "schemaVersion": 4,
  "periodName": "2026-09-14_2027-09-12",
  "previousPeriodId": "2025-09-14_2026-09-12",
  "tenantName": "Jane Smith",
  "landlordName": "John and Mary Smith",
  "monthlyTenantBillAdvance": 70,
  "heatPumpInvoiceEstimate": 154,
  "closedOn": "2027-10-11",
  "months": [ ... one to twelve month entries ... ]
}
```

- `schemaVersion`: integer, currently `4`, bumped on any breaking change. Schema v4 names the period after its date span and adds `previousPeriodId`. "Nouvelle période" writes v4; an open schema v3 file is read-only until the landlord upgrades it (patches queued before that are still sent and saved as v3), a closed one is read as it is. Schema v3 drops `common.estimated` for `common.estimatedKeys`. An open schema v2 file is read-only until the landlord upgrades it from the `/upgrade` page (ADR 0013, `UpgradePeriodFileFromV2ToV3`); a closed schema v2 file is read as it is. An open schema v2 file that breaks another rule too is not upgraded: the `/upgrade` page names it and queues nothing for it. The upgrade is one patch per period (`upgradeFromV2ToV3`) that sets `schemaVersion: 3` and, on an estimated month, writes `estimatedKeys` and removes `estimated`: the indexes still equal to this device's IndexedDB copy plus the heat pump `billedAmount`, or every value the initialization estimates when the device has no copy. The step from v3 to v4 (`UpgradePeriodFileFromV3ToV4`, ADR 0013) then renames every period, open and closed, once none is below v3: it writes the new file (`periodName`, `previousPeriodId`, `schemaVersion: 4`, nothing else changed), moves the meter pictures and deletes the old ones and the old file. It stops, deleting nothing of that period, when an old file or picture differs from its copy.
- `periodName`: from schema v4 (#280, ADR 0015), `"YYYY-MM-DD_YYYY-MM-DD"`, the same as the file name (`periods/2026-09-14_2027-09-12.json`): the first month's `startDate` and the end date of the twelfth month, found at creation by applying the month end-date rule twelve times (for an existing period, the real `endDate` of its twelfth month when it exists). The name is never changed afterwards, even if the real dates differ, and the first month's `startDate` is locked. Before v4 it was `"YYYY-YYYY"`, the start year and the next one; both forms open until schema v3 is discontinued. The screens, the printed statement and the messages show a date-span name as `14/09/2026 - 12/09/2027`, and an old name as it is. A period starts in any month, following the tenant's entrance.
- `previousPeriodId`: from schema v4, the id (the `periodName`) of the previous period of the studio, whoever the tenant is. Omitted in the first period. "Nouvelle période" sets it to the last period of the list, so the periods form a chain in chronological order. When present it matches the id pattern and differs from the period's own id; the other file is not checked.
- `tenantName`: a label shown in the period header and on the settlement page, never used in a calculation.
- `landlordName`: free text, may name two people, shown on the Settlement statement, never used in a calculation. Asked when the period is created (may stay empty, the print page then warns), copied to the next period by "Nouvelle période" (editable there), and edited in the period settings while the period is open. The value may be empty (`""`): a file written by this version always carries the key, `""` when no name is known (also when the field is cleared in the period settings, the key is never deleted). A file written before the key existed still loads, is never rejected for lacking it, and stays untouched until it is saved. Adding an optional property is not a breaking change, so `schemaVersion` does not change for it.
- `monthlyTenantBillAdvance`: the expected monthly tenant bill advance, one value for the period. Required when the period is created. "Nouvelle période" prefills it with the previous period's next advance, CEIL(total tenant shares / 12), as shown at that moment (estimated or actual); it is not updated afterwards.
- `heatPumpInvoiceEstimate`: the annual heat pump amount asked when the period is created (can be 0). Each month's `heatPumpMaintenance.billedAmount` is filled from it when the month is initialized.
- `closedOn`: `"YYYY-MM-DD"`, the date "Clôturer la période" was pressed. Absent while the period is open.
- `months`: one to twelve entries, in order, each added when the landlord initializes the next month. The user interface shows only the months present in the file.

## The period status

The status is computed, never stored (ADR 0008), from the period's own file only (`closedOn` and the month count), never from the previous or the next period. The four statuses are defined in `GLOSSARY.md`: Draft period, Ongoing period, Ending period and Closed period.

The settlement state is a second, independent machine, computed from the same file (`settlementState`). It shares only `closedOn` with the status:

```mermaid
stateDiagram-v2
    direction LR

    state "periodStatus" as PS {
        [*] --> draft : created (first month)
        draft --> ongoing : second month exists
        ongoing --> ending : twelfth month exists
        draft --> closed : closedOn set
        ongoing --> closed : closedOn set
        ending --> closed : closedOn set
    }

    state "settlementState" as SS {
        [*] --> provisional : fewer than twelve months
        provisional --> estimated : twelfth month estimated
        estimated --> read : reading date typed
        provisional --> read : reading date typed
        provisional --> final : closedOn set
        estimated --> final : closedOn set
        read --> final : closedOn set
    }
```

## A month entry

```json
{
  "month": "2026-10",
  "common": { "startDate": "2026-09-12", "endDate": "2026-10-11" },
  "waterConsumption": {},
  "waterTreatment": {},
  "waterSoftener": {},
  "electricity": {},
  "internet": {},
  "heatPumpMaintenance": {}
}
```

- `month`: `"YYYY-MM"`, the calendar month in which the month's consumption window starts, set when the month is initialized and never edited afterwards. It identifies the month in the patch queue.
- The seven section objects are always present, in this order, even when empty.
- A month is complete when every input it requires is present. This is computed, never stored; it drives the highlights of the missing inputs.

## Copy, edit and apply

- When the landlord initializes the next month, the app copies into it every value marked `inherited` below, as stored, and sets each `...Previous` index to the previous month's current index. Values marked `not-inherited` start empty, and current indexes are never copied.
- The new month's `startDate` is the previous month's `endDate`; its `endDate` is prefilled by the app.
- A month is read exactly as stored. An absent key means "not typed yet", and any stored number, `0` included, means "typed".
- Editing a past month does not change the later months. After an edit of an inheritable value, one Yes/No dialog offers to apply the new value to all the following months. After an edit of a current index, the same mechanism offers to set the next month's previous index.
- A figure whose input is absent is uncomputable, shown as "—", never as zero.
- All values can be changed until the period is closed.

## Values

- Numbers are stored as typed, with no rounding.
- Water indexes are in litres, as integers (`533117` for 533.117 m³); the app shows m³.
- VAT is a multiplier: `1.055` for 5.5 %.
- Dates are `"YYYY-MM-DD"` strings.
- Enums are lowercase strings.

## Keys per section

Each key is marked `inherited` or `not-inherited`. A key ending in `Previous` is the previous index of the meter of the same name.

A section is complete when every key listed under it is present, `0` counting as present, except `estimated` and the exceptions below; a month is complete when its seven sections are (`monthCompleteness`). The electricity section needs only the registers of the month's `tariffMode` (`base`: `mainBase`, `studioBase`, their `Previous` keys and `kwhPriceBase`; `hchp`: the Hc and Hp registers of both meters, their `Previous` keys, `kwhPriceHc` and `kwhPriceHp`). The water softener is complete when empty or when `quantity` is `0`; a non-zero `quantity` also needs `unitPrice` and `description`.

### `common`

- `startDate` (not-inherited): the date "Du", the previous month's `endDate`. The first month's `startDate` is typed when the period is created and locked afterwards: the app never edits it.
- `endDate` (not-inherited): the date "Au", the day the meters are read. It closes the month's window for every section.
- `landlordOccupants`, `tenantOccupants` (inherited): occupant counts.
- `tenantBillAdvance` (not-inherited, starts at `0`): the amount the tenant actually transferred that month.
- `estimatedKeys` (not-inherited, optional): the `<section>.<field>` keys of the values still estimated on the twelfth month (`waterConsumption.mainMeter`, `heatPumpMaintenance.billedAmount`), written when the month is initialized. "Confirmer", or a saved value different from the estimate, removes a key; the last removal leaves `[]`. A month with a non-empty list is estimated, and closing the period is refused while one is.
- `estimated` (schema v2 only, removed by the upgrade to v3): `true` on an estimated twelfth month, read as every value the initialization estimates. A present `estimatedKeys` wins over it.

### `waterConsumption`

- `mainMeter`, `studioUnsoftenedMeter`, `studioSoftenedMeter` (not-inherited): current indexes, in litres.
- `mainMeterPrevious`, `studioUnsoftenedMeterPrevious`, `studioSoftenedMeterPrevious` (copied from the previous month's current index): previous indexes, in litres.
- `pricePerM3`, `resourceWithdrawalFee`, `drinkingWaterFee`, `networkPerformanceFee` (inherited): prices per m³.
- `subscription` (inherited): the monthly subscription.
- `vat` (inherited).

### `waterTreatment`

The indexes are those of `waterConsumption`; they are not stored twice.

- `monthlySubscriptionDistributor`, `monthlySubscriptionCommunity` (inherited): the collection subscription, split by occupant counts.
- `collectionConsumptionDistributor`, `collectionConsumptionCommunity`, `sanitationPerformance` (inherited): prices per m³.
- `vat` (inherited).

### `waterSoftener`

At most one purchase per month; several purchases are summed into one. A month without a purchase has an empty object, and is complete.

When a key is typed, the form validates (an error, not a file problem): a `quantity` of `0` is complete; a non-zero `unitPrice` with a zero `quantity` is refused; a non-zero `quantity` requires a `unitPrice`; when both are non-zero, `description` is required.

- `description` (not-inherited), `quantity` (not-inherited), `unitPrice` (not-inherited).

### `electricity`

- `tariffMode` (inherited): `"base"` or `"hchp"`. Only the registers of the mode are required and summed; the keys of the other mode are kept and ignored.
- `subscriptionUnit` (inherited): `"day"` (the number of units is the number of days between `startDate` and `endDate`) or `"month"` (one unit).
- `mainBase`, `mainHc`, `mainHp`, `studioBase`, `studioHc`, `studioHp` (not-inherited): current indexes, in kWh.
- the same six keys ending in `Previous` (copied from the previous month's current index): previous indexes.
- `excisePerKwh` (inherited): the CSPE / excise rate.
- `kwhPriceBase`, `kwhPriceHc`, `kwhPriceHp` (inherited): prices excluding tax.
- `subscriptionPerUnit` (inherited): subscription per day or per month, excluding tax.
- `ctaTax` (inherited): the CTA amount.
- `vat` (inherited).

### `internet`

- `billedAmount` (inherited): the monthly bill, one number.

### `heatPumpMaintenance`

- `billedAmount` (not-inherited): the amount charged that month. When a month is initialized, the app fills it from `heatPumpInvoiceEstimate`: ROUND(annual / 12, 2) for the first eleven months and the remainder in the twelfth. The user can edit it, for example to the real invoice. The tenant pays the whole bill, so the section's header row shows its period total in the Total column (the section has no `tenantShare` line).

## Closing a period

- "Clôturer la période" is enabled when the twelve months exist, every month is complete and none is estimated. The confirmation lists the months whose `tenantBillAdvance` is `0`, without blocking, and requires ticking that the period's water bills were received and typed (ADR 0011).
- A closed period is read-only and cannot be reopened. A patch queued before the close reached the file still applies, and the app flags it.
- "Nouvelle période" is refused, the previous period being the last period of the list, in this order: when a period of the new name exists; while any period is below schema 4 (the message points to `/upgrade`); while the previous period's twelfth month is neither estimated nor read; when the start date is before the end date of that month (the same day is accepted, the periods meet on it). Without a previous file, it is allowed.
- For the twelfth month's estimate, the previous period is the one named by the file's `previousPeriodId`. A file without the key (schema v3) falls back to the id one year earlier (`2026-2027` > `2025-2026`, `2026-2026` > `2025-2025`); any other id has no previous period. A missing previous file is not an error.

## The estimated twelfth month

- When the twelfth month is initialized, the app writes an estimated current index for each meter into the new month entry and lists the keys written, plus the heat pump `billedAmount`, in `common.estimatedKeys` (scenario Case 6): the eleventh month's current index plus the meter's delta in the previous period's twelfth month, or in this period's eleventh month when that delta is missing.
- The delta is a total per meter: HC + HP when the source month was in `hchp`. When the twelfth month is in `hchp`, the total is split 30 % HC, 70 % HP; in `base`, it goes to the Base register.
- The month form shows each estimated input with the warning color, the hourglass and "Saisissez la valeur réelle ou Confirmer"; a section holding one shows the hourglass instead of the check (a warning icon wins).

## Patches

A patch (ADR 0010) is `{ period, month, field, value }`:

- `field` is `"<section>.<key>"`, for example `"electricity.ctaTax"`; the queue key is `<month>|<section>.<key>`.
- A top-level patch is `{ month: null, field: "<key>" }`, for example `closedOn`.
- Initializing a month is `{ month: "<YYYY-MM>", field: "month", value: <the whole month object> }`; it appends the month.
- `value: null` removes the key, except for `common.tenantBillAdvance`, which is set to `0`.

## Validation

The app opens a file read-only, and refuses to write it, when:

- `schemaVersion` is unknown, newer than `4`, older than `2`, or `2` or `3` on an open period (a closed schema v2 or v3 file is valid);
- `months` is empty, holds more than twelve entries, or its `month` values are not a `"YYYY-MM"`, not unique or not in order;
- a month lacks one of the seven sections;
- a water index is not an integer;
- a month's `common.estimatedKeys` is present and not a list of strings;
- `closedOn` is present and not a `"YYYY-MM-DD"` date;
- `previousPeriodId` is present and is not a period id (`YYYY-MM-DD_YYYY-MM-DD` or `YYYY-YYYY`), or is the file's own `periodName`;
- a month's `endDate` is before its `startDate` (when both are valid dates).

A month whose `electricity.tariffMode` is not `"base"` or `"hchp"`, or whose `electricity.subscriptionUnit` is not `"day"` or `"month"`, is only a warning: the file stays writable, the page lists the warning, and typing the value in the month clears it.

The page names the months at fault in each of these messages, except for `schemaVersion`, `closedOn`, `previousPeriodId` and a wrong number of months, which concern no month.

## Writing

Two-space indentation, keys in the order of this document with each `...Previous` key placed right before its current key (as in the example), and a trailing newline, so each commit's diff shows only the edited cells.
