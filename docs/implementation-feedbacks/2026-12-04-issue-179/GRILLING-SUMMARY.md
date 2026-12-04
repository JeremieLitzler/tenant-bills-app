# Grilling summary - feedback on the code review of issue 179 (redesign the homepage)

## Shared understanding

The home page tiles were built as the grilling of issue 179 decided. The review left four judgment calls; three confirm the implementation and one changes a word. The tile keeps loading what it needs for its own status (a second `usePeriod` on the previous period). The closed balance label becomes "(final)", the word the settlement page already uses for a closed period. The uncomputable balance stays "Solde : —", like the settlement table, until #235. The period page header and the settlement header row stay in the `max-w-6xl` container, and a `periodStatus` that throws still shows "Aucun statut".

## Decision index

- Q1, v01: the tile keeps its own second `usePeriod` for the previous period; the list passes only neighbour ids.
- Q2, v01: the closed balance label is "(final)", not "(définitif)".
- Q3, v01: an uncomputable balance reads "Solde : —".
- Q4, v01: the period page header and the settlement header row use `max-w-6xl`.
- Q5, v01: a throwing `periodStatus` shows "Aucun statut" with the summary lines, no toast.

## Rejected alternatives

- Q1: the list passing `previousOpen` and `nextDrafted`; not chosen, it moves loading into the list for no visible gain.
- Q2: "(définitif)" and no label when closed; not chosen, "(final)" matches the settlement page.
- Q3: "Solde indisponible" and hiding the line; not chosen, the table already shows "—".
- Q4: `max-w-3xl` and another width; not chosen, the header has two columns.
- Q5: a toast, and "En cours" as a fallback; not chosen, the data is inconsistent and a toast would repeat.

## Decided without being grilled

- Status labels, badge classes and design-system colours stay as three maps of the same four states; `money` and the import order in `pages/index.vue` stay as they are.
  - Approved
