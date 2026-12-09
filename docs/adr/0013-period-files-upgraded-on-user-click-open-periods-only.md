# Period files are upgraded to a new schema version on the user's click, open periods only

When a feature raises `schemaVersion`, the app does not rewrite period files without notifying the end-users.

An open period with an older `schemaVersion` is read-only, and a one-line banner (`role="status"`, on every page, hidden on `/upgrade`) links to the app-wide `/upgrade` page.

That page lists the periods to upgrade in a paragraph and offers one button for all of them. The click runs one component per version step, in order (`UpgradePeriodFileFromV2ToV3` for #197), queues one patch per period through the existing patch queue, so the upgrade works offline, then opens the home page and shows a success toast.

In #197, closed periods keep their version; the later issue that drops v2 support upgrades them too. The app learns which periods need the upgrade only from the files it already loaded: the home page loads every period, a period or month page loads its own.

A step may change data, not only `schemaVersion`. From v2 to v3, an estimated month gets `common.estimatedKeys`, filled from the device's IndexedDB copy of the estimates (the indexes still equal to it, plus the heat pump `billedAmount`), or with every value the initialization estimates when the device has no copy, and loses `common.estimated`.

## Considered options

- **Upgrade every file silently when the app loads it**: rejected. The goal of #197 is to practise an upgrade users opt in to whenever they decide.
- **A per-period route `/periods/<period>/upgrade`, one button per period**: rejected for one app-wide page and one button.
- **A direct whole-file write**: rejected, it works online only; the patch queue already handles offline writes and rebase.
- **A generic component patching straight to the latest version**: rejected for one component per step, each small and testable alone.
- **Loading every period file at app start to find the periods to upgrade**: rejected; a deep link to a closed or upgraded period shows no banner, which is fine.

## Consequences

- The app keeps reading the previous version for as long as it supports it: in #197, a v2 open period is shown read-only, a v2 closed period is read as it is, and `common.estimated: true` reads as every value the initialization estimates.
- The IndexedDB `estimates` store stays until v2 support goes, because only it knows which indexes are still estimated on a v2 file.
- A later issue, with v2 of the app, drops v2 support: the v2 reading path, the `estimates` store (IndexedDB version 5), and it upgrades closed v2 periods too.
- Once the upgrade patch is queued, the periods leave the app-wide list at once, so the banner goes even offline.
