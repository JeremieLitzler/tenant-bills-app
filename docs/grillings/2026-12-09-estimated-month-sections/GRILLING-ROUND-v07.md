# Grilling round v07 — Estimated month sections (#197)

## Settled in v06

- Q24: the app knows which periods need the upgrade from the files already loaded: the home page loads every period and keeps the open v2 ones; a period page or a month form page checks its own period. Signing in with the URL of a closed period, or of a v3 period, shows no banner, and that is fine. The banner shows as soon as the user reaches the home page or an open v2 period.
- Q18b (reopens Q18 "every page"): once known, the banner shows on every page, v3 and closed period pages included, because it reads one app-wide list.
- Q25: the banner is one line `role="status"` with a link to `/upgrade`, hidden on the `/upgrade` page itself.

## Reopened

- Q18 came back as Q18b in v06: Q24 means the app does not know the periods to upgrade on every page from the start, so "every page" became "every page once known".

## Q26 - `/upgrade` reached with an empty list

The `/upgrade` page lists the periods from the same app-wide list as the banner (Q24). That list is empty when the user types `/upgrade` or signs in with it as the return URL, before any home or v2 period page loaded, or after every period was upgraded.

```mermaid
flowchart LR
    U[/upgrade opened] --> L{App-wide list empty?}
    L -- no --> P[Paragraph listing the periods + one button]
    L -- yes --> H[option a: redirect to the home page, which loads every period]
```

- a. Redirect to the home page. The home page loads every period, and the banner shows if any open period still needs the upgrade.
- b. Stay on `/upgrade` and show "Toutes les périodes sont à jour" with a link to the home page.
- c. `/upgrade` loads every period file itself, like the home page.

➡️ Recommendation: a. One redirect, and the home page already does the loading; c duplicates that loading, b shows "up to date" when the app simply does not know yet.

### Answer to Q26

b. Stay on `/upgrade` and show "Toutes les périodes sont à jour" with a link to the home page.
