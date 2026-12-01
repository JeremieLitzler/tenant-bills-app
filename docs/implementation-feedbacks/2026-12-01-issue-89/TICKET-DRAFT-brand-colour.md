# Draft ticket: wire the brand colour into the app

Not posted. Title: Wire the brand colour (`--theme-brand`) into the theme and the buttons

## Parent

#88 (PWA identity inputs) decided the colour; #89 shipped the PWA. Ahead of #179 (Redesign Homepage) and #142 (Grill dark mode).

## What to build

#88 chose teal-700 `#0F766E` as the brand colour (also the PWA theme and background colour) but coded nothing. Today `src/assets/index.css` has no `--theme-brand` and shadcn's `--primary` is still near black (`oklch(0.205 0 0)`).

- Define `--theme-brand` in `src/assets/index.css` and set `--primary` to `var(--theme-brand)`, so the copied shadcn components follow. A value for dark mode is decided with #142.
- Switch the hand-styled buttons to the shadcn `Button`: the sign-in button (default variant) and "Rafraîchir" (`outline`).
- Record it in `docs/design-system.md`.

## Acceptance criteria

- [ ] `--theme-brand` exists and `--primary` uses it
- [ ] The sign-in button and "Rafraîchir" are the shadcn `Button`
- [ ] The design system doc says where the brand colour lives
