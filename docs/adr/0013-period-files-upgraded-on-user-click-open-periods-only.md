# Period files are upgraded to a new schema version on the user's click, open periods only

When a feature raises `schemaVersion`, the app rewrites an open period file to the new `schemaVersion` only when the user clicks the upgrade.

An open period with an older `schemaVersion` is read-only, and its `schema-version` notice links to the app-wide `/upgrade` page. A one-line banner (`role="status"`, on every page once the app knows a period needs the upgrade, hidden on `/upgrade`) links to the same page.

That page lists the periods to upgrade in a paragraph and offers one button for all of them. The click runs one component per version step, in order (`UpgradePeriodFileFromV2ToV3` for #197), queues one patch per period through the existing patch queue, so the upgrade works offline, then opens the home page and shows a success toast. With no period to upgrade, the page shows "Toutes les périodes sont à jour" with a link to the home page.

In #197, closed periods keep their version; the later issue that drops schema v2 support upgrades them too, and decides there whether that upgrade waits for a click. "Open periods only" in the title holds for #197. The app learns which periods need the upgrade only from the files it already loaded: the home page loads every period, a period or month page loads its own.

A step may change data, not only `schemaVersion`. From schema v2 to v3, an estimated month gets `common.estimatedKeys`, filled from the device's IndexedDB copy of the estimates (the indexes still equal to it, plus the heat pump `billedAmount`), or with every value the initialization estimates when the device has no copy, and loses `common.estimated`.

## Schema 3 to 4 (#280, ADR 0015)

The step `UpgradePeriodFileFromV3ToV4` is an exception to the rules above. It renames each period file (and moves its meter pictures), which a cell patch cannot do, so it is not queued: it writes directly through the proxy (a new narrow DELETE for the old `YYYY-YYYY` names), works online only, and refuses to run while a patch is pending. It also upgrades the closed periods, outside the closed-period guard and without the "edited after close" marker. Its commits in the data repo are `chore(schema-upgrade): add new v4 file` and `chore(schema-upgrade): discontinue v3 file`; the moved meter pictures have their own messages.

It is offered once no period is below schema v3, after the landlord confirms that the other devices have nothing left to save. `/upgrade` reads the list and every period file itself, and the banner also shows for any schema v3 period. An open schema v3 period is read-only, but patches queued for it before that are still sent, otherwise they would block the step forever. Every run replays the whole step, so a second click finishes an interrupted one, unless an old file or picture and its copy differ: the step then deletes nothing of that period, and the landlord settles it in the data repo. The device then drops what it kept under the old ids.

## Considered options

- **Upgrade every file silently when the app loads it**: rejected. The goal of #197 is to practise an upgrade users opt in to whenever they decide.
- **A per-period route `/periods/<period>/upgrade`, one button per period**: rejected for one app-wide page and one button.
- **A direct whole-file write**: rejected, it works online only; the patch queue already handles offline writes and rebase.
- **A generic component patching straight to the latest version**: rejected for one component per step, each small and testable alone.
- **Loading every period file at app start to find the periods to upgrade**: rejected; a deep link to a closed or upgraded period shows no banner, which is fine.

## Consequences

- The app keeps reading the previous schema version for as long as it supports it: in #197, a schema v2 open period is shown read-only, a schema v2 closed period is read as it is, without the `schema-version` notice, and `common.estimated: true` reads as every value the initialization estimates.
- The IndexedDB `estimates` store stays until schema v2 support goes, because only it knows which indexes are still estimated on a schema v2 file. From #197, a new twelfth-month initialization writes `common.estimatedKeys` and no longer writes this copy.
- A later issue, with app version 2, drops schema v2 support: the schema v2 reading path and the `estimates` store (IndexedDB version 5). It upgrades closed schema v2 periods too, which means getting the upgrade patch past the closed-period guard (`usePeriods.ts`) and keeping it out of the "edited after close" marker. An open schema v2 period never upgraded by then stays read-only.
- Once the upgrade patch is queued, the periods leave the app-wide list at once, so the banner goes even offline.
