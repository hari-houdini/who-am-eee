# Domain Documentation Configuration

## Layout

This repository uses a **single-context** layout for domain documentation:

```
CONTEXT.md          Domain overview and architecture decisions
docs/adr/           Architecture Decision Records (ADRs)
  ├── 0001-*.md     Each ADR is numbered sequentially
  └── ...
```

## What Goes Where

### CONTEXT.md (repository root)

Create a root-level `CONTEXT.md` containing:

- **Project overview** — what this project is, its purpose, key stakeholders
- **Architecture diagram** or mental model — how the major parts fit together
- **Dependency map** — which systems this project integrates with, and how
- **Key constraints** — performance budgets, security requirements, accessibility standards
- **Team conventions** — naming, patterns, approval processes
- **Links to detailed docs** — where to find specific documentation

This is the entry point for new team members and AI agents.

### docs/adr/ (Architecture Decision Records)

Create numbered ADRs for significant technical decisions:

- **File naming**: `0001-brief-title-here.md`, `0002-next-decision.md`, etc.
- **Format**: Use the [ADR RFC template](https://github.com/adr/adr) or similar
- **Content**: Explain *why* a decision was made, what alternatives were considered, and consequences
- **Examples**:
  - Why Bun instead of Node.js
  - Why Web Components instead of a framework
  - Why Shadow DOM over global CSS
  - Authentication approach decision
  - Database schema design decisions

Agent skills use these ADRs to understand context and avoid re-litigating settled decisions.

## Consumer Rules for Agents

When an agent skill needs domain context:

1. **First**: Read `CONTEXT.md` to understand the project scope and architecture
2. **Then**: Search `docs/adr/` for decisions related to the task
3. **Never**: Re-litigate ADRs without explicitly asking the team

Agents will reference ADRs by number when proposing changes: "This goes against ADR-0002, which chose X for reason Y."

## Creation Workflow

- `CONTEXT.md` should be created early and maintained as the project evolves
- ADRs are created when a significant decision is made (or retroactively for past decisions)
- Both files are checked into git and reviewed like code

## Next Steps

Create `CONTEXT.md` at the repository root once the initial project structure is stable. Start with ADR-0001 when the first significant technical decision arises.
