# Retro of tenant-bills-app v1 (2026-10-26 to 2026-12-08)

Issue: https://github.com/JeremieLitzler/tenant-bills-app/issues/287

Research on the rework causes: https://github.com/JeremieLitzler/tenant-bills-app/issues/287#issuecomment-7762108042

Catalog entry: https://github.com/JeremieLitzler/where-do-i-use-matt-pocock-skills/pull/7

## Shared understanding

```mermaid
flowchart LR
    subgraph Findings
        H1[H1 over-complex first model, recommendations accepted unchecked]
        H2[H2 text-heavy grillings]
        H3[H3 feedback: no code links, DRAFT leftovers]
        H4[H4 code review skipped]
        H5[H5 the same UI fixes again]
        H6[H6 main-branch hook]
    end
    H1 --> A2
    H2 --> A2[grilling-rounds: diagrams in rounds and summary]
    H3 --> A3[implementation-feedback: one AskUserQuestion at a time, clickable file:line, drafts in scratchpad]
    H4 --> A4[AGENTS.md: no PR before code-review; feedback when there are findings]
    D[docs/grillings + docs/implementation-feedbacks] --> A5[KEEP-LIST > move lasting decisions > delete folders]
    A5 --> A6[grilling-rounds: summary temporary in repos; feedback writes no file]
    H5 --> A7[design-system.md rewritten as principles only]
    H6 --> N2[No action: already narrowed for gh]
```

v1 went well because the functional breakdown (#2 > 10 specs > about 55 tracer tickets) held to the end. Prototypes settled UI choices in one pass, and the spreadsheet golden record (#56) worked as a test oracle.

It cost the most where the first period-file model was more complex than the job needed. It copied how the spreadsheet works, and most of that complexity came from the agent's recommendations, accepted to go faster without checking them against the big picture. The rounds held more text than could be read carefully. #106 replaced the model three weeks later ("too complex for no legitimate reason"): six ADRs and about 25 tickets written up front had to be rewritten. The first reading, "backend first, UI late", did not hold up after research (2026-12-08): #106 came from a domain ticket (#57), not a screen, and #75 and #79 were never built. So the `/project-timeline` skill was dropped (dotfiles PR #20 closed), and the answer is H2's: shorter rounds with diagrams, so each recommendation gets read. The read-only period table (#148) is a lesson from using the app: a month form is easier to use than a copy of the spreadsheet. Details and verdicts: the research on the rework causes, linked above.

The decision docs had grown to about 3,000 lines that mostly repeat what the code shows. Only decisions the code cannot show and that matter for how the app works stay, in ADRs, the glossary or the docs. The rest is left to git history, and both skills stop committing summaries in repos.

The implementer skipped the code review often enough that you started it by hand in at least 13 sessions. The gate goes in `AGENTS.md` rather than `/open-pr`, because you may switch to `/mattpocock-skills:pr`. The review always runs. Its simple findings (one obvious fix) are approved in one batch question, and only the findings that are complex to decide go through the drill.

`docs/design-system.md` was meant to store UI decisions in one place so you would stop repeating them. In 12 days it grew into 57 lines of Tailwind classes per file, which the code already shows. It becomes principles only, under your four headings: buttons look alike, a few colour categories (brand, error, warning, info, muted), pages consistent on desktop and on mobile, and shared component families. Each rule names the component or token that applies it, and a look used twice becomes a component.

The drill itself leaves files behind. It moves to the chat: one `AskUserQuestion` at a time with up to four options, the context printed in chat first when it is long, and any diagram or draft text written to a scratchpad `.md` file opened in VS Code. No round file, no summary file and no `DRAFT-*` file lands in the repo. Grilling keeps its round files, so its diagrams render and its long answers stay easy to write.

## Decision index

- Q1, v01: the findings W1 to W4 and H1 to H6 are the base; H4 counts at least 13 manual review runs plus 4 reminders.
- Q2, Q2b and Q2c below are superseded (2026-12-08): H1 was rewritten after research, and dotfiles PR #20 was closed without merging.
- Q2, v01: the "UI first with dummy data" lesson becomes a new skill `/project-timeline`, not a line in the global `CLAUDE.md`.
- Q2b, v02: the skill is global, `~/.claude/skills/project-timeline/SKILL.md`, saved with `chezmoi re-add`.
- Q2c, v02: the body holds the diagram, the three rules (dummy data file first, screens before domain and persistence with a by-eye check each, a model change found on screen updates the spec first) and a short "why" citing #57 > #106 and the cancelled #75/#79. You review the final body before it is written to `~/.claude/skills`.
- Q3, v01: `grilling-rounds` puts a mermaid diagram or ASCII mockup on each question about a flow, state or screen; the summary opens with a diagram and keeps prose short.
- Q4, v01, then Q9: `implementation-feedback` makes every cited file clickable with a line number; in chat that is the `src/x.ts:42` form, which Claude Code renders as a link.
- Q4b, v01, superseded by Q11: no `DRAFT-*` file in the repo any more.
- Q5, v01: a `KEEP-LIST.md` in this folder lists the decisions to keep and their target docs; after approval they are moved, then `docs/grillings`, `docs/implementation-feedbacks` and the "Past decisions" line of `AGENTS.md` are deleted.
- Q5b, v02, adapted by Q9: an implementation feedback drill writes no file in the repo; lasting decisions go to ADRs, the glossary or the docs, and two lines go in the PR body.
- Q5c, v02: `grilling-rounds` does the same in a repo with ADRs or a glossary; elsewhere (`my-claude-conversations`) the summary stays.
- Q6, v01, refined after the summary: one line in `AGENTS.md`: no pull request (`/open-pr` or `/mattpocock-skills:pr`) until `/mattpocock-skills:code-review` ran on the branch and its findings went through `/implementation-feedback`.
- Q9, chat: `implementation-feedback` asks one `AskUserQuestion` at a time (up to four options), prints long context in chat first, writes no round file, and puts any mermaid diagram in a scratchpad `.md` opened in VS Code. `grilling-rounds` keeps round files.
- Q10, chat: simple findings (one obvious fix) are listed with their fix and approved in one multi-select question; only the complex ones get the one-at-a-time drill.
- Q11, chat: texts to approve before they leave the repo (ticket comments, new issue bodies) go to a scratchpad `.md` opened in VS Code; nothing lands in the repo.
- Q12, chat (reopens H5): `docs/design-system.md` is replaced by option 1, principles only (about 28 lines, kept in the scratchpad draft): Buttons, Colours, Pages, Shared component families. Each rule names a component or token, never classes; a look used twice becomes a component.
- Q8, v02 (reopens Q6b): the main-branch hook stays as is; it already lets `gh` calls through.
- Q7, v01: a short entry in `where-do-i-use-matt-pocock-skills/retros/` links to this summary.

## Rejected alternatives

- Q2: a line in the global `~/.claude/CLAUDE.md`; it loads in every session, and not every session is a project.
- Q2: only in this summary, or in the catalog repo; not where a future breakdown would find it.
- Q2b: the catalog repo or this repo's `.claude/skills/`; the lesson is for the next project.
- Q2c: the diagram alone, or the diagram and rules without the "why".
- Q3: diagrams in the summary only, or in the rounds only.
- Q4: links without a line anchor; plain backticks.
- Q5: deleting without distilling; keeping `grillings`; keeping both folders.
- Q5b: committing a capped summary; keeping today's behaviour.
- Q5c: keeping the summary everywhere.
- Q6: a check inside `/open-pr`, because you may use `/mattpocock-skills:pr` more; a line in the global `CLAUDE.md`.
- Q9: switching `grilling-rounds` to chat too, or a hybrid; diagrams do not render in chat and long answers are easier in a file.
- Q10: applying simple fixes silently; asking each finding separately.
- Q11: drafts printed in chat; `DRAFT-*.md` files in the repo.
- Q12: option 2, the principles plus five one-line patterns (button with its reason, field error, checklist, provisional figure, print); keeping today's doc and trimming it.
- Q8: allowing redirects outside the repo; it cost one retry in 113 sessions, and a path-resolving regex could let a real write through.

## Decided without being grilled

- H6 (hook) gets no action: the hook already lets `gh` through.
  - Correct
- The `AGENTS.md` design-system line changes from "add each new choice there" to "add a line only for a new principle or a new shared component, never classes", so the doc does not grow back.
  - Correct
- The option 1 draft fixed one stale fact: `Button` has outlined, `accent` and `warning` looks, not shadcn's default and outline.
  - Great
- Order of the work:
  - (1) `KEEP-LIST.md` for your approval;
  - (2) the edits to this repo (`implementation-feedback` skill, `AGENTS.md`, moved decisions, deleted folders), on branch `docs/v1-retro`;
  - (3) the global edits (`grilling-rounds`, `/project-timeline` after you review its body), saved with chezmoi in a dotfiles PR;
  - (4) the catalog entry in its own PR.

  APPROVED

- This summary stays in `docs/retros/2026-12-06-retro/` after the rounds are deleted. Q5b and Q5c's "summary is temporary" covers grillings and feedback drills, not retros. Tell me if retros should follow the same rule.
  - Approved to keep
