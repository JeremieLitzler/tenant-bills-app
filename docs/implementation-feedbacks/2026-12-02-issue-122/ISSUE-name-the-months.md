# Name the month(s) at fault in the period file validation messages

## Parent

#31. Found while implementing #122 (decision Q10 of its implementation feedback).

## What to build

`validatePeriodFile` returns a flat list of codes, so a message such as "Un mois n'a pas ses sept sections." does not say which month is at fault. Make a problem carry the month(s) concerned (for example `{ code, months }`) for every rule that concerns a month (`months`, `sections`, `water-index`, `end-before-start`, and the warnings `invalid-tariff-mode` and `invalid-subscription-unit`), and show them in the notices of the period page, with French messages to word with the user.

Touches the validator, the code that reads `problems` (`usePeriods.ts`, `loadPeriod.ts`, `drainQueue.ts`), the page template and the specs that compare the list to codes.

## Acceptance criteria

- [ ] Each rule concerning a month reports the months at fault (hand-written spec)
- [ ] The period page shows the month in each message (hand-written spec)
- [ ] A rule not tied to a month (`schema-version`, `closed-on`) is unchanged
