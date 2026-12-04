# Grilling summary - feedback on the code review of issue 235 (provisional Solde)

## Shared understanding

`periodTotals` counts an uncomputable month share as 0 and exposes `provisional`, so every settlement figure is a number, and a warning icon with the tooltip "Valeur provisoire, car les saisies du mois sont incomplètes." tells when it is understated. The issue asked for the icon on "Solde" only; the review showed that the settlement sentence, the total of tenant shares and the next advance are understated too, so the icon also shows there (Q1, Q2). The next advance keeps its number with the icon rather than showing "—", because the icon says what is wrong without hiding the figure. The tooltip also closes on a second tap or a click outside, and its clipping inside the sticky table is checked in the Netlify preview (Q3). The icon stays a `span role="button"` inside the tile link: it is the only way to keep a focusable, tappable tooltip on a tile that is a link, and a stretched-link card with a real button is a possible later ticket (Q9). A closed period with an uncomputable share keeps "(final)" next to the warning (Q5). The new-period prefill returns `undefined` when the period is provisional, so its hint stays "Acompte suggéré indisponible" (Q6), and `provisional` is derived from the same list `totalTenantShares` sums, so the flag and the total cannot disagree (Q7).

## Decision index

- Q1, v01: the warning icon also shows on the settlement sentence and the total of tenant shares.
- Q2, v01: "Prochain acompte mensuel" keeps its number and gets the same icon.
- Q3, v01: the tooltip closes on a second tap or a click outside; the clipping is checked in the Netlify preview.
- Q4, v01 and Q8, v02: the question about the button was answered (it is the `span role="button"` of `ProvisionalWarning.vue`).
- Q5, v01: "(final)" stays next to the warning on a closed period.
- Q6, v01: `suggestedAdvance` returns `undefined` when the period is provisional.
- Q7, v01: `provisional` is derived from the list `totalTenantShares` sums.
- Q9, v02: the `span role="button"` stays inside the tile link.

## Rejected alternatives

- Q1: the icon on "Solde" only; not chosen, the neighbouring figures are understated too.
- Q2: no icon on the next advance, and "—" while provisional; not chosen, the icon says why without hiding the figure.
- Q3: leaving the tooltip until the preview; not chosen, a tooltip that cannot be dismissed on a phone is a defect.
- Q5: showing "(provisoire)" whenever the warning shows; not chosen, a closed period is validated complete.
- Q6: reverting it and prefilling the provisional number; not chosen, it would prefill an understated advance.
- Q7: leaving the flag built apart from the sums; not chosen, one list keeps them in agreement.
- Q9: a `title` only on the tile, and a stretched-link card with a real button; not chosen for this PR (the title fails "not on hover only"; the card changes the tile structure and its tests).

## Decided without being grilled

- The icon on the total of tenant shares, the settlement sentence and the next advance reuses `ProvisionalWarning.vue` with the same tooltip text, placed before the figure like on "Solde".
  - Correct
- The design system and `docs/reference/sheet-formulas.md` list every figure that carries the icon.
  - Correct
- A ticket for the stretched-link card (Q9 c) is not created unless you ask.
  - Create it. I picture that to have a "focusable" warning", we need a button to open the period so the tile would loose its full clickable feature.