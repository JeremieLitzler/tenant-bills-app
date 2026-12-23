## Agent skills

### Issue tracker

Issues live in GitHub Issues on `JeremieLitzler/tenant-bills-app` (via the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Design system

UI principles and shared components: read `docs/design-system.md` and `docs/accessibility.md` before styling. Add a line only for a new principle or a new shared component, never classes.

### Code review before a pull request

No pull request (`/open-pr` or `/mattpocock-skills:pr`) until `/mattpocock-skills:code-review` ran on the branch and its findings went through `/implementation-feedback`.

### Sonar exceptions

Before fixing a Sonar issue, check that its rule is not a no-issue here. See `docs/agents/sonar-exceptions.md`.

### Shell

The shell already starts in the working directory (the repo root, or the worktree): run each command as it is. A `cd <that directory> &&` prefix adds nothing.
