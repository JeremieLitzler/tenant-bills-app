# Grilling summary — #104 a data repo, branch or folder that does not exist is not reported

## Shared understanding

Today a 404 on the periods folder listing is read as "no period yet" (`readPeriodsFolder()` in `src/sync/periodsApi.ts`, `TODO(#104)`), and a 404 on one period file as "unknown period". A wrong `DATA_REPO` or `DATA_BRANCH` also makes GitHub answer 404, so the app hides a configuration problem behind "Aucune période pour le moment." or "Page introuvable".

After a 404 of a read (the folder listing or one period file), the client calls a new Netlify function, `netlify/functions/github-data-check`. It takes no input: it reads `DATA_REPO` and `DATA_BRANCH` from the environment (trimmed, same validation as the proxy, `500 { "error": "misconfigured" }` when missing or malformed) and answers 401 without the cookie. With the token of the cookie it makes two status-only `GET` calls on `api.github.com`: `/repos/{DATA_REPO}`, then `/repos/{DATA_REPO}/branches/{DATA_BRANCH}`. It answers `{ "cause": "repo" | "branch" | null }`: `repo` when the first call answers 404 (missing, or not visible to the token), `branch` when the second does, `null` when both exist. A missing folder or file on an existing repo and branch keeps its current reading (empty list, `NotFoundError`), so #44's rule survives, narrowed.

The client raises `MisconfiguredError` carrying the cause. It throws even when a local copy exists, so the landlord never reads old data as current. The existing full-page `MisconfiguredNotice` shows the existing sentence plus one line per cause, naming the Netlify variable but never its value. `github-api-proxy` is untouched, so #44's narrow contract holds.

The starting idea was one extra proxy call for the repo and the branch message text. It changed twice: the HTML check of `https://github.com/...` was proposed and dropped because the data repo is private (github.com answers 404 for an existing private repo, and its pages send no CORS header), and the proxy was kept out of it on your instruction, hence the separate function.

## Decision index

- Q1, v01: on a 404 of a read, check the repo then the branch with calls only, no message parsing; the detection must be clearly visible.
- Q2, v01: the same detection on every 404 of a read, the listing and one file.
- Q3, v01: the full-page `MisconfiguredNotice` pattern, with a message naming the cause and the "Ouvrir Netlify" link, no local storage touched.
- Q4, v01: reads only; a PUT answering 404 is left as it is.
- Q5, v02, reopened: how the cause is found; closed by Q5c.
- Q5b, v03, reopened: proxy extension, refused ("DON'T USE THE PROXY"); closed by Q5c.
- Q5c, v04: a separate function `github-data-check`, proxy untouched, `{ "cause": "repo" | "branch" | null }`.
- Q6, v02: repo line "Le dépôt de données est introuvable, ou votre compte GitHub n'y a pas accès. Vérifiez la variable DATA_REPO dans Netlify."; branch line "La branche de données est introuvable. Vérifiez la variable DATA_BRANCH dans Netlify."; variable names shown, values never.
- Q7, v02: edit `docs/architecture.md` (State section: the list paragraph and the data proxy paragraph) to say a missing folder on an existing repo and branch is an empty list and a missing repo or branch is a configuration problem (#104); the closed #44 stays untouched.
- Q8, v02: no cache of the check; each 404 costs the extra calls.
- Q9, v05: the detected problem throws even when a local copy exists.
- Q10, v05: a 401 of the check ends the session (`UnauthorizedError`, `expire()`); any other failure of the check keeps the original reading and is written with `console.error`.
- Q11, v05: no input from the client; the function reads the variables from the environment.

## Rejected alternatives

- Q1 a: branch only by the "No commit found for the ref" message. A wrong repo would still read as no period, and the message text is not a documented contract.
- Q1 b: one repo call plus the branch message. It still depends on the message text.
- Q2 b: only the listing. A bookmarked period would say it does not exist with a wrong branch.
- Q3 b and c: a new notice component, or a toast. A toast fades while the page keeps saying "no period".
- Q4 b: detection on a PUT too. A wrong configuration is caught at the first read, before any edit.
- Q5 (your idea): fetch `https://github.com/[DATA_REPO]` and `.../tree/[DATA_BRANCH]` and look for a 404 in the HTML. The data repo is private, so github.com answers 404 even when it exists, and the browser cannot read the pages (no CORS header).
- Q5b a and b: extending `github-api-proxy` (`500 misconfigured` plus `cause`, or a new `404` body). Refused: "DON'T USE THE PROXY".
- Q5c a: the checks inside the proxy; same reason. Q5c b: make the data repo public; the tenant bills would be readable by anyone.
- Q6 b: show the repo and branch values in the notice. The values would travel to the browser for no gain.
- Q7 b and c: a comment on, or an edit of, the closed #44.
- Q8 b: cache the check for the page session. A stale answer after the landlord fixes the variable would break "clearly visible".
- Q9 b: show the copy with the info toast. It would hide a configuration the landlord has to fix.
- Q10 b and c: a generic error on any failure of the check, or ignoring a 401 too.
- Q11 b: the client sends `owner`, `repo` and `branch`. It would break #44's rule that the browser never names them.

## Decided without being grilled

- No ADR and no `GLOSSARY.md` change: the choice is cheap to reverse, and `GLOSSARY.md` has no entry for data repo, branch or misconfigured.
  - OK
- The tests to write are not grilled: handler specs for `github-data-check` (no cookie 401, repo 404, branch 404, both 200, misconfigured 500), `periodsApi` specs for the check after each 404 and its failure cases, and `MisconfiguredNotice` specs for both cause lines.
  - The test should make a real call when the env variables are `DATA_REPO=JeremieLitzler/tenant-bills-data-not-exist` and `DATA_BRANCH=doesnt-exist`
- The `TODO(#104)` comment in `src/sync/periodsApi.ts` is removed with the change.
  - Correct
- The French wording of the unchanged first sentence of the notice stays as today.
  - Correct
