# Dark mode - grilling summary (#142)

## Shared understanding

The app gets a dark mode that follows the system setting (`prefers-color-scheme`). There is no toggle for now: a header toggle that overrides the system setting is deferred to a separate issue labelled `v2`. Dark styling keeps the class-based tokens already in `src/assets/index.css` (`.dark` and `@custom-variant dark`); a small inline script in the `<head>` of `index.html` sets `.dark` on `<html>` before the first paint and follows system changes, so the later toggle only changes where that class comes from. `color-scheme: light` on `:root` and `color-scheme: dark` on `.dark` make scrollbars and native inputs follow the theme.

The contrast bar is WCAG AAA: 7:1 for text, in both modes and in this one implementation issue. That bar drove the palette away from the starting point of #139 and #88: the shipped light palette (Tailwind 600 status shades, teal-700 brand with white text, a mid-grey muted text) measures 3.2 to 5.5:1, so the light palette changes too. Teal-700 with white text is 5.47:1 and cannot pass, so the brand moves one step to teal-800, with white text, in both modes. This was a reversal of the first answer (keep teal-700 in dark), which could not coexist with AAA.

Light mode: `--theme-brand` is teal-800 `#115E59`; the four status colours are the 800 shades (blue-800, green-800, amber-800, red-800), all at or above 7.09:1 on white; `--muted-foreground` is darkened to about `oklch(0.44 0 0)`. Dark mode: the brand stays teal-800 with white text; the four status colours are the 400 shades (8.26, 12.05, 12.58 and 7.59:1 on pure black); the surface is true black with a near-black card (`oklch(0.15 0 0)`). The warning button text is a `--theme-warning-foreground` token, white in light and near-black in dark, so the component carries no `dark:` class. The PWA colours (`theme-color`, `theme_color`, `background_color`) and the app icon follow the brand to teal-800, so the browser bar, splash and buttons do not drift.

Verification is a manual test script under `docs/manual-tests/` (each page and toast level with the OS set to dark, and the shipped light palette re-checked) and the contrast ratios of every light and dark value recorded in `docs/design-system.md`.

The prototype `prototypes/dark-mode/index.html` is kept in the repo, next to `prototypes/period-table`, as the primary source for the palettes compared.

## Decision index

- Q1 (v01): follow the system setting now; a toggle overriding it later, as a separate `v2` issue.
- Q2 (v01), Q2b (v02), Q2c (v03): brand colour. Q2c final: teal-800 `#115E59` with white text in both modes.
- Q3 (v01), Q3b (v02): dark status colours are the Tailwind 400 shades.
- Q4 (v01): contrast bar is WCAG AAA, 7:1 for text.
- Q5 (v01), Q5b (v02): dark surface is true black with a near-black card.
- Q6 (v01), Q6b (v04): the PWA colours and the app icon follow the brand to teal-800.
- Q7 (v01), Q7b (v03): a `--theme-warning-foreground` token, white in light and near-black in dark.
- Q8 (v01): manual test script plus the ratios recorded in `docs/design-system.md`.
- Q9 (v02): the 7:1 bar applies to both modes, in this implementation issue.
- Q11 (v03): light status colours are the 800 shades, one token each.
- Q12 (v03): light `--muted-foreground` darkened to about `oklch(0.44 0 0)`.
- Q14 (v04): an inline `<head>` script sets the `.dark` class from the system setting.
- Q15 (v04): `color-scheme` declared on `:root` and `.dark`.

## Rejected alternatives

- Q1: a manual toggle only, and a toggle plus the system setting from the start; the toggle is kept for a `v2` issue.
- Q2c: teal-800 in light but teal-500 with near-black text in dark, because the brand should be one colour in both modes (the Q2b wish); keeping teal-700 as a documented exception to AAA, because Q4 and Q9 set the bar.
- Q3b: the 300 shades, because the 400 shades already clear 7:1 on black.
- Q5b: shadcn's neutral greys and a teal-tinted grey; true black was chosen.
- Q6b: PWA colours changing but the icon staying teal-700, and no change at all.
- Q7b: a `dark:text-black` class on the button variant, instead of a token.
- Q11: one 800 token plus a lighter 600 token for dots, icons and borders (two tokens per colour), and keeping amber at 600.
- Q12: keeping the muted text as shipped as an exception.
- Q14: a CSS-only `@media (prefers-color-scheme: dark)`, and adding the class from a Vue composable (flash of light).
- Q15: leaving the browser defaults for native controls.

## Decided without being grilled

- The dark card is `oklch(0.15 0 0)` and the borders are shadcn's white at 10% and 15%, as in the prototype; I did not check them against 3:1.
  - Approved
- The unused shadcn tokens (`--chart-*`, `--sidebar-*`, `--ring`) keep their shadcn values; the `.dark` `--primary` (light grey) is replaced by the brand.
  - OK for now. I'll report any issue
- Teal-800 with white text measures 7.58:1 by script; the amber-800 and green-800 text margins are 0.09 and 0.13, so the implementation must verify the exact oklch values, not the Tailwind hex.
  - OK
- Changing the icon means regenerating `public/pwa-*.png` and `public/favicon.svg` (`scripts/generate-icons.mjs`), and `tests/build/pwa.spec.ts` and `docs/architecture.md` mention `#0F766E`.
  - Approved
- No ADR: the decision is cheap to reverse (token values).
  - Approved
- The glossary has no dark mode term, so `GLOSSARY.md` is unchanged.
  - Approved

## Next

- An implementation issue (palette, `index.html` script, `color-scheme`, PWA colours and icon, `docs/design-system.md` ratios and the line that says "dark-mode value is decided with #142", manual test).
- A separate issue labelled `v2` for the header toggle that overrides the system setting.
