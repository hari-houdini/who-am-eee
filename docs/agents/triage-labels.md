# Triage Label Vocabulary

The following five labels route issues through the engineering workflow. These are the **canonical roles**, not appearance labels.

| Label | Meaning | Workflow |
|-------|---------|----------|
| `needs-triage` | Issue is new and hasn't been evaluated | Agent or human reviews and decides next step |
| `needs-info` | Issue needs clarification or more details | Issue author or team member adds information |
| `ready-for-agent` | Issue is clear and AI-ready to solve | Agent can pick this up and start work |
| `ready-for-human` | Issue needs human judgment or decision | A human (engineer, designer, PM) owns the decision |
| `wontfix` | Issue is declined or out of scope | Closed without action |

## Label Application

When `mattpocock-skills:triage` processes an issue:

1. New issues start with `needs-triage`
2. After triage, the issue gets exactly one of: `needs-info`, `ready-for-agent`, `ready-for-human`, or `wontfix`
3. If clarification is needed, apply `needs-info` and ask the question
4. If the issue is actionable and AI-solvable, apply `ready-for-agent`
5. If the issue requires human expertise (design decision, business logic, stakeholder input), apply `ready-for-human`
6. If the issue should not be worked on, apply `wontfix` and close

## Label Names

All label strings are lowercase and match their name exactly (no prefixes like `status-`, `type-`, or `triage-`):

```
needs-triage
needs-info
ready-for-agent
ready-for-human
wontfix
```

These labels are created automatically by `mattpocock-skills:triage` on first use.
