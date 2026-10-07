# Issue Tracker Configuration

## Tracker

Issues are tracked in **GitHub Issues** at [hari-houdini/who-am-eee](https://github.com/hari-houdini/who-am-eee).

Agent skills that create issues use the `gh` CLI:

```bash
gh issue create --title "..." --body "..."
gh issue create --title "..." --body "..." --label "needs-triage" --assignee "@me"
```

## PRs as a Request Surface

**Status**: `false` (PRs are not currently triaged in the issue workflow)

To enable this, set `prAsRequestSurface: true` and agent skills will watch for PRs and surface them in the triage workflow.

## Workflow Integration

Agent skills that interact with this tracker:

- **`mattpocock-skills:triage`** — reads/applies labels, moves issues through workflow states
- **`mattpocock-skills:to-tickets`** — creates issues from messages or documents
- **`mattpocock-skills:to-spec`** — creates specification issues
- **`mattpocock-skills:diagnosing-bugs`** — creates bug reports

All generated issues are labeled with `needs-triage` on creation.
