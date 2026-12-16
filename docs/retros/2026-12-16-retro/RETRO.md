# Retro of 2026-12-09 to 2026-12-16

Issue: https://github.com/JeremieLitzler/tenant-bills-app/issues/286

This file is the working record of the retro: the first draft, then the comments of Jeremie, the research that corrected it, and what was applied. The first draft's figures are corrected in "Research results".

## What was applied

Skills, in the dotfiles repo, one pull request each:

- `implementation-feedback` (JeremieLitzler/dotfiles#29): the batch of simple findings is gone, every judgement gets its own question with the `file:line`, what the code does now, the finding and what changes for the user; a rule for when a line is worth writing in a doc; a last `code-review` pass.
- `grilling-rounds` (JeremieLitzler/dotfiles#30): four questions per `AskUserQuestion` call, the view file reopened after every write, the per-question timing dropped.
- `open-pr` (JeremieLitzler/dotfiles#31): the pull request body comes from `mattpocock-skills:pr`; the "Files changed" list is gone.

This repo:

- `docs/architecture.md` from 295 to 85 lines and `docs/architecture-tests.md` from 46 to 39: only reasons and invariants the code cannot show stay. The Golden record section is untouched.
- The commit message format moved from the doc to the header comment of `src/domain/commitMessage.ts`; three comments and one README sentence that named cut sections were fixed.
- The when-to-write rule is in the intro of `docs/architecture.md` and in step 3 of `implementation-feedback`. On 8 cases, the old instruction matched the expected answer on 6 and the rule on 8 (one run each, a signal not a proof).
- `AGENTS.md`: a "Shell" line, because 36% of Bash calls were a `cd` into the directory the shell was already in.

Not applied: a pointer to `period-file.md` and `architecture.md` in `AGENTS.md` (agents find both anyway), and a `PreToolUse` hook that refuses a no-op `cd` (revisit at the next retro if the `AGENTS.md` line does not bring the share down).

For the next retro: re-run the extraction in "Baseline numbers for the next retro" and compare the `cd` share, the grilling Bash calls and the output tokens per dialog question.

## What the last 8 days looked like

- Volume: 36 commits, 27 sessions, 18 `code-review` runs (corrected below), 8 `implementation-feedback` runs and 8 `open-pr` runs.
- Review rework (first draft, a wrong frame, see "Corrections to the first draft"): three commits are pure follow-up to review: `e90fa53` (#265), `cce1322` (#274) and `14a5eb1` (#247). In one session you had to ask by hand: "if you committed your work, request code review again".
- What worked from the 2026-12-06 retro: `design-system.md` is now 33 lines and agents read it 18 times. It was touched in 4 commits, all for real new components.
- Doc upkeep: 5 of the 36 commits edited `architecture.md` or `architecture-tests.md`. Agents read `architecture.md` 28 times (the first draft said 33) and `period-file.md` 65 times. `period-file.md` is the format spec the code cannot show, and it earns its place.

## Findings, most severe first

### 1. `architecture.md` (295 lines) and `architecture-tests.md` (46 lines) are mostly a copy of the code

Checked against `writing-for-agents`, which `ask-matt` points to as the reference for these docs: a doc keeps only what the agent cannot find by looking, and a copy that goes stale is a cost, not a safety net. `ask-matt` itself has no rule on doc size.

Cut or shrink in `architecture.md`:

- Repository layout tree: the filesystem shows it. Keep only the rules: `src/domain` and `src/sync` import no Vue, no `src/types/`, specs sit next to the code, French strings live in one object.
- The `usePeriods` / `usePeriod` / `useSession` signatures (about 45 lines): the types say this, and every feature that adds a method edits the doc. Keep the rules the types cannot show:
  - Views never write `file`.
  - `createPeriod` needs the network.
  - Dependencies are one-way, and a 401 calls `expire()` and never redirects.
  - Components call composables in setup, not in handlers.
- The print route paragraph: it states values the code holds (1600 px, JPEG 0.8, page-2 rules, file paths).
- Keep "no PDF library, `window.print()`" and the ADR pointer.
  - Jeremie says: isn't the ADR supposed to describe that?
- The "Data proxy" and "Local copies" sections: paths, status codes, store names, the IndexedDB version (changed again in `0d3c1c5`). Keep the reasons:
  - The cookie is checked before the configuration, so an anonymous caller never learns the configuration is wrong.
  - The 404 ambiguity is why `github-data-check` exists.
  - The copy store is a cache whose failures are ignored.
- "Data commits" message formats: `commitMessage.ts` and its spec hold them. Keep "one commit per period file, author is the signed-in user".
- "Period table" Keyboard and Layout: the specs and #233 pin the behaviour. Keep the decisions that explain the code: plain shadcn `Table` rather than TanStack, a selection mode only, the form as the phone input path.
- The `prototypes/period-table` section: a README in that folder can say it.
- The `(#NN)` issue references: git history has them.

Cut in `architecture-tests.md`: the per-module list of specs and the CI step list, which the workflow file shows. Keep the fake GitHub API at `fetch`, mocking `src/sync/` in component specs, no Playwright and why, and the whole Golden record section.

Estimate: about 100 lines left for the first file, about 25 for the second.

#### Jeremie answers point 1

Let's apply the shrinking as suggested.

Also, some similar guidance needs to be added so the future agents can deterministically know when it is a good time to write in the architecture doc files. Eval this against a couple of the past sessions, where agents wrote to those files, on a scratch pad to fine tune the new instruction so that the wording prevents really prevent unnecessary writes to the files.

### 2. `implementation-feedback` section 2 (the batch) is the weak part of the skill

Several unrelated findings share one multi-select, each with one line of context, so you cannot answer well. Proposed change: delete section 2, so only defects get fixed silently and every other finding goes through the section 3 drill, one at a time. Each question must carry:

- the `file:line`
- what the code does now
- what the finding says
- what changes for the user if you accept it

Also add a last step that re-runs `/code-review` once after the decisions are applied. That covers the manual request in session `2f3b50`.

#### Jeremie answers point 2

Let's go for that.

### 3. `grilling-rounds` should ask 4 questions per call and keep the file open

`AskUserQuestion` takes 1 to 4 questions, so "one per turn" is a rule the skill imposed on itself. Proposed change: ask the round's questions in batches of 4, then write all the answers back into the view file together. Each question must still stand alone, since the dialog may hide the file. Run `code <path>` after every write to the view file, not only the first. The skill's stated reason for one-at-a-time was per-question timing for the retro, which you would lose.

#### Jeremie answers point 3

Let's try that.

### 4. `open-pr` and Matt's `pr`: keep your command and adopt his body template

They do not compete. Matt's `pr` only shapes the body. Your `open-pr` does the work around it: the main-branch guard, the review with you, `Closes #N`, `rtk` and `gh pr create`.

Your body template has a "Files changed" list that repeats the diff. Proposed change to Step 4: write the body with `/mattpocock-skills:pr` (summary view, before/after evidence, door and blast radius), then add the issue line and the Claude footer. Keep Step 3. `AGENTS.md` already requires code-review before a PR.

#### Jeremie answers point 4

I like the idea of switching to his body template. So basically, update my skill to invoke his for the body format.

### 5. Smaller items

- `AGENTS.md` has no pointer to `architecture.md` or `period-file.md`. Agents find them anyway, so low severity. One "Reference" line saying to read `period-file.md` before touching period data would make it reliable.
- About 300 of 920 Bash calls started with `cd` in the first count (410 of 945 in the final one), mostly from the `issue-226` worktree and the sibling data repo. Cosmetic, left alone.
- `grilling-rounds` copy and diff mechanics: one session ran 18 `cp` calls to keep the diff copy in sync. Worth keeping unless batches of 4 make it cheaper.

#### Jeremie answers point 5

About `AGENTS.md`: what does the pointer in `AGENTS.md` add in value to the agents' runs?
About the `cd`: what do you suggest? what does it impact?
About `grilling-rounds`: does it make the grilling more costly?

## Questions

### Q1 - How do you want the cuts to `architecture.md` and `architecture-tests.md` done?

- A. I apply the cuts above in one commit, and you review the diff.
- B. We go section by section in chat, one question each.
- C. Keep `architecture.md` for now and do only `architecture-tests.md`.

#### Your answer to Q1

B

### Q2 - In `implementation-feedback`, remove the batch (section 2) and send every non-defect finding to the drill?

- A. Remove the batch and add the automatic `/code-review` re-run at the end.
- B. Remove the batch only.
- C. Keep a batch, but only for findings that are pure typos or renames.

#### Your answer to Q2

A

### Q3 - In `grilling-rounds`, with 4 questions at once, what happens to the per-question timing the retro used?

- A. Drop it. The batch of 4 is the new unit.
- B. Keep it by logging each answer in the view file as you give it.

#### Your answer to Q3

A

### Q4 - Change `open-pr` Step 4 so the body comes from `/mattpocock-skills:pr` and the "Files changed" list goes?

- A. Yes, change Step 4.
- B. No, keep the current template.

#### Your answer to Q4

A

### Q5 - Add the one-line "Reference" pointer to `period-file.md` and `architecture.md` in `AGENTS.md`?

- A. Yes.
- B. No.

#### Your answer to Q5

It depends on your answer to my comment in point 5

## Limits

The 27 session logs were mined for tool, skill and question counts and for your corrections, not read in full. The figures for review rework and doc reads come from those counts and the commit list, not from a read of each conversation.

### Jeremie answer

Run a deep research into the sessions to prioritize the improvement items correctly and drop what is hallucination.

## Research results (2026-12-16, from the raw session logs and PR list)

### Corrections to the first draft

- "17 `code-review` runs" was 18, and "27 sessions" includes 5 under 5 minutes. There were 14 merged PRs, not 8.
- "Review rework: three commits" was a wrong frame. 4 of 14 PRs (#268, #277, #283, #285) carry a commit named after review follow-up. That commit is the intended result of `implementation-feedback`, not waste. The real rework is #273 then #277: a tooltip, then "text, not a tooltip", the same UI-iteration pattern the 2026-12-06 retro named. No action proposed.
- "Agents read `architecture.md` 33 times" was a text match that also counted edits. Real reads were 28 `cat`/`sed`/`grep` calls, all in the main thread, in 9 sessions. Where I could read the command, the agent was grepping the doc to update it during `implementation-feedback` (for example "the missing architecture entries"), not to find its way. So the doc is mostly read in order to be edited.
- Only 5 commits edited the architecture docs, each by 1 to 5 lines. The cost is the 295 lines of context and the chance of going stale, not edit churn. 4 of the 5 edits were lines the code already shows: signatures, the IndexedDB version, a sync folder comment, a modifier-key line.

### Evidence that holds

- Batch feedback: 6 batched questions in 8 `implementation-feedback` runs. In 3 of them the answer carried free-text pushback inside the multi-select: "(2) I don't understand the `monthsOf`; (4) what do you recommend? detail the callers" (#226), "on step 2, this goes against the reason to add a new entry to design-system" (#272), and "I'd prefer the upgrade banner to look like the sync state" (#267).
- `cd`: 410 of 945 Bash calls start with `cd`. In sessions whose working directory was already the repo root, it was 47 of 50 calls (`1aca5178`) and 19 of 21 (`ceeaafb2`).
- Grilling cost: in the three grilling sessions measured for Bash calls (the Tokens line covers four), 161 of 194 Bash calls (83%) were the copy and diff mechanics, for 16 to 37 questions each.

### The doc-writing rule, tested

Eight real or realistic cases (`doc-write-cases.md` in the scratchpad), five where the doc line should be skipped and three where it should be written. Fresh Sonnet agents decided with the current instruction ("update the docs that describe the behaviour") and with the candidate rule. A first run leaked hints in the case text; the cases were stripped and re-run.

- Current instruction: 6 of 8 as expected. It wrote the composable signatures (case 1) and the IndexedDB version (case 2).
- Candidate rule: 8 of 8.
- Limits: one run per version, cases written by me. A signal, not a proof.

The rule is now step 3 of `implementation-feedback`, because agents reach the doc by `grep -n` and `sed -n`, which never shows a header at the top of the file.

### Answers to the comments above

- ADR question (print route): ADR 0014 covers meter pictures only, not the print approach. "No PDF library, `window.print()`" is in no ADR, so that one line stays in `architecture.md`; the rest of the paragraph (sizes, paths, page break) goes.
  - Jeremie answers: OK, let's keep it as is
- `AGENTS.md` pointer: agents reached `architecture.md` and `period-file.md` without one (one session even grepped `AGENTS.md` for `period-file`, found nothing, and read it anyway). I found no session where a missed read caused an error, but I did not read all 27 in full. A "read before touching" pointer adds a little reliability and costs a line on every turn. The missing piece is the write rule, which now sits in the skill.
  - Jeremie answers: understood
- `cd`: it costs tokens and, per the Bash tool's own description, a compound `cd && ...` can trigger a permission prompt; I did not count prompts. A line telling agents the shell already starts in the working directory is cheap but fights a habit, so try it for a week and re-count the share.
  - Jeremie answers: extract the numbers now to record and re-evaluate on the next retro. Also, what mechanism do you suggest to reduce the `cd`? I feel that if you brought it up, you need to share the why clearly
- Grilling cost: yes, mostly the copy and diff. Four questions per call cuts it to one diff and one copy per call. Option if it is still heavy: drop the copy and reread the view file (about 100 lines).
  - Jeremie answers: Let's try the 4 questions per call. extract token cost for the sessions in the context of this retro to record the numbers and evaluate the new cost on next retro

### Applied on 2026-12-16 (local files, not in the repo)

- `implementation-feedback`: batch removed, one question at a time with `file:line`, current behaviour, finding and consequence; the doc-writing rule; a last `code-review` pass.
- `grilling-rounds`: four questions per call, the view file reopened after every write, the per-question timing dropped.
- `open-pr`: Step 4 takes the body from `mattpocock-skills:pr`, then the issue line and the footer.

Jeremie answers: let's add that my dotfiles in a per-skill update PR. Use `chezmoi re-add <skill-folder>` and `chezmoi cd` to create each PR

### Still open

- Q1: your comment says "apply the shrinking as suggested", your answer says B (section by section in chat). The cuts were then made section by section (see "Doc cuts applied").
  - Yes, B answer is the preference. Sorry for the contradiction
- Q5: depends on the answers above.
  - It seems that it isn't necessary

## Baseline numbers for the next retro (extracted 2026-12-16)

Scope: the 27 sessions of 2026-12-09 to 2026-12-16 in `~/.claude/projects/E--Git-GitHub-tenant-bills-app`, subagents included where stated. Re-run the same extraction on the sessions after this retro and compare. Tokens are the maximum `usage` seen per assistant message; "fresh input" is about 0 because the prompt cache serves nearly everything. No dollar figure: sessions mix `claude-opus-5-5` and `claude-sonnet-5-5`, so tokens across models are not comparable.

### Tokens

- All sessions, main thread: 564k output, 3.0M cache-write, 98M cache-read. Subagents (mostly `code-review`): 75k output, 1.6M cache-write, 4M cache-read.
- The four grilling sessions, main thread: 160k output, 438k cache-write, 25M cache-read (26% of the cache-read volume of the whole week).
  - `3e25486b` (Opus): 48k out, 111k cache-write, 6M cache-read, 16 dialog questions, 79 Bash calls, 53 of them copy and diff.
  - `5712f1c8` (Opus): 51k out, 128k cache-write, 10M cache-read, 37 dialog questions, 68 Bash calls, all 68 copy and diff.
  - `b27b9f49` (Opus): 45k out, 106k cache-write, 5M cache-read, 16 dialog questions, 47 Bash calls, 40 copy and diff.
  - `dcbe2536` (Sonnet): 15k out, 92k cache-write, 3M cache-read, 3 dialog questions, no copy and diff (not comparable).
- Grilling cost per dialog question, first three sessions: 1.8 to 4.9 Bash calls, 1.4k to 3.0k output tokens. After the change to four questions per call, compare the same two figures.
- This retro session (`25b5cd7d`, before this answer round): 64k out, 206k cache-write, 5M cache-read.

### The `cd` prefix

- 410 of 945 Bash calls in the main thread (43%) start with `cd <path> &&` or `cd <path>;`.
- 337 of those 410 (82%) target the directory the shell was already in. That is 36% of all Bash calls doing nothing. 4 go to the main checkout from a worktree, 12 into a subdirectory or worktree, 7 back to the root from a subdirectory, 1 between two places in the repo, 49 to another repo (the data repo) or the home folder: those 73 are real moves.
- Not one of the 27 sessions starts with `cd` on its first Bash call. It appears later in the session.
- What I could not establish: the cause. The harness line "Shell cwd was reset" appears after only 39 calls, and the next call starts with `cd` 67% of the time after one of those, but 51% of the time after a call with no reset and no `cd`. So the reset notice does not explain most of them. It looks like a habit that sets in after the first move. Treat any explanation as a hypothesis.
- Next retro: the same count, with the `AGENTS.md` line from 2026-12-16 in place. Target: the no-op share (the 337) near zero.

### Why it matters, and the mechanisms

- Cost: about 36% of Bash calls carry a prefix that adds tokens to the call and to every later read of the transcript. The Bash tool's own description warns that a compound `cd && ...` can trigger a permission prompt. I did not count prompts, so the user-visible cost is unproven.
- Mechanism 1, chosen on 2026-12-16: one line in `AGENTS.md` (section "Shell") saying the shell already starts in the working directory. Cheap, fights a habit, so it may only half work.
- Mechanism 2, not applied: a `PreToolUse` hook on `Bash` that denies a command starting with `cd <dir> &&` when `<dir>` is the current working directory, with the message "The shell already starts in <dir>: run the command without the cd prefix." It is deterministic, and the agent learns within the session after one refused call. The risk is a refused call per occurrence until the habit stops, and a wrong path match. Worth building only if mechanism 1 leaves the no-op share high at the next retro.

### Answers recorded on 2026-12-16

- Q1: B, the cuts go section by section in chat (done, see "Doc cuts applied").
- Q5 (pointer to `period-file.md` and `architecture.md`): not needed.
- `AGENTS.md` "Shell" line: added.
- The three skill changes go to the dotfiles repo, one pull request per skill.

## Doc cuts applied (2026-12-16, section by section, each diff shown before applying)

- `docs/architecture.md`: 295 to 85 lines. `docs/architecture-tests.md`: 46 to 39 lines. The Golden record section is untouched.
- Sections cut: package manager and layout, PWA, routing, State (the three signature blocks went), save queue and local copies, data proxy, theme/session/sign-in, data commits, period table.
- Stale lines removed on the way: the F3 "pending count is zero until then" and "F3 adds the clearing" lines, the `Table.vue` note about `class` (the component has a `containerClass` prop now), "Until F5 builds the table", and the history bullet of #45.
- Moved: the commit message format and its five examples, from the doc to the header comment of `src/domain/commitMessage.ts` (the file's line 1 already pointed at the doc, so the pointer would have dangled). Comment-only change.
- Pointers fixed after the cuts: comments in `monthWarnings.ts`, `usePeriods.ts` and `vue-free-folders.ts`, and one sentence of `README.md`.
- The when-to-write rule is now in two places: step 3 of `implementation-feedback` and the intro of `docs/architecture.md`.
- Checks: Prettier and ESLint clean on every changed file, `commitMessage` and `monthWarnings` specs pass. Not run: the full test suite and `type-check` (comment-only changes in `src/`).
- `AGENTS.md`: the "Shell" line added (the `cd` finding). No pointer to `period-file.md` or `architecture.md` (3b).
- Dotfiles pull requests, one per skill: #29 (`implementation-feedback`), #30 (`grilling-rounds`), #31 (`open-pr`).
- Committed on branch `docs/286-retro-2026-12-16` in four commits: the architecture docs, the retros, the code comments, then `README.md` and `AGENTS.md`.
