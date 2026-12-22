# Period identity is the date-span file name, chained by `previousPeriodId`, never renamed

A period is identified by its file name stem `YYYY-MM-DD_YYYY-MM-DD` (#280): the start date of its first month and the end date of its twelfth month, found once, when the period is created, by applying the month end-date rule (`suggestedEndDate`) twelve times from the start date. That stem is the id used for the URL, the IndexedDB copy key, the meter picture folder and `periodName`. Each period file carries `previousPeriodId`, the id of the period before it, whoever the tenant is; the first period has no such key. This replaces the year pair (`2026-2027`) and the previous period guessed by subtracting a year from it.

The name is a prediction fixed at creation, never a statement of fact: the real end dates are typed month by month, and a period that stops early or whose twelfth month ends on another day keeps its name. The file is never renamed (a rename is a create plus a delete, leaves the next period's `previousPeriodId` dangling and moves the URL of a closed period), so the first month's `startDate` is locked once the period exists.

## Considered options

- **A GUID as `periodId`, inside the file or as the file name**: rejected. Opening a period would need a lookup that reads every file; the dates of two periods of one studio do not overlap, so the dates are unique already.
- **Rename the file at closing to the real end date**: rejected, see above.
- **A chain per tenant**: rejected for a chain per studio, because the meter indexes and the estimate carry over whoever lives in the studio. A change of tenant is left to a future feature.

## Consequences

- Existing files (`2025-2026.json`, `2026-2027.json`) move to the new names through the `/upgrade` page (schema 3 to 4, `UpgradePeriodFileFromV3ToV4`); see ADR 0013. For them the end in the name is the real `endDate` of the twelfth month when it exists, the rule otherwise.
- Old URLs (`/periods/2026-2027`) stop working after the migration, with no redirect.
- Schema v3 is discontinued, like the schema v2 code and the `estimates` store, in following issues.
