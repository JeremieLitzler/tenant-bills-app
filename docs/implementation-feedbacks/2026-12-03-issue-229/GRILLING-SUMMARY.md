# Implementation feedback - header theme toggle (#229)

## Shared understanding

The header theme toggle cycles system > light > dark with one icon button, stores a forced choice in `localStorage` under `theme`, and the inline `index.html` script applies it before the first paint. The review found no spec gaps; its fixes already made were: blocked `localStorage` falls back to the system setting (with a test), test cleanup in `afterEach`, the header paragraph in `docs/design-system.md` and a Theme section in `docs/architecture.md`.

The judgment calls were settled as follows. The icons must follow the repo's icon rule, so they come from the `carbon` set (the set of the logout icon) instead of hand-written Lucide-style SVGs. The button becomes the shadcn `Button` (`ghost`, `icon`) so it gets hover and focus styles under the documented "buttons are always the shadcn Button" rule. The accessible name says what the click will do. The toggle stays visible on every page, including the sign-in page. Tabs are not kept in sync: one landlord, and a reload fixes it. The theme rule stays written twice (it cannot be shared with a script that runs before the app), with a comment in `useTheme.ts` telling the next editor to update `index.html` too. `useTheme.ts` gets a `NEXT` lookup instead of `indexOf` and a modulo, and clearer function names.

## Decision index

- Q1 (v01): icons come from Iconify `carbon` (`carbon:light`, `carbon:asleep`, `carbon:laptop`), generated in the sibling format.
- Q2 (v01): no `storage` event listener; tabs are not kept in sync.
- Q3 (v01): the accessible name states the current theme and the next one.
- Q4 (v01): the toggle is the shadcn `Button` with `variant="ghost"` and `size="icon"`.
- Q5 (v01): the toggle is visible on every page, signed out too.
- Q6 (v01): keep the rule in both places; a comment in `useTheme.ts` points to `index.html`. No drift test.
- Q7 (v01): `NEXT` lookup, and `stored()` and `apply()` renamed `readStoredMode()` and `applyMode()`.

## Rejected alternatives

- Q1: `lucide:*` icons (a), and keeping the hand-written icons with a doc exception (c).
- Q2: a `storage` listener (a), as extra code for a rare case.
- Q3: keeping "Changer." (a) and another wording (c).
- Q4: a plain `<button>` with a hover class (b), and no style (c).
- Q5: showing the toggle only when signed in (b).
- Q6: a test that checks the key in `index.html` (a), and a shared function on `window` (c).
- Q7: only the `NEXT` lookup (b), and neither (c).

## Decided without being grilled

- The Q1 Iconify names `carbon:light`, `carbon:asleep` and `carbon:laptop` were my proposal; I will check they exist on Iconify and tell you if one does not.
  - OK
- The French label wording for Q3 (for example "Thème : clair. Passer au thème sombre.") is mine, to be read in the UI.
  - Approved
- The 7:1 contrast of the `ghost` button in both modes is checked by me when applying Q4, with the values in `docs/design-system.md`.
  - OK
