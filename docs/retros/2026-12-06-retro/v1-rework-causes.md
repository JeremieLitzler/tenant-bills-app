# What caused the rework in v1 (2026-10-26 to 2026-12-08)

## Verdicts (Jeremie, 2026-12-08)

- Cause 1, with causes 3 and 4: the real cause. To go faster, Jeremie accepted the agent's recommendations without checking them against the big picture, and the agent often suggested more than was needed. The rounds held more text than Jeremie could read carefully, which is why `/grilling-rounds` was changed.
- Cause 2: not a main cause. It is a lesson from using the app: the goal was to "replace the Google Sheet", but a month form turned out easier to use than a table.
- Cause 5: not an issue.
- Cause 6: keep it for the article written after the retro closes. Tickets were created, and later refinement made them obsolete or unneeded.
- Cause 7: mostly dealt with already.

## Answer

The main cause was not build order. It was an early data model that was more complicated than the job needed, copied from how the spreadsheet works (`=C18` formulas). The agent proposed most of that complexity and the owner accepted it, and nobody checked it against the actual monthly routine. The owner says so in #106: the period file "was too complex for no legitimate reason". The problem showed up while writing a domain ticket (#57) on 2026-11-17, before any period table screen was merged (the first one, PR #119, came on 2026-11-18). A table prototype using a sample file had existed since 2026-11-03 (PR #23), and it did not catch the problem. Ripping out that complexity cost little code but a lot of documents and tickets, because about 55 detailed tickets had already been written against the old model on 2026-11-05. The second biggest rework was the spreadsheet-style cell editing in the period table: the owner added it in a grilling, it was built on 2026-11-19 and removed on 2026-11-21. Only that rework was set off by a screen, and the root issue there was extra scope (two places to edit the same data), not a backend built too early. The rest was small: speculative or duplicate tickets, one bug that was really the test browser, and a lot of churn in the decision records. The evidence for "backend first, UI late" is weak. The issues the retro cites show no rework, and #75/#79 were never built.

## Cause 1: an overcomplicated early model, modelled on the spreadsheet (largest cost)

- What was built and then removed
  - Values resolved from earlier months when displayed. A month stored only what had been typed in it, and the app looked up every other value from earlier months on screen (ADR 0001, ADR 0005, `src/domain/inheritance.ts` with `resolveValue` and `Provenance`).
  - A sparse file where a missing key meant "take the previous month's value". A fixed array of twelve months, September to August. A `settings` object. A single `readingDate` instead of start and end dates. Special rules for the previous index in the first month, at a tariff switch and after a meter replacement ("Compteur remplacé"). An "Estimer les relevés" button (#78). Styling for values carried over from earlier months.
  - The list of what was replaced is in the #106 grilling summary (`git show 0f4f972~1:docs/grillings/2026-11-17-simplify-file-structure-and-formulas/GRILLING-SUMMARY.md`): "Today a month stores only what it typed and the app resolves the rest from earlier months at display time (ADR 0001, ADR 0005, `resolveValue`). In the new design the app copies the values into a month when it is initialized ... This removes the special months (first month, tariff switch, meter replaced) and the 'Compteur remplacé' action."
- Who asked for it
  - The agent, and the owner accepted. Functional breakdown round v01, Q4 (`git show 4552e5c~1:docs/grillings/2026-10-26-functional-breakdown/GRILLING-ROUND-v01.md`): option a "Inherit at display time" against option b "Copy on month creation". The agent wrote: "Recommendation: a. It is exactly how the sheet behaves today (a formula until overwritten)". The owner's answer was "A". Option b is exactly what #106 adopted three weeks later.
  - The agent also recommended the sparse month object, flat keys and the "absent key means inherited" rule (period file grilling round v01, Q2 to Q5), and made the current index inheritable to "reproduce the sheet" (Q6).
  - Follow-on rules grew from that base. Q29 in round v06 said that typing the value a month would have inherited still stores it, "so a later correction of an earlier month no longer reaches it". Q30b in the breakdown said that emptying a cell falls back to the earlier month's value. The fixed twelve-month array came from the owner's own `period-model-schema.json` (period file grilling summary at `4552e5c~1`: "Your `period-model-schema.json` then proposed the fixed twelve-month array ... and it won").
- How it was found
  - The owner, in the #106 body: "As we dealt with #57, the implementation feedback made it clear to @JeremieLitzler that the business logic, period file structure was too complex for no legitimate reason. The code complexity was too high." #57 is a domain ticket (water figures), not a screen.
  - Dates: #106 opened and closed on 2026-11-17. The first period table PR (#119, issue #64) was merged on 2026-11-18. Before that, the only period screen was a placeholder showing the period name and its months (PR #102: "It is a placeholder until F5").
- What the rework cost
  - Code: small, because little had been built on the old model. Issue #55 (PR #101, +636) built the display-time lookup on 2026-11-12. Commit fd8271b (PR #118, +136 -432) deleted it on 2026-11-17, including `src/domain/inheritance.ts` (111 lines) and its spec (221 lines).
  - Docs: PR #113 (+994 -605). New ADRs 0007 to 0011 in commit 7ea702a, with ADRs 0001 to 0006 marked obsolete, so all six founding ADRs were replaced. Past grillings were trimmed in 6fbfb33. Eight impact files were written.
  - Golden record: regenerated in #112 (PR #114, +451 -135).
  - Data: the 2025-2026 file was converted to `schemaVersion: 2` (#109). That file existed only because the 2025-2026 import (#18) had reversed functional breakdown Q22 ("no spreadsheet import").
  - Tickets: 25 issues rewritten, #78 closed, and 5 new issues opened (#109, #110, #111, #112, #117), according to IMPACT-07 (`git show 0f4f972~1:docs/grillings/2026-11-17-simplify-file-structure-and-formulas/IMPACT-07-github-issues.md`). The rewrites hit specs #30 to #35 and issues #48, #52, #53, #54, #57, #59, #61 to #64, #66, #67, #71 to #74, #76, #77, #80 to #84, #86 and #20.
- What made it cost more
  - Detailed tickets were written for the whole app up front (about 55 issues created on 2026-11-05, #37 to #91) against the old model. Most of the cost of #106 was rewriting those tickets, not code.
- #106 also added scope while it simplified
  - A period can start in any month, and the file grows one month at a time (Q3, owner: "Let's not be closed on that"). New pieces came with it: an apply dialog that offers to copy an edit to all following months (#111, PR #135, +243; Q16, Q22, Q23), a stored `common.estimated` flag (Q19), and a period status computed as draft, ongoing or ending (Q5).
  - These opened new edge cases that are still open or were deferred: #107 (closing before twelve months, plus #108, a duplicate of it), #172 (the tenant leaves early), #194 (when a draft becomes ongoing), #197 (an estimated month shown as complete), #254 (a calendar-year period).

## Cause 2: spreadsheet-style cell editing in the table, a second editing surface (second largest)

- What was built and then removed
  - A keyboard model with a selection mode and an edit mode in the period table (#70, PR #132, +304), editing cells through the queue (#71, PR #134, +405), and the apply dialog wired into the table (#111, PR #135, +243). All three were merged on 2026-11-19.
  - Removed two days later. #148 (PR #151, +70 -392, 2026-11-21): "The period table is read-only: edit mode, the input and the apply dialog are removed from the table and its cell."
  - #133 (a dropdown to edit the two enumerated lines in the table) came out of the #71 review. It was closed on 2026-12-02 with the note that a native `<select>` on the month form (#73, commit 6966faa) had already covered it.
  - A leftover bug is still open: #233, "Period table swallows Alt+Arrow". #154's closing comment points to `onKeydown` in `PeriodTable.vue` calling `preventDefault()` on every arrow key.
- Who asked for it
  - The owner. Period table library grilling (`git show 0f4f972~1:docs/grillings/2026-11-03-period-table-library/GRILLING-SUMMARY.md`): "The keyboard model was not in the starting proposal. I proposed Enter-down on top of native Tab. You answered with a spreadsheet-like model with a selection mode and an edit mode (Q4)".
  - The two editing surfaces came from the functional breakdown, Q20: "period table on large screens, 'Saisie du mois' form on small screens, same queue".
- How it was found
  - A new UI idea from the owner: #124, section icons and collapsible sections (raised on 2026-11-18). The section-tabs grilling, Q2: "A table section covers every month of the period, so its icon would have had to judge several months at once. To avoid that, the period table becomes read-only and the 'Saisie du mois' form becomes the only place to edit."
  - So a screen did trigger this rework. What it exposed was duplicated scope (editing in two places), not a domain model problem.
- Cost
  - About 950 lines added and about 400 removed in 3 days, plus the PeriodTable churn. `src/components/periods/PeriodTable.vue` has the highest churn in `src/`: +709 -401 for a file that is now 308 lines. Its spec is at +831 -348.

## Cause 3: extra machinery the agent invented during implementation

- #74, the estimated twelfth month. From the implementation feedback (`git show 0f4f972~1:docs/implementation-feedbacks/2026-11-22-issue-74/GRILLING-SUMMARY.md`): "The first implementation recomputed the original estimate at confirmation time, which needed a read of the previous period file (network, failure modes, a toast) ... That choice was the implementer's alone and was never in the docs." It was replaced, before the merge, by an IndexedDB copy of the estimate (`src/sync/estimateCopies.ts`). That copy is still extra machinery for one confirmation list. Cost: rework inside PR #171 (+485 -11).
- #70: the agent assumed a stale model. Feedback: "I first said a period always has twelve months, which is wrong: months are added one at a time (ADR 0007)". This is a side effect of the old model staying in old docs and tickets after #106.
- #28 review: early F2/F3 scaffolding the ticket had not asked for (`usePeriods.ts`, `sessionHint.ts`) was deleted in 0e00d79.

## Cause 4: complexity that grew in grillings and was cut before any code (cheap, but rounds were spent)

- Closing a period (#7). In the closing grilling summary at `4552e5c~1`, "For four rounds, closing happened at the August reading ... that design grew a versioned history of communicated settlements, corrections carried into the running period, a write across two period files ... the whole correction branch was withdrawn (Q14, Q18 to Q22, Q26 to Q29)". ADR 0006 records it as "Rejected as unnecessary complexity". Cost: grilling rounds only, no code.
- This shows the grilling process both created complexity and removed it. Where it removed complexity before code (here), the cost stayed low. Where the complexity got through (cause 1), it cost a full rewrite of the docs and tickets.

## Cause 5: scope the owner added that stayed (complexity with no rework yet)

- Offline support with a service worker. Functional breakdown summary: "Q19's answer replaced my own 'no service worker in v1'" (the agent had recommended no service worker). The cost is spread over #49 (PR #156, +443), #89 (PR #202, +3730, mostly a lockfile and the build harness), #90 (PR #203, +453), #155, and the #206/#207/PR #208 chase (cause 7). It also left a v2 grilling still open (#137, creating a period offline).
- Automatic rebase of queued patches on a 409, and drains that group several patches into one commit (#52 PR #180, #53 PR #165), from functional breakdown Q17 and Q18. Built once with no rework, but they account for a large share of the 1,511 lines in `src/sync`.
- Importing 2025-2026 (#18, which reversed Q22), so that later the conversion #109 was needed.
- The estimated twelfth month (#7, ADR 0006) has a real reason behind it: the 20 euro shortfall in 2026, when the new advance came out late. Its machinery (#61, #74, `estimateTwelfthMonth.ts`, `EstimatedDialog.vue`, `estimateCopies.ts`, the `common.estimated` flag, open issue #197) is a lot of code for something done once a year.

## Cause 6: speculative, duplicate or unneeded tickets (cheap, issues only)

- #75 and #79, the `/` redirect. Never built. Closing comment: "Cancelled: the / redirect is no longer wanted." PR #177 only removed a placeholder comment (+16 -5). The owner changed their mind about navigation; there was no backend to redo.
- #78: closed by #106.
- #108: "Duplicate of #107, created from the same draft."
- #140: wontfix. "the sync status badge already tells the landlord about the offline state and the paused sync".
- #143 and #160: closed as wontfix, with "Not sure if that's still needed".
- #154: closed. The shortcuts "already exist natively in the browser".
- PR #93: closed without merging. It backfilled rejected alternatives into the summaries.

## Cause 7: tooling, environment and process overhead

- Test browser: #206 and #207, plus PR #208 (+45, closed). #207's closing comment: "the symptoms ... were seen in Free Adblocker Browser, where the app was not really installed as a PWA ... The browser is the probable cause, not the app". The end result was a troubleshooting doc (#210, PR #212).
- Decision-record churn: `docs/` totals +12,037 -10,055 lines over v1, against +18,661 -4,509 in `src/`. Examples: PR #92 (-4,708, pruning the grilling rounds), 6fbfb33 (trimming past grillings after #106), PR #255 / bc49863 (-3,829, deleting the decision folders). The retro itself put the decision docs at "about 3,000 lines that mostly repeat what the code shows".
- Icons: three commits back and forth on `components.json` under #166 (87ee592, 7e9ebfd, 0c1e08b "restore iconLibrary ... shadcn-vue falls back to lucide anyway").
- Code review skipped: the retro's H4 counts at least 13 manual runs. Most review findings were fixed before merge, so this added friction rather than rework.

## What contradicts "backend first, UI late"

- The model rewrite (#106) came from a domain ticket (#57) on 2026-11-17, before any real period screen. A screen-first prototype on sample data already existed (PR #23, 2026-11-03, `prototypes/period-table/` reading `docs/examples/2026-2027.json`). It had the "inherited" styling built in and did not reveal that the model was too complex.
- Four of the five "screen arrived after its logic" issues the retro cites (#54, #60, #67, #83) have no comments and no follow-up fixes. #61 shrank because of #106 (the model change), not because of a screen: "since #106 there is no `readingDate` ... nothing is left to build here".
- #60 (totals domain, PR #173, 2026-11-22) and #68 (totals column, PR #176, 2026-11-23) were a day apart with no rework. #54 (createPeriod, PR #138) and #81 (Nouvelle période screen, PR #187) show no rewrite of `createPeriod` in between.
- #75 and #79 were cancelled before being built, because of a change of mind about navigation, at a cost of 5 deleted lines.
- The one rework a screen did trigger (cause 2) threw away UI code, not backend code, and the UI scope was the problem.
- What still supports the retro: some of the 25 rewritten tickets would not have existed yet if screens had been sliced one at a time. That is an argument against writing detailed tickets for the whole app up front, more than an argument for building screens first.

## Items I could not settle

- What the #57 implementation feedback said. The #106 summary calls it "the dropped #57 feedback", and no file or branch for it exists in git (only commit 7140fef for #57).
  - Jeremie says: it doesn't matter. The reason I didn't keep it is already found in #106 and the Cause 1 above.
- How often the owner simply took the agent's recommendation. Pruned rounds at `4552e5c~1` hold 293 "Recommendation" lines, but the answers are not consistently formatted, so I did not compute an acceptance rate. The inheritance case (Q4 answered "A") is verified; the others are not counted.
  - Jeremie says: that is likely THE main issue. In a concern to "go faster", I agreed with the recommendation without thinking about the big picture. And often the LLM suggested more than I needed or what I didn't need. I think that the "amount of text spit in the rounds" overflowed my mind to "read everything". Hence why we made the updates to "/grilling-rounds".
- Which parts of `period-file-v2.md` (the owner's own draft for #106) were new requirements and which were only simplification. The any-start-month rule is the owner's (Q3); I did not trace the others.
  - Jeremie says: it was mostly simplification between the file schema and the formulas.
- Whether the apply dialog (#111) and the estimate IndexedDB copy (#74) earn their place in real use. There is no usage evidence in the repo.
  - #111 is absolutely useful because of the fact that the water bill comes in late.
  - #74 is also useful because it records the estimates and allow to compare them against the actual typed values for the 12th month.
- The retro's claim that "branches got tangled". I did not verify it beyond the stray commits under #166 and the #57/#106 overlap.
  - Jeremie says: I am not sure where you got that
- Whether rebasing on a 409 has ever triggered with real data. It is tested (#52), but the repo has no trace of it happening.
  - Jeremie says: as far as I know, I never had the case, but that's probably because I am a sole user of the app.
