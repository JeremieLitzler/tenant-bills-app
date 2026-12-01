# Grilling summary — "Install the App" toast (issue #204)

## Shared understanding

The app is an installable PWA (manifest with `display: 'standalone'`), but nothing tells the landlord they can install it. This grilling settled a toast that offers the installation, built on the global toast stack from `docs/grillings/2026-11-20-global-toast-notifications`.

The toast uses the browser's `beforeinstallprompt` event: the app keeps the event, and shows an info toast with an "Installer" button when the event fires and the app is not already in standalone display. The button calls `prompt()`. It is persistent (an info toast normally closes after 5 seconds, too short to decide to install), like the update prompt, and has the close button every toast already has. It is triggered from the signed-in layout next to `UpdatePrompt`, so never on the sign-in page.

iOS Safari is out of v1: it never fires `beforeinstallprompt`, and the landlord cannot test a manual-steps toast there.

If the landlord closes the toast, or declines the browser's own dialog after clicking "Installer", a `localStorage` flag stops the toast from showing again on that browser; the browser menu still offers installation. A saved event can be used once, so a decline cannot be retried anyway.

When the browser fires `appinstalled`, whatever the route (the toast or the browser menu), the install toast closes and a success toast says "L'application est installée. Chaque page visitée sera disponible hors ligne." That adds the `success` level to the toast stack, which the toast grilling left until a message needed it: green `--theme-success`, `CircleCheck` icon, `role="status"`, closing after 5 seconds like info. The success sentence's second part matches what the code does today for the period list and for each period already opened (copies in IndexedDB), not for pages that have no data to keep.

Tests are a unit spec like `UpdatePrompt.spec.ts` with a faked `beforeinstallprompt`, plus one more acceptance line in the manual phone check #91.

No term enters `GLOSSARY.md` and no ADR is needed: every choice is cheap to reverse.

## Decision index

- Q1 (v01): the toast shows when `beforeinstallprompt` fires and the app is not in standalone display.
- Q2 (v01): no iOS support in v1.
- Q3 (v01): the toast is persistent, with the existing "x" close button (already on every toast, no new work).
- Q4 (v01): once closed, it never shows again on that browser (`localStorage` flag).
- Q5 (v01): triggered in the layout next to `UpdatePrompt`, signed-in pages only.
- Q6 (v01): info level, "Installer" button, message "Installez l'application sur cet appareil pour l'ouvrir plus vite et l'utiliser hors ligne."
- Q7 (v01): on `appinstalled` the install toast closes and a success toast shows.
- Q8 (v01): a unit spec plus one more acceptance line in #91.
- Q9 (v02): success text "L'application est installée. Chaque page visitée sera disponible hors ligne."
- Q10 (v02): the success toast closes after 5 seconds, `role="status"`, close button.
- Q11 (v02): every `appinstalled` shows the success toast, whatever the route.
- Q12 (v02): declining the native dialog counts as a close; the flag is set.

## Rejected alternatives

- Q1: showing it only after some use of the app, and a header or menu button instead of a toast; both lost to the simple event-driven toast the issue asks for.
- Q2: an iOS toast with manual steps lost because "I cannot test B".
- Q3: the standard 5 seconds lost because it is too short to decide.
- Q4: showing on every visit, or again after 30 days; both lost to a one-line flag.
- Q5: also showing on the sign-in page lost because it competes with sign-in error toasts.
- Q7: close without confirmation, and no reaction at all; both lost to a success toast.
- Q10: a persistent success toast lost because there is nothing to act on.
- Q11: success only when the install started from the toast lost because it needs a flag for no gain.
- Q12: showing again after a decline lost to consistency with Q4.

## Decided without grilling

- The listener lives in a small composable (for example `useInstallPrompt`), mounted next to `UpdatePrompt`, and the `localStorage` key name is the implementer's choice.
  - Approved
- The success look adds an `IconCircleCheck` component next to the existing icon components, following the palette and icon already settled for success.
  - Approved
- The issue #204 body is updated with this summary's behaviour and the label `needs-triage` is replaced by `ready-for-agent` once you confirm.
  - Approved.

**IMPORTANT**: Make a note in the architectude docs that Safari isn't tested.
