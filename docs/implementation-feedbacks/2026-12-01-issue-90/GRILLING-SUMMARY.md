# Grilling summary - feedback on the code review of issue 90 (update prompt)

## Shared understanding

The "new version waiting" prompt is not an inline banner but an info toast in the global toast stack (#139), as issue comment 7035868668 allowed. The toast stack gains two things: an optional action button and the ability to stay until acted on (no 5 second timer). The prompt reads "Nouvelle version disponible. Vos modifications en attente sont conservées." with a "Recharger" button that applies the waiting version. It shows wherever the shell shows, including the sign-in page. `UpdatePrompt.spec.ts` keeps mocking the plugin's helper; a global Vitest alias stubs `virtual:pwa-register/vue` for every other spec that mounts the shell.

The inline banner and its design-system line are replaced by the toast; the design-system line is rewritten to describe the toast action button.

## Decision index

- Q1, v01: use an info toast with an action button and no timer, not an inline banner.
- Q2, v01: message "Nouvelle version disponible. Vos modifications en attente sont conservées." plus a "Recharger" button.
- Q3, v01: show the prompt everywhere the shell shows, signed in or not.
- Q4, v01: keep the global alias and the stub in `vitest.config.ts` / `tests/stubs/`.

## Rejected alternatives

- Q1: inline banner between the header and `main` - rejected, no reason given beyond choosing the toast.
- Q2: bare "Nouvelle version disponible" + "Recharger" - rejected in favour of the reassurance about pending edits.
- Q3: show only while signed in - rejected.
- Q4: a `vi.mock` in each spec that mounts the shell - rejected.

## Decided without being asked

- The toast's "no timer" is a per-toast option (for example a `persistent` flag), and the action is `{ label, onClick }`; the toast closes when "Recharger" is clicked or it is closed with "Fermer".
  - Approved
- The toast message is deduplicated by text as today, so it appears once even if the helper reports twice.
  - Ok
- Because the stack shows 3 toasts, the update toast may wait behind others; it is not given priority.
  - Ok
