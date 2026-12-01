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
- The "new version waiting" prompt is an info toast with no timer and an underlined `text-sm` action button, "Recharger" (`UpdatePrompt.vue`, `ToastStack.vue`). A toast `action` button always closes its toast.
- The "Installer" offer is the same kind of persistent info toast (`InstallPrompt.vue`); its confirmation is a `success` toast (green, `IconCircleCheck`, `role="status"`) that closes after 5 seconds like info.
- The brand colour is teal-700 `#0F766E`, also the PWA theme and background colour (`vite.config.ts`, `index.html`); the app icon (`src/assets/app-icon.svg`, copied to `public/`) pairs it with amber `#F59E0B` and white.
- The brand colour lives in `--theme-brand` (`src/assets/index.css`); shadcn's `--primary` is `var(--theme-brand)`, so the default `Button` is teal. Its dark-mode value is decided with #142. Buttons are always the shadcn `Button` (default for the main action, `outline` for a secondary one such as "Rafraîchir"), never hand-styled.
- The header shows the app icon (`src/assets/app-icon.svg`, `size-6`) left of the app name; below Tailwind `sm` (640px) only the icon shows, and the name stays as the link's `aria-label`. The "Se déconnecter" button is the `IconLogout` icon (`size-5`) on mobile and underlined text from `sm`, with a `|` separator after the user name from `sm` only (`AppShell.vue`).
- To add an icon, ask the user for its Iconify name (for example `carbon:logout`); never pick one yourself. Retrieve it from https://icon-sets.iconify.design/ with "Generate component" and the option "Split SVG = Do not split", and save it as `src/components/icons/Icon<Name>.vue` like its siblings (`<script setup lang="ts"></script>`, an `<svg>` of `1em` using `currentColor`). Size it where it is used (`size-4`, `size-5`).
- Every link and enabled button shows the pointer cursor, set once for `a[href]`, `button:not(:disabled)` and `[role='button']` in `src/assets/index.css`; never add `cursor-pointer` per call site. A disabled one keeps `cursor-not-allowed`.
