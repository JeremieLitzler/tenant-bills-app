# Grilling summary - feedback on the code review of issue #89 (installable app shell)

## Shared understanding

Issue #89 was implemented (plugin, manifest, icons, service worker, build test, CI step, tests doc) and reviewed along two axes; the review left eight judgment calls, settled over five rounds. The brand colour was missing from `docs/design-system.md` and was fixed before the drill (commit 894ee13).

What stays as built: the favicon, its precache entry and the `theme-color` meta tag (they cost one file and colour the browser bar before the manifest is read), the literal `#0F766E` in `vite.config.ts` and `index.html` (the manifest needs a literal anyway, and the colour is recorded in the design system), and the comment above `registerType: 'prompt'` (the update prompt ticket removes it).

What changes in this pull request: a `<meta name="description">` in `index.html` with the manifest description (volunteered for SEO); `<title>` becomes "Factures Locataire Simplifiées" so the tab, the window and the home screen agree; a "PWA" section in `docs/architecture.md` (what is cached, what is not, why) with `tests/build` and `vitest.build.config.ts` added to the layout tree, and no ADR; the build test also asserts the theme and background colours; the icon generation script is committed (`scripts/generate-icons.mjs`) with `sharp` as a dev dependency, so the icons can be regenerated when the artwork changes.

The build test changes the most. The two assertions that read the minified `dist/sw.js` (the `denylist` text and the `registerRoute` count) are replaced by a test of the real worker's behaviour, in Node, without a browser: the built `sw.js` and the real Workbox file from `dist/` are loaded in `node:vm` with a fake `self`, a fake `caches` and a fake `fetch` serving files from `dist/`; the test fires `install`, goes offline and asserts a deep link is answered from the precache (the shell opens offline), and that navigations and fetches to `/.netlify/functions/*` are never answered by the worker. It is combined with static checks: every file `dist/index.html` references is in the precache list and exists in `dist/`, and each icon's real size matches the manifest. A Workbox or plugin change that alters behaviour then fails the build; one that only changes the output text does not. A real browser test (Playwright) was wanted but contradicts "no Playwright in v1" and the text of #89, so it becomes a follow-up ticket. The brand colour wiring from the #88 discussion (`--theme-brand`, `--primary`, the shadcn `Button` for sign-in and "Rafraîchir") is not in #89 either: it becomes a new ticket, ahead of #179 and #142.

Nothing was changed in code, docs or tickets while the drill was open. Section 4 of the skill applies next: the code and doc changes above, then the full test suite, type-check and lint, one commit. The two ticket drafts are written for your approval and nothing is posted before it.

## Decision index

- Q1, v01: keep the favicon, its precache entry and the `theme-color` meta tag (option A), and add a `<meta name="description">` for SEO.
- Q2, v01: how the build test reads the worker; reopened as a question, settled by Q13.
- Q3, v01: where the brand colour lives; reopened as a question, settled by Q11 and Q12.
- Q4, v01: a short "PWA" section and the layout tree lines in `docs/architecture.md`, no ADR (option A).
- Q5, v01: the build test asserts the theme and background colours, not the description (option B).
- Q6, v01: commit the icon generation script and add `sharp` as a dev dependency (option B).
- Q7, v01: `<title>` becomes the full app name (option A).
- Q8, v01: keep the comment above `registerType: 'prompt'` (option A).
- Q9, v02: a request for research on tests that fail the build when the PWA breaks; answered in Q13.
- Q10, v02: pending on Q9; replaced by Q13.
- Q11, v02: the brand colour wiring goes in a new ticket, ahead of #179 and #142 (option B).
- Q12, v02: keep the literal `#0F766E` in `vite.config.ts` and `index.html` (option A).
- Q13, v03: how the build test proves the worker works; answered by a question, asked again in Q15.
- Q14, v04: read, no objection to the costs.
- Q15, v04: a real browser test (option C); reopened in Q16 because it contradicts the docs and the ticket.
- Q16, v05: a Node harness test of the real worker plus the static checks (D of Q13), and a new ticket for the Playwright test.

## Rejected alternatives

- Q1: drop the `theme-color` meta, or drop all three extras; not retained, the favicon costs one file and the meta colours the bar before the manifest.
- Q2 and Q13: keep the byte-for-byte strings (loud on any output change, silent on a behaviour change); build the worker unminified with looser matches; a stub harness with Workbox stubbed; the `service-worker-mock` package (last published 2022); Lighthouse (from memory, its PWA category was removed in version 12). Your words: "Which really guarantee that any breaking changes to the Workbox or plugin will tell us that something needs to be adapted?" and "Research options to unit test to guarantee a breaking build if the PWA breaks."
- Q3: a shared constant in `vite.config.ts` feeding the manifest and the meta tag; waiting for the brand ticket; rejected for the literals, in your words "Issue 88 provides the brand color, doesn't it? So what's the hold?" which led to Q11.
- Q4: an ADR for the service worker decision, or no documentation beyond the parent spec.
- Q5: assert only the acceptance criteria, or every manifest field.
- Q6: keep the icons undocumented and unreproducible but described in the design system; let `@vite-pwa/assets-generator` produce them at build.
- Q7: keep "Charges de location", or use the short name "FLS App".
- Q8: drop the comment now.
- Q11: do the brand colour wiring in this pull request, or fold it into #179.
- Q15 and Q16: A+B only without the offline install check, with a follow-up for the rest (option E); Playwright inside this pull request with an exception to the tests doc (A of Q16); Playwright replacing the Node build test (D of Q16); a real browser as the only proof. Your words: "C but create the Playwright issue".

## Decided without being asked

- The Node harness stops being a fallback: Q13 said to fall back to static checks only if the harness passed about one file of 80 lines; you chose D without that clause, so I treat the clause as dropped and will not fall back without telling you.
  - Approved
- The sentence naming ticket #91 (the manual phone check) as the backstop in `docs/architecture-tests.md` was part of option D of Q10, which was never settled; I will not add it, and `docs/architecture-tests.md` will describe the harness and the static checks only.
  - OK
- The description meta text equals the manifest description word for word, and the icon script is `scripts/generate-icons.mjs` (the name from the Q6 option).
  - Correct
- Two tickets will be created, as drafts for your approval, nothing posted: the brand colour wiring (Q11) and the Playwright offline shell test (Q16, to name the exception to the "no Playwright in v1" line and the CI cost to weigh). I will not comment on #89 or #36 about them.
  - Provide markdown drafts
