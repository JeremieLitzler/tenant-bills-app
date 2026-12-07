---
name: implementation-feedback
description: Turn the findings of a code review into decisions the user takes in chat, one question at a time, before the pull request is opened. Use at the end of an implementation, right after `/mattpocock-skills:code-review` (for example at the end of `/mattpocock-skills:implement`), whenever the review reports smells, "possibly wrong" or "not asked for" findings, or any judgment call. Also use when the user says "implementation feedback", "feedback on the review" or "let's go through the review findings". Do not wait to be asked: AGENTS.md forbids the pull request until this has run.
---

# Implementation feedback

A code review can end with findings that could be defects: smells, things the spec did not ask for, decisions the implementer made alone. They are the user's to settle, and cheapest to settle now. This skill settles them in chat and leaves no file in the repo.

## 1. Sort the findings

Run `/mattpocock-skills:code-review` if it has not run on the branch. Then sort every finding:

- **Defect** (a bug, a failing criterion, a documented standard broken with no judgment involved): fix it now, with a test where one fits. Not a question.
- **Simple** (one obvious fix the user would almost certainly accept): goes in the batch of section 2.
- **Complex** (several real options, user-facing wording, behaviour the spec leaves open, a rule that contradicts a written decision): goes to the drill of section 3.

If nothing is simple or complex, say so in one line and stop.

Find facts yourself before asking: read the code, the docs and the ticket, run the check if it is cheap. Never ask what the repo can answer.

Cite code as clickable `path/to/file.ts:42` (with the line), in chat and in options.

## 2. The batch

Print in chat: what was built (two lines), the defects already fixed, then each simple finding with its file:line and its proposed fix. Then one `AskUserQuestion` with `multiSelect: true`, one option per simple finding (up to four per question; more questions in the same call if needed). A ticked option is approved; an unticked one goes to the drill.

## 3. The drill

One complex finding at a time:

- When the context is long (code, the doc line it contradicts, the trade-off), print it in chat first.
- A flow, state or screen gets a mermaid diagram or ASCII mockup in a scratchpad `.md` file, opened with `code <path>`; give its full path.
- Then one `AskUserQuestion`: up to four options, the recommended one first with "(Recommended)". The user can always answer "Other".
- Challenge drift: an answer that contradicts the ticket or a doc gets a narrowed follow-up question quoting the fact. Do not refuse, do not silently accept.

No code, doc, ticket or PR change while the drill is open.

## 4. Apply the decisions

Then, in order: the agreed code changes (tests first where a seam exists), the docs that describe the behaviour, then the full test suite, typecheck and lint once. Commit to the branch.

- A decision the code cannot show and that matters for how the app works goes to an ADR, `GLOSSARY.md` or the doc of that area. Anything else is left to the code and git history.
- A decision deferred to another ticket gets a comment on that ticket and a pointer comment in the code.
- Text that leaves the repo (ticket comments, new issue bodies) is drafted in a scratchpad `.md` opened with `code <path>`, and posted only after the user's go-ahead. A push and the pull request need it too.

When the user asks for the pull request, add two lines to its body: the decisions taken and where each one now lives.
