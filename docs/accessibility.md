# Accessibility

The accessibility rules every screen follows (decided in #67, #70, #120, #142, #148, #204, #229, #234, #235). Contrast is in [`design-system.md`](design-system.md), "Colours"; the period table's keys are in [`architecture.md`](architecture.md#keyboard-and-mouse).

## Rules

- Everything works with the keyboard alone, and focus is always visible: `Button` draws a `focus-visible` outline; never remove an outline.
- A control without visible text has an accessible name from `src/i18n/fr.ts`: the app name on the header link on a phone, "Se déconnecter", the toast's "Fermer". The theme toggle's name gives the current theme and the next one.
- An icon that carries meaning has `role="img"` and an `aria-label` (the section icons of `MonthForm.vue`), or a `sr-only` text beside it (yes/no in `CloseChecklist.vue`). A decorative icon is `aria-hidden`.
- Colour never carries meaning alone: a badge writes its status, a checklist line has its yes/no text, a warning icon has its label.
- An element that needs a tooltip gets a clickable "i" icon (a real button with an accessible name) that shows the tooltip text on any device: click, tap or keyboard, never hover only. A warning keeps its warning icon as the trigger (`ProvisionalWarning.vue`).
- No native `title` for an explanation: a phone or the keyboard cannot reach it. Show a visible text instead (the warning bubble of a selected cell, the tooltip of `ProvisionalWarning.vue`, linked with `aria-describedby`).
- Announcements never take the focus. Warning and error toasts are `role="alert"`, info and success ones `role="status"`; a status line on a page is `role="status"`.
- Every form field is inside its `<label>`. An invalid field gets `aria-invalid` and a `role="alert"` message under it.
- Collapsible sections: native `<details>`/`<summary>` in the month form; a header-row button with `aria-expanded` in the table.
- The period table is an ARIA grid: one Tab stop, `aria-activedescendant`, `aria-selected` on the selected cell. Its help line ("Naviguez dans le tableau avec les touches fléchées.") shows only on `focus-visible`, keeps its space when hidden, and is linked with `aria-describedby`. The Total cells keep `role="gridcell"` but the arrows skip them.
- Decoration in a table (the ghost month columns) is `aria-hidden`, and the table carries `aria-colcount` with the real column count (`PeriodTable.vue`, `SettlementView.vue`).

## Known gaps (code that breaks a rule above)

- `ProvisionalWarning.vue` is a `span role="button"` inside the tile link; #239 replaces it with a real button.
- `PeriodCell.vue:63` explains "edited after close" with a native `title`; #256 replaces it with an "i" icon.
