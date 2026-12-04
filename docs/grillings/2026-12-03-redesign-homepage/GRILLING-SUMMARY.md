# Grilling summary - redesign the homepage (issue 179)

## Shared understanding

Issue #179 asks to turn the home page, a plain list of period ids with an Ouverte/Clôturée label, into a grid of summary tiles. The page keeps its centred container but widens it to `max-w-6xl` on desktop, with 3 tiles per row from `lg`, 2 from `md` and 1 below. The header and the settlement of the period page also sit in a centred container, like the month form already does; the 12-month table keeps the full width. This becomes a design-system rule, replacing the "wide pages do not" line. The table's columns stretch when a period has few months, so a maximum column width, with its own second prototype, goes to a new issue created once the grilling is done and the prototype for this proposal is chosen; the relaxed strict rule for the balance (see below) goes to a second new issue created at the same time.

"Use container" meant the page-level container, not a box around the list; each period is still a card (a bordered, rounded box) inside it, because the badge at its top right and the summary have to read as one unit. The whole card is the link to the period page. The title is the period id only and uses `h2`. "Bienvenue" is removed and "Périodes" becomes the page title. Tiles are ordered newest first ("2026-2027" before "2025-2026"). The loading, error and empty states and the "Nouvelle période" button stay as they are, above and under the grid. A tile whose file cannot be loaded keeps its id as the link and shows "Aucun statut" with the warning icon where the badge goes, without summary lines.

Each tile loads its full period file (as the rows do today), and the figures are computed in the tile with `computePeriodFigures`; no index file, since it would be a second source of truth next to the file (ADR 0008). #184 (status without a per-file fetch) is no longer needed for this page.

A tile shows:

- the status badge at the top right;
- "n / 12 mois";
- one warning count (month warnings and period-file warnings together), hidden at 0;
- the running total of the tenant share for each of the six sections;
- and the balance as a sentence ("Le bailleur doit X au locataire" or "Le locataire doit X au bailleur"), labelled provisional unless the period is closed.

The balance is the advances received so far minus the six section totals, exactly as the settlement page computes them (`periodTotals`, with its strict rule: one month that cannot be computed makes the section total, the total tenant shares and the balance "-"). No new computation is added: the tile and the settlement page always agree. The strict rule is judged too strict: a follow-up issue, created with the column-width issue, will count an incomplete month as 0 in `periodTotals` so that the balance can be computed, and will show a warning icon on the "Solde" figure with the tooltip "Valeur provisoire, car les saisies du mois sont incomplètes." (shown on keyboard focus, click or tap, not on hover only), on the settlement page and the tile alike.

The badge shows the four documented statuses (Brouillon, En cours, En clôture, Clôturée), which no screen used before. They are computed by `periodStatus` from the neighbours in the list sorted by id: a period is a draft while the previous period is open (the current code rule; the documented rule of #194, draft only with one month, stays out of this PR), and a period is `ending` with twelve months, not closed, and a next period existing, until it is closed. Colours: Brouillon muted outline, En cours info, En clôture warning, Clôturée success; the status is always written.

The prototype is a single static `prototypes/homepage/index.html` with sample data, kept in the repo, and the real tiles are built in the same PR.

## Decision index

- Q1, v01 and Q1b, v02: the page-level container sets the width; each period is a card inside it.
- Q2, v01: container `max-w-6xl`; 3 tiles per row from `lg`, 2 from `md`, 1 below; the design-system line is updated.
- Q3, v01: one full period load per tile, figures computed in the tile; #184 not needed for this page.
- Q4, v01 and Q4b, v02: the badge shows the four documented statuses.
- Q5, v01: "n / 12 mois".
- Q6, v01: one warning count, month and period-file warnings together.
- Q7, v01: the count is hidden at 0 (read from the answer "As").
- Q8, v01 and Q8b, v02: section totals are the sum of the tenant share; the balance is the advances received minus the section totals.
- Q9, v01: the balance as a sentence, provisional unless the period is closed.
- Q10, v01: a static `prototypes/homepage/index.html` with sample data, kept in the repo.
- Q11, v02: header and settlement of the period page in a centred container; table full width; column maximum width in a new issue.
- Q12, v03: the new issue is created after the grilling, once the prototype is chosen.
- Q13, v03 and Q13c, v05: `ending` is twelve months, not closed, and a next period exists in the id-sorted list.
- Q14b, v04: the tile uses the current `periodStatus` draft rule; #194 stays separate.
- Q15, v03: badge colours, as above.
- Q16, v03: the whole tile is the link.
- Q17, v03: newest period first.
- Q18, v03 and Q18b, v06: the tile reuses `periodTotals` as it is (strict rule, "-" when a month cannot be computed); counting an incomplete month as 0 with a warning icon and tooltip on "Solde" is a follow-up issue for both screens.
- Q19, v03: loading, error and empty states and `NewPeriod` unchanged.
- Q20, v03: a tile with an unloadable file shows the id and "Aucun statut".
- Q21, v04: the title is the period id only.
- Q22, v04: "Bienvenue" removed; "Périodes" is the page title.

## Rejected alternatives

- Q1: a card around the whole list, and tiles without a box (Q1b); not chosen, the page container sets the width and each tile needs a visible edge.
- Q2: keeping `max-w-3xl` with 3 tiles per row, or a widened container with 3 tiles from `md`; not chosen.
- Q3: an index file in the data repo; not chosen, a second source of truth. Doing #184 first; not chosen.
- Q4: only Ouverte and Clôturée, and a "Période en cours" marker; not chosen, "B for the status easy to read".
- Q5: a count of complete months, and 12 dots; not chosen.
- Q6: month warnings only, and two separate numbers; not chosen.
- Q8: the whole bill, and both tenant share and whole bill; not chosen.
- Q9: the balance only when closed, or only from the twelfth month; not chosen.
- Q10: a full Vite app, and no separate prototype; not chosen.
- Q11: one rule for every page including the table, and the container for the home page only; not chosen, "the 12-month table needs the width".
- Q13: a stored `previousPeriod` field, and `ending` falling back to `ongoing` once the next period has two months; not chosen. Changing the documented rule of `ending`; not chosen.
- Q14: implementing the documented draft rule here (closing #194), and doing #194 first; not chosen.
- Q15: one neutral outline for all badges; not chosen.
- Q16: only the id as a link; not chosen.
- Q17: oldest first; not chosen.
- Q18: sums over the computable months only, with the balance over the months where all six sections are computable and "(n mois comptés)" (the first choice of v03); dropped, it would make the tile differ from the settlement page. Summing per section but keeping the strict balance; not chosen.
- Q19: skeleton tiles, and "Nouvelle période" as a last tile; not chosen.
- Q20: hiding the tile, and a "Réessayer" button per tile; not chosen.
- Q21: the tenant name under the id; not chosen.
- Q22: keeping "Bienvenue"; not chosen.

## Decided without being grilled

- Previous and next periods are the neighbours in the list sorted by id; a tile reads the previous and next period's files through `usePeriod`.
  - OK
- The status labels and the French wording of the tile ("mois", "avertissement", the balance sentences) go into `src/i18n/fr.ts`.
  - labels always do
- The prototype shows several variants of the tile side by side, in light and dark mode, so that you can choose; the design system (width rule, tile card, badge colours) is updated with the choice, as AGENTS.md asks.
  - OK
- No ADR: nothing here is hard to reverse. No glossary change: the draft period line stays until #194.
  - Yes

## Prototype outcome

- Home page tile: variant A "Fiche" of `prototypes/homepage/index.html` (stacked card: id and badge, 12-segment month bar with "n / 12 mois" and the warning count, one label and amount line per section, balance sentence in a footer with its provisional or final label). Variants B (balance as the hero figure) and C (dense table with a coloured band) are not chosen.
- Table columns: variant D of `prototypes/period-table-columns/index.html` (columns capped at 9rem, table on the left, the months not yet initialised shown as dashed ghost columns up to twelve), applied to both the period table and the settlement page. Variants A (today, evenly split), B (capped, on the left) and C (capped, centred) are not chosen. This is the subject of a follow-up issue.
- The two prototypes stay in the repo, like `prototypes/period-table/`; the implementation session builds the real tiles and the real columns from variants A and D.

## Follow-up issues

- #234: cap the month column width of the period table and the settlement page (variant D).
- #235: compute the "Solde" with an incomplete month counted as 0, with a provisional warning and tooltip.
- #194 (draft rule of `periodStatus`) and #184 (status without a per-file fetch) stay as they are.
