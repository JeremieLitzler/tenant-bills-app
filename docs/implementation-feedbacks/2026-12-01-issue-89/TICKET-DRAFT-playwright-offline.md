# Draft ticket: browser test of the offline app shell

Not posted. Title: Playwright test: the installed app shell opens offline

## Parent

#36 (spec F9 PWA), after #89.

## What to build

#89 tests the built service worker in Node (real Workbox, fake scope, fake Cache API). That proves the worker's behaviour but not a browser's. Add one Playwright test against `vite preview`: register the worker, go offline, reload a deep link and assert the shell renders.

- This is an exception to the line "End to end: no Playwright in v1" in `docs/architecture-tests.md`: scoped to this one test (no sign-in, no GitHub calls). The doc is updated with the exception.
- Weigh the CI cost on its own: the dependency (`@playwright/test`), the browser download and the run time in `pull-request.yml`.
- The Node build test of #89 stays.

## Acceptance criteria

- [ ] A Playwright test loads the built app, waits for the worker, goes offline, reloads a deep link and finds the app shell
- [ ] CI runs it after the build step
- [ ] `docs/architecture-tests.md` states the exception
