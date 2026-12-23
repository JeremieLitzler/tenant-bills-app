# Design system

UI decisions made once, so they are not asked again. Each rule names the component or token that applies it; the classes live in the code. A look used twice becomes a component, and this file names the component. Accessibility rules are in [`accessibility.md`](accessibility.md).

## Buttons

- Every button is `Button` (`src/components/ui/button/Button.vue`), never hand-styled. Three looks: outlined (default, secondary action), `accent` (the main action, brand colour), `warning` (confirms a risky step).
- Every button shows a hover and a focus ring; a disabled one is greyed out with the not-allowed cursor. Set in `Button`, never per call site.
- Links and buttons get the pointer cursor globally (`src/assets/index.css`).
- A clickable card (home tile) is a stretched link: the link sits on the title with `after:absolute after:inset-0` inside a `relative` card, and any real button in the card gets `relative z-10`. Never a button or a `role="button"` inside the link.

## Colours

- Five categories, as tokens in `src/assets/index.css`, never raw colours: brand (`--theme-brand`), error, warning, info (plus success for confirmations), muted (`--muted`, `--muted-foreground`).
- Each category has a light and a dark value at WCAG AAA (7:1 text, 3:1 icons); a component never adds a `dark:` class for colour.
- A refusal or an "unavailable because…" message is a warning; a failure is an error; a neutral notice is info.

## Pages

- Desktop: content sits in one centred container, narrow for forms and notices, wide for grids and tables.
- Mobile: one column, the same order as desktop read left to right.
- Every page has a visible way back (a `Button` link), never an automatic redirect.
- Every loaded page has the same three states: loading, not found (`NotFound.vue`), retry.

## Shared component families

- Toasts (`ToastStack.vue`):
  - one look per category
  - `info` and `success` close after 5 s, and the green sync banner (`SyncBadge.vue`) follows the same timer
  - `warning` and `error` stay until dismissed.
- Page banners: one bordered box per category, the icon on the left (first used in `SettlementView.vue`). The warning one is `WarningBox.vue`.
- Status badges: a rounded pill, the status always written, the colour from its category.
- Icons: ask the user for the Iconify name, then save it as `src/components/icons/Icon<Name>.vue` like its siblings; never pick one yourself.
