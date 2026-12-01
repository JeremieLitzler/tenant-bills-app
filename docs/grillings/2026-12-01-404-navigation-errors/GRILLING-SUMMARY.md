# Grilling summary — 404 navigation errors (issue #15)

Session started 2026-12-01, one round (v01). No glossary term and no ADR came out of it: the decisions are easy to reverse and not surprising.

## Shared understanding

The app has no catch-all route, and its three "not found" cases (unknown period, month outside the period, settlement of an unknown period) either show a bare paragraph with no way back or nothing at all. One shared `NotFound` component now renders every case, with a French message and a link back. There is no automatic redirect anywhere: a redirect would hide the typo from the landlord, so the way back is always an explicit link.

An unknown path shows the component with a link "Retour à la liste des périodes" to `/`. An unknown period (the period page and its settlement page) shows "La période 2031-2032 est introuvable." with the same link. A `[period]` not shaped like `YYYY-YYYY` is treated as not found at once, from the existing `PERIOD_FILE_PATTERN` shape, with no call to the proxy. A month outside the period and a malformed month share one message, "Ce mois ne fait pas partie de la période.", with a link back to the period page. The catch-all route stays behind the sign-in guard, so a signed-out visitor signs in first and sees the 404 afterwards. The existing "Réessayer" button for error and misconfigured states is untouched.

The ticket carries a spec per case, removes the two `What a 404 looks like is #15` comments, records the look in `docs/design-system.md` and adds the routing rule to `docs/architecture.md`.

## Decision index

- Q1, v01: one shared `NotFound` component for the catch-all route, the period pages and the month form.
- Q2, v01: the catch-all page offers one link "Retour à la liste des périodes" to `/`.
- Q3, v01: an unknown period names its id in the message and links to `/`.
- Q4, v01: the settlement page of an unknown period shows the same component and link.
- Q5, v01: a period id not shaped like `YYYY-YYYY` is not found immediately, with no proxy call.
- Q6, v01: a malformed month and a month outside the period share one message, with a link back to the period.
- Q7, v01: sign-in first, then the catch-all page; the catch-all route is not `meta.public`.
- Q8, v01: specs per case, comments removed, design-system and architecture docs updated.

## Rejected alternatives

No reasons were given by the user; every answer accepted the recommendation.

- Q1: inline messages in each page with a link added under each.
- Q2: an automatic redirect to `/`; a second link to the running period.
- Q3: keeping the message "Période introuvable." unchanged; a redirect plus an error toast.
- Q4: leaving the settlement page out of the ticket.
- Q5: letting the GitHub 404 decide.
- Q6: two distinct messages for outside and malformed months; an automatic redirect to the period page.
- Q7: a public 404 page shown without signing in.
- Q8: specs only, no documentation.

## Decided without being grilled

- The component's name (`NotFound`) and its folder (`src/components/`), and its `data-testid` values.
  - Approved
- The label of the month page's link back (for example "Retour à la période").
  - Approved
- The component's title text, and its look (the existing page-notice box of `docs/design-system.md` or plain text).
  - Use `docs/design-system.md`
