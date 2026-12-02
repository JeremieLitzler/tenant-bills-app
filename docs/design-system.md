# Design system

Visual choices to reuse, so they are not decided again. Add a line when a choice is made.

- A disabled button is greyed out: `Button` applies `opacity-50` and `cursor-not-allowed` to `:disabled`. Never style a disabled state per call site.
- A message telling the user why something is refused or unavailable is a warning: `text-theme-warning text-sm` with the `IconTriangleAlert` icon (`size-4`), as in `PeriodListItem.vue` and `NewPeriod.vue`.
- A page's content on desktop sits in a centred container: `mx-auto w-full max-w-3xl` (the home page). Wide pages, such as the period table, do not.
- A button and the warning explaining why it is disabled are stacked and centred: `flex flex-col items-center`, with `text-center` on the message (`NewPeriod.vue`).
- A text input is `rounded border px-2 py-1` (`MonthForm.vue`, `NewPeriod.vue`).
- A disabled text input is greyed out with `disabled:opacity-50` (`PeriodSettings.vue`), the same look as a disabled button.
- An invalid value typed in an input is told right under it by the same warning (`text-theme-warning flex items-center gap-1 text-sm` with `IconTriangleAlert`, `size-4`), and nothing is saved (`PeriodSettings.vue`).
- The period page header is a grid on desktop (`md:grid-cols-[auto_1fr] md:gap-x-12`: column 1 as wide as its content, column 2 right beside it), one column on mobile with column 1 above column 2; the wide period table sits in its own row below (`pages/periods/[period]/index.vue`).
- The closing button and the checklist explaining its state are stacked and left-aligned in the second column (`flex flex-col items-start`), unlike the centred button and warning of `NewPeriod.vue`: the checklist is a list, not a one-line warning (`pages/periods/[period]/index.vue`).
- A checklist line is an `IconCircleCheck` (`text-theme-success`) or `IconCircleX` (`text-theme-error`) at `size-4 mt-1`, aligned with the first line of its label (`items-start`), so details listed under the label do not push the icon down (`CloseChecklist.vue`).
- A page-level information banner (the read-only notice, the twelfth month banner) is a box: `border-theme-warning bg-theme-warning/10 text-foreground flex items-start gap-3 rounded-lg border p-3`, with `IconTriangleAlert` at `size-5 mt-0.5 shrink-0` (`SettlementView.vue`).
- The advisory warning of a period file (a month without tariff mode or subscription unit) uses the same box as the read-only notice, under it, with its own `data-testid="period-warnings"` and no "lecture seule" wording: the period stays editable (`pages/periods/[period]/index.vue`).
- A "not found" page is `NotFound.vue`: the page-level information banner above (message with `IconTriangleAlert`) with a `Button` link back stacked and centred below it (`flex flex-col items-center gap-4`, in the `max-w-3xl` container). The way back is always a visible link, never an automatic redirect, so the landlord sees the typo.
- The "new version waiting" prompt is an info toast with no timer and an underlined `text-sm` action button, "Recharger" (`UpdatePrompt.vue`, `ToastStack.vue`). A toast `action` button always closes its toast.
- The "Installer" offer is the same kind of persistent info toast (`InstallPrompt.vue`); its confirmation is a `success` toast (green, `IconCircleCheck`, `role="status"`) that closes after 5 seconds like info.
- The brand colour is teal-800 `#115E59` with white text (7.58:1), in light and dark, also the PWA theme and background colour (`vite.config.ts`, `index.html`); the app icon (`src/assets/app-icon.svg`, copied to `public/`) pairs it with amber `#F59E0B` and white.
- The brand colour lives in `--theme-brand` (`src/assets/index.css`); shadcn's `--primary` is `var(--theme-brand)`, so the default `Button` is teal. The same teal-800 is used in dark mode. Buttons are always the shadcn `Button` (default for the main action, `outline` for a secondary one such as "Rafraîchir"), never hand-styled.
- The header shows the app icon (`src/assets/app-icon.svg`, `size-6`) left of the app name; below Tailwind `sm` (640px) only the icon shows, and the name stays as the link's `aria-label`. The "Se déconnecter" button is the `IconLogout` icon (`size-5`) on mobile and underlined text from `sm`, with a `|` separator after the user name from `sm` only (`AppShell.vue`).
- To add an icon, ask the user for its Iconify name (for example `carbon:logout`); never pick one yourself. Retrieve it from https://icon-sets.iconify.design/ with "Generate component" and the option "Split SVG = Do not split", and save it as `src/components/icons/Icon<Name>.vue` like its siblings (`<script setup lang="ts"></script>`, an `<svg>` of `1em` using `currentColor`). Size it where it is used (`size-4`, `size-5`).
- Every link and enabled button shows the pointer cursor, set once for `a[href]`, `button:not(:disabled)` and `[role='button']` in `src/assets/index.css`; never add `cursor-pointer` per call site. A disabled one keeps `cursor-not-allowed`.

## Colours and contrast (#142)

The app follows the system setting (`prefers-color-scheme`): an inline script in `index.html` sets the `dark` class on `<html>` before the first paint and follows OS changes; `color-scheme` is declared on `:root` and `.dark`. There is no toggle. The bar is WCAG AAA: 7:1 for text, 3:1 for icons, borders and dots. Values live in `src/assets/index.css`; ratios are measured on the real values (oklch converted to sRGB).

- Light surface: background and card white, foreground `oklch(0.145 0 0)` (19.80:1), muted text `oklch(0.44 0 0)` (7.81:1 on white, 7.17:1 on `--muted`).
- Dark surface: a dark teal tint, background `oklch(0.16 0.015 190)`, card `oklch(0.21 0.02 190)` (not pure black: black made the outlined buttons vanish), foreground `oklch(0.985 0 0)` (18.58:1), muted text `oklch(0.78 0 0)` (9.67:1 on the background, 8.81:1 on the card, 7.55:1 on `--muted` `oklch(0.269 0 0)`; the shadcn 0.708 gave 5.86:1 there).
- Brand `--theme-brand` teal-800 `#115E59`, `--primary-foreground` white: 7.58:1 in both modes.
- Light status (Tailwind 800 shades, text on white): info `oklch(0.424 0.199 265.638)` 8.82:1, success `oklch(0.448 0.119 151.328)` 7.13:1, warning `oklch(0.473 0.137 46.201)` 7.09:1, error `oklch(0.444 0.177 26.899)` 8.36:1. Icons on the 10% toast tint: 6.08 to 7.47:1.
- Dark status (text on the background / on the card): info `oklch(0.76 0.14 254.624)` 8.92 / 8.13:1, success `oklch(0.792 0.209 151.711)` 10.90 / 9.93:1, warning `oklch(0.828 0.189 84.429)` 11.26 / 10.26:1, error `oklch(0.79 0.16 22.216)` 8.71 / 7.94:1 (Tailwind's blue-400 and red-400 gave 6.70 and 6.45:1 on the tinted card, so they are lighter). Icons on the 10% toast tint: 6.38 to 9.59:1.
- `--theme-warning-foreground` is the text of the warning button: white in light (7.09:1), `oklch(0.145 0 0)` in dark (11.49:1). Never add a `dark:` class to a component for it.
- - The outlined button (the default `Button`: back, "Rafraîchir", "Consulter la situation comptable") has its own `--button-border`: `--border` in light, `oklch(0.55 0 0)` in dark (3.97:1 on the page), because its fill is the page colour.
- Known gaps under 3:1, kept as shadcn ships them (not a text or icon pair): the other borders, 1.26:1 in light and 1.33:1 (white at 10%) on the dark card; and the filled brand button edge on the dark background, 2.56:1 (its white text is 7.58:1).
