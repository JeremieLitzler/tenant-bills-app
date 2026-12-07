# Keep list — decisions to move before deleting docs/grillings and docs/implementation-feedbacks

Retro decision Q5. Rule: keep only what the code does not show and what matters for functional integrity. Everything marked DROP stays in git history. Approve, strike or edit lines, then tell me.

## Decisions after review (2026-12-07)

- K1: dropped (it only explained the 2025-2026 period).
- K2: becomes the comment on `HC_SHARE` in `src/domain/monthConstants.ts` (the reason, not a link).
- K3, K4, K5: moved to their targets.
- K6 and C1: today's text stays ("Le locataire doit au bailleur 0,00 €"); a new issue adds the spec that pins it; K6 is dropped.
- B1: dropped (#247 holds it).
- C2: a comment on #194; once a draft has only its first month, it can never have twelve, so the English throw goes away with the rule.
- C3: a new issue: docs/period-file.md allows `Y-Y` ids and the "Nouvelle période" form can create one (January to December).
- C4: already issue #194; the comment also asks to align the `GLOSSARY.md` Draft definition.
- C5: no action; the glossary describes #247 ahead of the code.
- C6: `docs/architecture.md` says the estimate is written when the twelfth month is initialized; other estimates stay for later (#20).
- C7: the code shows an error toast (with the cause) and a "Réessayer" button on the page; `docs/environment-variables.md` and the comment at `src/composables/usePeriods.ts:78` are corrected.
- Code fixes go to GitHub issues; `docs/v1-retro` stays docs and skills only.
- Broken links: each one is inlined or removed.

## To keep (6)

- K1 (grilling, period file): the 2025-2026 studio water readings of September 2025 are estimates but carry no `common.estimated` flag; that flag only marks the twelfth month the app estimates. > target: `docs/period-file.md`, "The estimated twelfth month"
  - Jeremie says: that comment was to explain the period 2025-2026. We can discard it.
- K2 (grilling, functional breakdown): the 30 % HC / 70 % HP split (`HC_SHARE` in `src/domain/monthConstants.ts`) matches ten years of readings. > target: `docs/period-file.md`, "The estimated twelfth month"
  - Jeremie says: a code comment would be enough. is that what you suggest?
- K3 (grilling): the app does not record settlement payments, instalments included (open issue #19). > target: `GLOSSARY.md`, Settlement
  - Jeremie says: Correct
- K4 (feedback #47): the proxy checks the token cookie before its configuration, so an anonymous request always gets 401 and never learns about a misconfiguration. > target: `docs/architecture.md`, "Data proxy"
  - Jeremie says: Correct
- K5 (feedback #110): the previous period is the one whose id is one year earlier, never the latest one in the list; with a missing year, the list would pick a two-year-old period. > target: `docs/period-file.md`, "Closing a period"
  - Jeremie says: Correct
- K6 (feedback #60): a settlement of exactly 0.00 reads "Les comptes sont bons. Personne ne doit rien." > target: `docs/reference/sheet-formulas.md`, "Settlement" (not built: see C1)
  - Jeremie says: it stranges that no spec cover this. If it doesn't, it is a spec bug (missing a test)

## Borderline (1)

- B1 (grilling, print): the meter pictures (`period-attachments/<period>/<meter>.jpg`, resized to 1600 px JPEG 0.8, uploadable to a closed period, plus an ADR). Not built; open issue #247 restates all of it. Dropped by default; make it a KEEP and a new ADR if docs should be the only record.
  - Jeremie says: Drop

## Contradictions found (each needs your decision)

- C1: zero settlement. Feedback #60 decided "Les comptes sont bons…", but `src/domain/periodTotals.ts:71` gives `tenantToLandlord` for 0, so the page reads "Le locataire doit au bailleur 0,00 €".
  - Jeremie says: fix so the page reads "Le locataire doit au bailleur 0,00 €"
- C2: `src/domain/periodState.ts:27` throws in English ("A period cannot be both draft and ending"); feedback #62 asked for an explicit French message.
  - Jeremie says: fix so we have an explicit French message
- C3: period id `2026-2026` (January to December). `previousPeriodId` in `src/composables/usePeriods.ts` accepts it (feedback #110), but `docs/period-file.md` says "start year and the next one" and `src/domain/newPeriod.ts` only creates `Y-(Y+1)`.
  - Jeremie says: fix so it is as decided on feedback of #110
- C4: `GLOSSARY.md` says a Draft period has "fewer than twelve months"; `docs/period-file.md` says a draft has only its first month (and that the code does not apply it yet).
  - Jeremie says: implement so period is draft if it has only its first month
- C5: `GLOSSARY.md` Settlement statement lists the meter pictures; the print route has none (#247 open).
  - Jeremie says: as you noticed, yet to be implemented
- C6: `docs/architecture.md` lines 131 and 142 still describe `estimateReadings()` and "Estimer les relevés"; the estimate is now written when the twelfth month is initialized (#61, #74, #110).
  - Jeremie says: For now, estimate is now written when the twelfth month is initialized. I'll decide later in we need other estimates
- C7: misconfiguration display: `docs/environment-variables.md:36` and the comment at `src/composables/usePeriods.ts:78` say full-page; `docs/architecture.md` and #104 say an error toast with "Réessayer".
  - Jeremie says: what does the code say?

## Links that break when the folders go

- `docs/scenarios.md` lines 3, 56, 75, 97 (line 56: write the endDate rule out: the 15th if Thursday to Sunday, otherwise the Sunday before)
- `docs/architecture.md` lines 3, 82, 83, 89, 153, 174, 215, 254, 288
- `docs/architecture-tests.md` lines 3, 13; `docs/environment-variables.md` line 3; `docs/troubleshooting.md` line 53
- code comments: `src/components/periods/PeriodListItem.vue`, `src/composables/useToasts.ts`, `src/domain/monthConstants.ts` ("functional breakdown grilling, Q11b"), `src/composables/usePeriods.ts:431`
- `AGENTS.md` "Past decisions"; `.claude/skills/implementation-feedback/SKILL.md` (rewritten anyway, Q9); body of issue #247

Jeremie says: adjust or remove as it is appropriate

## Full review (KEEP and DROP per folder)

## From docs/grillings

### 2026-10-26-functional-breakdown

- DROP: suggested endDate (the 15th if Thursday to Sunday, otherwise the Sunday before); in code at src/domain/monthConstants.ts and src/domain/initializeMonth.ts `suggestedEndDate` (but docs/scenarios.md line 56 and the monthConstants.ts comment point to this grilling: inline the rule or drop the link)
- DROP: only the landlord signs in (allowlist); already in docs/environment-variables.md and docs/architecture.md (sign-in round trip)
- DROP: twelve months, no overlap, no "Réajustement" line; already in ADR 0009
- DROP: inputs only, all formula lines computed; already in ADR 0008
- DROP: intended formulas instead of the three sheet anomalies; obsolete, the sheet was fixed and ADR 0003 superseded
- DROP: heat pump split 100 % tenant, ROUND(annual / 12, 2), remainder in the twelfth month; already in docs/period-file.md (heatPumpMaintenance)
- DROP: per-month inherited tariff mode and subscription unit; already in docs/period-file.md (electricity)
- DROP: "Du/Au" is the window of every section; already in GLOSSARY.md (Start date, End date)
- DROP: tenant bill advance stores the received amount with a one-click suggestion; already in GLOSSARY.md and in code (`suggestAdvance` in src/i18n/fr.ts)
- DROP: SHA check on load and "Rafraîchir", refused while edits are queued; already in docs/architecture.md (State, `checkRemote`, `canRefresh`)
- DROP: code and JSON in English, UI in French; already in docs/architecture.md
- DROP: data repo and allowlist in env vars, proxy limited to that repo; already in docs/environment-variables.md and docs/architecture.md (Data proxy)
- DROP: one PUT per drain, 409 pull, re-apply, retry once, queued edit wins; already in ADR 0010
- DROP: offline edits, pending badge, installable PWA, update only through "Recharger"; already in docs/architecture.md (PWA, State)
- DROP: table on large screens, form on phones; already in docs/architecture.md (Period table, Layout)
- DROP: settlement labelled "provisoire" until closed; already in GLOSSARY.md (Provisional settlement)
- DROP: implausible values warned, never blocked; already in docs/architecture.md (Rows and cells)
- DROP: no spreadsheet import, manual "Nouvelle période", feature order F1 to F10; process notes, reversed later (2025-2026 imported, prefill exists)

### 2026-10-27-period-file-json-shape

- KEEP: The 2025-2026 studio water readings of September 2025 are estimates and carry no `common.estimated` flag; that flag only marks the estimated twelfth month written by the app. > target: docs/period-file.md, "The estimated twelfth month"
- DROP: month key, seven sections, flat keys, no value wrapper, null never stored, `null` patch removes a key, `tenantBillAdvance` 0; already in docs/period-file.md
- DROP: litres as integers, VAT multiplier, dates, enums, other tariff keys kept and ignored; already in docs/period-file.md (Values, electricity)
- DROP: one file per period because one PUT is one commit; already in ADR 0010
- DROP: unknown or newer schemaVersion or non-integer water index opens read-only; already in docs/period-file.md (Validation)
- DROP: two-space indent, stable key order, trailing newline; already in docs/period-file.md (Writing)
- DROP: no settlement payment stored, balance is a computed view; already in GLOSSARY.md (Balance) and ADR 0008 (instalments kept under period-closing)
- DROP: spreadsheet fixes (studio HC/HP, August 2026 indexes, B19); history of the golden record, not functional now

### 2026-10-28-scaffold-choices

- DROP all: pnpm, Node, router, folder layout, guard; already in docs/architecture.md (pnpm version and inline strings have since changed there)

### 2026-10-29-period-closing

- KEEP: The 30 % HC / 70 % HP split of an estimated HC/HP total is a fixed constant, not a period setting, because it matches ten years of the landlord's readings. > target: docs/period-file.md, "The estimated twelfth month"
- KEEP: Settlement payments, including payment in instalments, are not recorded in the app: no file key reduces the balance once the tenant pays (open issue #19). > target: GLOSSARY.md, Settlement (or docs/period-file.md, top level)
- DROP: explicit close once the water bills are in, no reopening, rejected correction history; already in ADR 0011
- DROP: lock is a UI rule, a patch queued before the close still applies and is flagged; already in docs/period-file.md (Closing a period)
- DROP: closing checks and the water bills tick; already in docs/period-file.md and docs/scenarios.md Case 7
- DROP: estimate formula (eleventh index plus previous period's twelfth delta, fallback, HC + HP total); already in docs/period-file.md and ADR 0011
- DROP: next advance rounded up to the euro, prefill of "Nouvelle période", allowed once the twelfth month is estimated or read; already in docs/period-file.md (monthlyTenantBillAdvance, Closing a period)
- DROP: "Régularisation estimée"; already in GLOSSARY.md (Estimated settlement)
- DROP: banner after the twelfth reading telling the tenant the final settlement comes with the water bills; in code at src/i18n/fr.ts line 122
- DROP: two open periods from mid-August to October; already in ADR 0011 (Consequences)
- DROP: reason for the early estimate (the 2026 late advance change, the 20 €); already in ADR 0009 and ADR 0011
- DROP: 2025-2026 imported and closed on 2026-09-12; a one-off data fact visible in the data repo

### 2026-10-29-v1-test-scope

- DROP all: test seams, golden record, randomization because the repo is public, CI; already in docs/architecture-tests.md

### 2026-11-03-period-table-library

- DROP all: table library, keyboard model, electricity rows, prototype; already in docs/architecture.md (Period table), and the edit mode was later removed

### 2026-11-03-state-management

- DROP all: singleton composables, 401 split, queued patches survive sign-out; already in docs/architecture.md (State, Session, Wiring); the IndexedDB sign-in hint was replaced by the `gh_login` cookie

### 2026-11-04-data-commit-messages

- DROP all: commit subject and body format; already in docs/architecture.md (Data commits)

### 2026-11-04-environment-variables

- DROP all: five variables, branch per environment, trimming, no fallback, Netlify settings, Proton Pass; already in docs/environment-variables.md

### 2026-11-17-simplify-file-structure-and-formulas

- DROP: copy at initialization, both indexes stored, Yes/No apply dialog, month key, one-patch initialization, schemaVersion 2 conversion; already in ADR 0007
- DROP: only `closedOn` stored, status and completeness computed, `common.estimated` blocks closing; already in ADR 0008, ADR 0011 and docs/period-file.md
- DROP: a missing input gives "—", never zero; already in docs/period-file.md (Copy, edit and apply)
- DROP: expected advance at the top level, received amount per month; already in docs/period-file.md and GLOSSARY.md
- DROP: water treatment shares include the collection subscription, occupant split is a ratio; already in GLOSSARY.md (Collection subscription) and docs/reference/sheet-formulas.md
- DROP: heat pump remainder in the twelfth month, tariffMode and subscriptionUnit enums; already in docs/period-file.md
- DROP: rejected alternatives and the doc cleanup rules (Q27 to Q30); not functional

### 2026-11-20-global-toast-notifications

- DROP all: toast levels, timing, placement, palette, which messages move; UI choices, in code at src/composables/useToasts.ts and docs/design-system.md

### 2026-11-20-section-tabs

- DROP: required inputs per section; already in docs/period-file.md (Keys per section)
- DROP: read-only table, collapsible sections, `?open=`, icons; already in docs/architecture.md (Period table) and code

### 2026-12-01-404-navigation-errors

- DROP all: shared NotFound, no redirect, catch-all behind sign-in; already in docs/architecture.md (Routing)

### 2026-12-01-install-app-toast

- DROP all: install toast, no iOS, `appinstalled` success toast; already in docs/architecture.md (PWA) and docs/troubleshooting.md

### 2026-12-01-period-list-offline

- DROP all: `period-list` cache, fallback rule, reload when back online; already in docs/architecture.md (Local copies) and code at src/sync/loadPeriodList.ts and src/sync/periodListCopy.ts

### 2026-12-02-dark-mode

- DROP all: palette, AAA contrast, inline head script; UI choices, in docs/design-system.md and code (the "no toggle" decision is superseded by `useTheme` #229)

### 2026-12-02-data-repo-not-found

- DROP all: `github-data-check`, causes, no cache, no local copy shown on a wrong configuration, data repo stays private; already in docs/architecture.md (Data proxy) and docs/environment-variables.md

### 2026-12-03-redesign-homepage

- DROP: status badge rules (`draft`, `ending` from id-sorted neighbours); already in docs/period-file.md (The period status) and code at src/components/periods/PeriodListItem.vue
- DROP: balance as advances received minus section totals, same as the settlement page; already in GLOSSARY.md (Balance) and code (`periodTotals`)
- DROP: tile layout, container widths, prototypes, ordering; UI choices, in docs/design-system.md

### 2026-12-04-print-settlement-pdf

- DROP: native print only, letter layout on its own route, document title, print hides everything but the letter; already in docs/architecture.md (Routing, print)
- DROP: `landlordName` key, copied to the next period, optional; already in docs/period-file.md (Top level)
- DROP: payment method and signature asked on each visit, never persisted; already in docs/design-system.md
- DROP: watermark, title state and understated-figure sentence; UI, in code at src/components/periods/SettlementPrint.vue
- DROP: meter pictures in `period-attachments/<period>/<meter>.jpg`, resize 1600 px JPEG 0.8, online upload, allowed on a closed period, ADR to write; not built yet, fully restated in open issue #247 (whose acceptance criteria include writing the ADR)

## From docs/implementation-feedbacks

### 2026-11-10-issue-28

- DROP: gh_login hint cookie, guard redirects, safeRedirect copies; already in docs/architecture.md ("Session", "Sign-in round trip")
- DROP: `failed` catch-all, `scope=repo`, conditional `Secure`, offline sign-out; already in docs/environment-variables.md ("Sign-in details", "When a variable is missing")
- DROP: `fr.ts` strings, renames, test helper, ticket comments; not functional (`fr.ts` rule already in docs/architecture.md)

### 2026-11-11-issue-55

- DROP all: about `inheritance.ts` and the `I`/`N` markers, deleted by #117 and replaced by ADR 0007 (no inheritance at read time)

### 2026-11-12-issue-45

- DROP: only `ready` periods cached, `not-found`/`error` asked again; already in docs/architecture.md ("Periods")
- DROP: `file` read-only in code, `problems` and `isReadOnly` exposed; already in docs/architecture.md (interface block)
- DROP: page spec scope, test helper, type guard, renames, French strings; not functional (spec rule already in docs/architecture-tests.md)

### 2026-11-12-issue-47

- KEEP: The proxy checks the token cookie before its configuration, so an anonymous request always gets 401 and never learns that `DATA_REPO` or `DATA_BRANCH` is misconfigured > target: docs/architecture.md, "Data proxy"
- DROP: shared `MisconfiguredNotice` keeping the shell; superseded by #104 (error toast `misconfiguredToast` + "Réessayer", docs/architecture.md "Data proxy")
- DROP: queued edits untouched on misconfiguration; already in docs/environment-variables.md ("When a variable is missing")
- DROP: wrong repo or branch read as an empty list; solved by #104, in docs/architecture.md ("Data proxy")
- DROP: `failureStatus`, `throwHttpError` renames, ticket drafts; not functional

### 2026-11-17-issue-117

- DROP: `YYYY-MM` check and independent rule reporting; in docs/period-file.md ("Validation") and src/domain/validatePeriodFile.ts
- DROP: section-name list, `storedValue`, test helper, French notices; not functional

### 2026-11-18-issue-48

- DROP: a failing period does not block the others, `DrainError` carries the SHAs; in code at src/sync/drainQueue.ts and docs/architecture.md ("Save queue")
- DROP: out-of-order month patch ignored; in code at src/domain/applyPatch.ts (comment)
- DROP: `setCell` throws when not ready, read-only or closed; in docs/architecture.md (interface block) and src/composables/usePeriods.ts
- DROP: GET before PUT, `lastError` cleared by the next successful drain; in docs/architecture.md ("Save queue") and src/composables/useSaveQueue.ts
- DROP: multi-group and `initialize` commit shapes; in docs/architecture.md ("Data commits")
- DROP: `useSaveQueue.ts` split, `MONTH_FIELD`, `expireOnUnauthorized`, dev `window.setCell`, specs, Pinia deferral; not functional

### 2026-11-18-issue-58

- DROP: inactive tariff mode deltas are 0; in code at src/domain/figures/electricityFigures.ts (comment)
- DROP: negative day count makes the month uncomputable; in code at src/domain/figures/electricityFigures.ts (comment), and end-before-start is now a validation rule in docs/period-file.md
- DROP: split into `src/domain/figures/`, `occupantRatio` rename, register keys; not functional

### 2026-11-18-issue-58-review-2

- DROP: missing `tariffMode` makes every electricity figure of the month uncomputable, no fallback to `base`; in code at src/domain/figures/electricityFigures.ts (comment) and docs/period-file.md ("Validation", warning)
- DROP: test rewrites, `allDefined` rename, `figureMath` spec, docs layout line; not functional

### 2026-11-19-issue-67

- DROP: decreasing index and end-before-start warnings, never blocking; in code at src/domain/monthWarnings.ts and docs/architecture.md ("Rows and cells")
- DROP: bubble on selection, red ring, French texts; not functional (UI, design-system)

### 2026-11-19-issue-70

- DROP all: keyboard selection details, help line, rings, selection kept on period change; UI behaviour, not functional (keyboard rules already in docs/architecture.md "Keyboard and mouse")

### 2026-11-19-issue-71

- DROP: editing in the table cell; superseded, the table is read-only and edits go through "Saisie du mois" (docs/architecture.md "Rows and cells")
- DROP: comma or dot accepted; in code at src/components/periods/periodLines.ts (`typed.replace(',', '.')`)

### 2026-11-19-issue-76

- DROP: inactive tariff lines hidden in the form, fields disabled when read-only or closed; in code at src/components/periods/MonthForm.vue (`isInactiveTariffLine`, `:disabled="!canEdit"`)
- DROP: invalid value message, page states, spec layout, refactors; not functional

### 2026-11-21-issue-49

- DROP: copy fallback on any failure except 401, 404 and misconfigured, queued patches replayed, best-effort copy store; already in docs/architecture.md ("Local copies")
- DROP: drain on load and `online` only when signed in; already in docs/architecture.md ("Save queue")
- DROP: toast text "copie locale affichée"; superseded by the current text in docs/architecture.md ("Local copies")
- DROP: periods list offline deferral, manual check, `withStore` alias; superseded by #155 or not functional

### 2026-11-21-issue-50

- DROP: remote SHA check opt-in on the two pages, never while edits are queued; already in docs/architecture.md ("Periods") and src/composables/usePeriods.ts (comment on `refreshPeriod`)
- DROP: `error` clears with the next successful drain; already in docs/architecture.md ("Save queue")
- DROP: badge wording and placement, `useOnline`, `silentUnlessUpdated` rename; not functional (placement already in docs/architecture.md)

### 2026-11-22-issue-110

- KEEP: The previous period is the period whose id is one year earlier (`2026-2027` > `2025-2026`, `2026-2026` > `2025-2025`), never the latest period in the list, because a missing year would make a two-year-old period the "previous" one; any other id has no previous period > target: docs/period-file.md, "Closing a period" (and the `periodName` line of "Top level", see the contradiction about `Y-Y` ids)
- DROP: twelfth month falls back to the eleventh month's delta when the previous period does not exist; already in docs/period-file.md ("The estimated twelfth month") and ADR 0011
- DROP: any other read failure refuses the initialization with an error toast; in code at src/composables/usePeriods.ts (`readPreviousTwelfth`, `initializeNextMonth`)
- DROP: no CTA after the twelfth month or on a closed or read-only period; already in docs/scenarios.md (Case 3)
- DROP: strings, button position, specs, rebase order of #61; not functional

### 2026-11-22-issue-60

- KEEP: A settlement whose rounded balance is exactly 0.00 reads "Les comptes sont bons. Personne ne doit rien." instead of naming a debtor > target: docs/reference/sheet-formulas.md, "Settlement" (not implemented: the code shows "Le locataire doit au bailleur 0,00 €")
- DROP: balance rounded to cents before choosing the direction; in code at src/domain/periodTotals.ts (comment)
- DROP: whole total `undefined` when one month is uncomputable; superseded by #235 (counted as 0 and flagged `provisional`, docs/reference/sheet-formulas.md)

### 2026-11-22-issue-61

- DROP: estimate written into the new month entry, not as patches; already in docs/period-file.md ("The estimated twelfth month") and ADR 0007
- DROP: estimated/read/neither comes down to indexes and `common.estimated`; already in docs/period-file.md and src/domain/periodState.ts (`settlementState`)
- DROP: shared spec builder, inline comments; not functional

### 2026-11-22-issue-62

- DROP: `draft`, `ongoing`, `ending` definitions; already in GLOSSARY.md and docs/period-file.md ("The period status")
- DROP: `periodStatus` throws on twelve months with `previousOpen` and `nextDrafted`; in code at src/domain/periodState.ts (comment and throw)
- DROP: `monthsWithoutAdvance` keeps `=== 0`, `ongoing` does not re-check for a month; in code at src/domain/periodState.ts
- DROP: required neighbour facts, `hasAllMonths`, `previousFile` rename, specs; not functional

### 2026-11-22-issue-68

- DROP: Total column after the label column, out of the keyboard selection, section totals on header rows; already in docs/architecture.md ("Approach", "Keyboard and mouse") and docs/period-file.md (`heatPumpMaintenance`)
- DROP: a month without an advance counts as 0; self-evident (`tenantBillAdvance` starts at 0, docs/period-file.md) and src/domain/periodTotals.ts
- DROP: `withTotal`, `formatTotal`, computed, test shape; not functional

### 2026-11-22-issue-74

- DROP: estimated indexes kept in IndexedDB on the initializing device, list unavailable without a copy, confirmation never blocked; in code at src/sync/estimateCopies.ts and src/components/periods/EstimatedDialog.vue (comments) and docs/architecture.md (`estimates` store)
- DROP: confirmation removes the flag (`value: null`); already in docs/period-file.md ("Patches", `common.estimated`)
- DROP: strings, tests, dialog copy, DB version bump; not functional

### 2026-11-24-issue-80

- DROP: list on `/`, `/periods` redirect, one `usePeriod` load per row, row states; already in docs/architecture.md ("Routing", "Periods") and docs/design-system.md
- DROP: component spec rule; not functional (already in docs/architecture-tests.md)

### 2026-11-24-issue-81

- DROP: button gated on the latest period, submit also refuses when the year-before period has no twelfth month; in code at src/composables/usePeriods.ts (`previousBlocksNew`, `useNewPeriod`), the rule itself is kept under issue-110
- DROP: composables called in setup; already in docs/architecture.md ("Periods")
- DROP: validation in `src/domain/newPeriod.ts`, reactive form, hint, toast texts, `rounded` inputs; not functional or in code (newPeriod.ts) and docs/design-system.md

### 2026-11-24-issue-86

- DROP: `read` requires `common.endDate` on a non-estimated twelfth month; in code at src/domain/periodState.ts (`settlementState` comment) and docs/period-file.md (diagram)
- DROP: `draft` ends when the second month exists, `settlementState` separate from `periodStatus`; already in docs/period-file.md ("The period status")
- DROP: banner box, texts, computed title; not functional

### 2026-12-01-issue-89

- DROP: precache of the shell only, Netlify functions never cached and excluded from the navigation fallback; already in docs/architecture.md ("PWA")
- DROP: favicon, meta tags, title, colour literal, icon script, build test design, follow-up tickets; not functional (colour is now `#115E59`)

### 2026-12-01-issue-90

- DROP all: update prompt as a persistent info toast with "Recharger", never reloading by itself; already in docs/architecture.md ("PWA") and src/components/layout/UpdatePrompt.vue

### 2026-12-02-issue-104

- DROP all: data location check only in the two loaders, causes, 405, dead cookie cleared, no cache; already in docs/architecture.md ("Data proxy")

### 2026-12-02-issue-122

- DROP all: tariff mode and subscription unit problems are warnings that keep the file writable; already in docs/period-file.md ("Validation"); codes, constants and assertions are not functional

### 2026-12-03-issue-229

- DROP all: theme toggle details; UI, not functional, and superseded (key is `themeMode`, icons are local Lucide per ADR 0012, both in docs/architecture.md "Theme")

### 2026-12-04-issue-179

- DROP all: tile loads its previous period, "(final)", "Solde : —", `max-w-6xl`, "Aucun statut" on a throw; UI, already in docs/design-system.md

### 2026-12-04-issue-234

- DROP all: column caps, ghost columns, `aria-colcount`; UI and accessibility, not functional (design-system)

### 2026-12-04-issue-235

- DROP: uncomputable share counts as 0 and sets `provisional`, flag derived from the summed list; in docs/reference/sheet-formulas.md and src/domain/periodTotals.ts (comments)
- DROP: next advance never prefilled from a provisional period; in code at src/composables/usePeriods.ts (`suggestedAdvance` comment)
- DROP: icon placement, tooltip, "(final)" next to the warning, `span role="button"`; UI, already in docs/design-system.md

### 2026-12-05-issue-192

- DROP: `landlordName` optional, always stored (`""` when unknown), old files untouched, `schemaVersion` stays 2, copied to the next period; already in docs/period-file.md ("Top level")
- DROP: no watermark on a closed period, "PROVISOIRE" in the read state; in code at src/components/periods/SettlementPrint.vue and docs/design-system.md
- DROP: payment method and signature never persisted; in code at src/components/periods/SettlementPrint.vue (comment) and its spec
- DROP: labels, letter note, `print:hidden` spec, example file fix; not functional

### 2026-12-05-issue-242

- DROP all: `settlementStatementFigures` naming, folder, arrays, `moneyOrEmpty`, specs; refactor, not functional
