# Grilling summary - feedback on the code review of issue #104

## Shared understanding

Commit `498765a` on `fix/104-data-repo-not-found` implements the agent brief of #104: after a 404 of a read, the client asks the new `github-data-check` function whether the repo or the branch is wrong, and the landlord sees a toast with the cause line. The code review (standards and spec) found no plain defect and a list of judgment calls. This drill settled them:

- The check moves out of `getPeriodFile()` and the folder listing, where every caller paid for it (the queue drain, the refresh and the "previous period" lookups, with a new failure mode in `drainQueue`). It goes into a module of its own, called only by `loadPeriodWithCopy()` and `loadPeriodIdsWithCopy()`, where the app opens a period or the list. You asked for the separate module because it is a configuration check; `periodsApi.ts` no longer knows about it.
- The cause type has one definition: `DataCause` from `periodsApi`, imported by `useToasts.ts`, and `notifyLoadFailure` takes the cause instead of the error, so the cast in `usePeriods.ts` goes.
- `github-data-check` keeps its 405 for methods other than GET and its clearing of the dead token cookie on a 401, both mirroring the proxy. The copied GitHub constants and the 401 answer stay as they are, with a pointer comment saying they mirror the proxy's, since the brief keeps the proxy untouched.
- The tests grow in two places: a real-call spec of `github-data-check` that skips itself without a `GH_TEST_TOKEN`, and a handler case for a malformed `DATA_REPO`. A check of both real handlers showed that a malformed `DATA_REPO` answers `500 misconfigured` with no GitHub call.

The agent brief said "full-page `MisconfiguredNotice`", which does not exist in the code; you chose, before this drill, to extend the existing error toast with the cause line, and the stale line of `docs/architecture.md` is corrected with it.

## Decision index

- Q1, v01: a separate spec for `github-data-check` makes the real calls and skips itself when `GH_TEST_TOKEN` is not set.
- Q2, v01: the check lives in a module of its own (your answer "C", read as a module apart from `periodsApi.ts`); where it is called came back as Q8.
- Q3, v01: `DataCause` is imported from `periodsApi` by `useToasts.ts`, and `notifyLoadFailure` takes the cause, not the error, so the cast goes.
- Q4, v01: the GitHub constants and the 401 answer stay duplicated, with a pointer comment in `github-data-check.ts`.
- Q5, v01 (answered after v02): the 405 for methods other than GET stays, with its spec.
- Q6, v01: the handler keeps clearing the dead `gh_token` cookie on a 401.
- Q7, v01, reopened: answered as Q9, re-asked as Q10.
- Q8, v02: the check runs only in `loadPeriodWithCopy()` and `loadPeriodIdsWithCopy()`; `drainQueue`, refresh and the SHA lookups keep today's behavior.
- Q9, v02: a malformed `DATA_REPO` really answers `500 misconfigured` from both handlers, with no GitHub call (fact, checked by calling the handlers under Vitest).
- Q10, v02: the handler spec gets a case where `DATA_REPO` has no slash and answers `500 misconfigured`, with no GitHub call.

## Rejected alternatives

- Q1 b: a real call with a fake token, because GitHub then answers 401 and the causes are not proved.
- Q1 c: stubbed specs only, because the whole check rests on what GitHub really answers.
- Q3 b: leave the four spellings of the union and the cast.
- Q4 b and c: extract the shared GitHub code into `netlify/functions/lib/`, because it would change the proxy, which the brief leaves untouched.
- Q5 b: remove the 405.
- Q6 b: do not clear the cookie.
- Q8 b: leave the check in `periodsApi`, so every read pays two extra calls and `drainQueue` gains a failure mode.
- Q10 b: leave the malformed case to the proxy's specs.

## Decided without being asked

- The module is `src/sync/dataLocationCheck.ts`, exporting `throwWhenDataLocationIsWrong()`; `MisconfiguredError` and `DataCause` stay exported from `periodsApi.ts` and the module imports them.
  - Approved
- `readPeriodsFolder()` answers `[]` on a 404 without raising anything, so a loader cannot see the 404. `loadPeriodIdsWithCopy()` therefore runs the check whenever the list comes back empty (a missing folder or an empty one); `loadPeriodWithCopy()` runs it when `getPeriodFile()` throws `NotFoundError`, then rethrows. A first install with an empty folder pays the two extra calls on each list load, as in the grilling (Q8 there: no cache).
  - Approved
- The tests of the check move with it: the `periodsApi` specs of the check become a spec of the new module and of the two loaders; the `usePeriods` specs stay.
- Correct
- The specs left for after Q8: "a cause throws even with a local copy" and "no local storage is touched" go into the loader specs.
  - Approved
- The real-call spec is its own file, skipped without `GH_TEST_TOKEN`. With a token it uses `DATA_REPO=JeremieLitzler/tenant-bills-data-not-exist` with `DATA_BRANCH=doesnt-exist` (cause `repo`), and the real private repo `JeremieLitzler/tenant-bills-data` with `DATA_BRANCH=doesnt-exist` (cause `branch`), since the branch cause needs an existing repo the token can see.
  - Correct
- The `misconfiguredToast` alias stays (`sign-in.vue` and `ToastStack.spec.ts` use it); `docs/design-system.md` gets no entry; the small nits (`branchUrl`, the status numbers in `failureResponse`, the French strings written out in the specs) stay; `refreshPeriod` keeps swallowing `MisconfiguredError`.
  - OK
- `docs/architecture.md` is corrected to say the toast adds the cause line through `misconfiguredToastFor`, and that the check runs in the two loaders and lives in its own module.
  - OK
