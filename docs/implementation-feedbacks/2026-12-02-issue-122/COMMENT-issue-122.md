Decision after the implementation feedback drill (docs/implementation-feedbacks/2026-12-02-issue-122/GRILLING-SUMMARY.md):

- The two problems are **warnings, not blocking problems**: a month without a valid `tariffMode` or `subscriptionUnit` is reported by `validatePeriodFile` (`warnings`, codes `invalid-tariff-mode` and `invalid-subscription-unit`), but the file stays editable, otherwise the value could never be typed in the app.
- They are shown in their own notice under the read-only notice ("shown next to the existing problems, as a warning"), with French messages, and they disappear once the value is typed.
- Acceptance criteria unchanged otherwise; the last one reads "The warnings are shown to the user with French messages".
