# Issue tracker

Skill-managed tickets live in [GitHub Issues for Sarunyamk/46RealEstate](https://github.com/Sarunyamk/46RealEstate/issues). Use that exact repository when fetching or publishing a ticket. Use an available GitHub connector with suitable permissions or the authenticated `gh` CLI.

- Find and read tickets with `gh issue list` or `gh issue view <number>`.
- Publish a ticket with `gh issue create --title "<title>" --body-file <file>` after the user authorizes publication. Preserve any parent and blocker links.
- Link child tickets with GitHub sub-issues and blockers with native issue dependencies. If the operation is unavailable, link the parent in the child body and list the children in the parent. Record dependencies in the child as `Blocked by: #<number>`.
- Add close-out evidence with `gh issue comment <number> --body-file <file>`, then close the issue. GitHub tracks the ticket state. [PROJECT_STATE.md](../../PROJECT_STATE.md) and [PROGRESS.md](../../PROGRESS.md) own phase gates and the repo handoff.

## Pull requests as a triage surface

**PRs as a request surface: no.**

## Wayfinder

- Keep the map in a GitHub issue with label `wayfinder:map` and the Notes, Decisions-so-far and Fog sections.
- Link each ticket to its map. Use `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` or `wayfinder:task` for the ticket type.
- Select the first open, unassigned ticket with zero open blockers in map order. Claim the ticket by assigning it to the person driving the session when authorized.
- Record the result on the ticket, close it, and add a short decision and link to the map.
