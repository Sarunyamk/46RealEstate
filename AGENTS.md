# 46 Real Estate Agent Instructions

## Current phase

The Product Owner approved the prototype (`PROTO-R01: A`) and authorized Phase 0 Repository Foundation (`PHASE0-Q01: A`) on 3 December 2026. Read PROJECT_STATE.md for the active gate and PROGRESS.md for verification evidence and the resume point.

## Read before changing anything

1. `PROJECT_STATE.md`
2. `PROGRESS.md`
3. `srs.md`
4. `GLOSSARY.md`
5. `docs/README.md` — documentation map; use it to select the canonical owner for the task
6. The relevant product/architecture/engineering document
7. `SHARED.md` before adding a reusable component/function/schema/type
8. `docs/engineering/documentation-governance.md` when starting/finishing a feature or phase
9. ADRs referenced by that document

Do not infer authorization from a prototype, screenshot, old SRS text or future-scope note.

## Source-of-truth boundaries

- NestJS is authoritative for authorization, validation, business workflow and persistence access.
- Next.js owns rendering, interaction, localized routing, BFF endpoints and SEO delivery; it never imports Prisma or connects to PostgreSQL.
- PostgreSQL is authoritative data. Typesense is a disposable public search projection.
- Google Drive is a media source, not the production image host. Published images live in managed object storage/CDN.
- OpenAPI is the HTTP contract; generate the TypeScript client used by Next.js.
- `GLOSSARY.md` owns domain words. Do not introduce synonyms when a canonical term exists.

## Architecture rules

- TypeScript strict everywhere.
- NestJS modular monolith: Controller → Application; Application depends on Domain and owned Ports; Infrastructure implements Ports and points inward. Domain imports no repository/framework/provider concern.
- Never expose Prisma types, provider SDK types or database rows across module/API boundaries.
- Do not create generic `utils`, `helpers`, `common`, base repositories or service locators without an explicit owned abstraction and at least two real consumers.
- Reuse business knowledge, not superficial similarity. Prefer composition and domain-specific modules.
- Core Property Fields are fixed. Configurable Property Attribute Definitions may not control authorization, workflow or publication semantics.
- Published data is archived, not hard-deleted.
- Every privileged change goes through server-side authorization and produces the required Audit Event.

## Engineering decision order

When choices conflict, prefer security and correctness first, then maintainability, measured performance and brevity. Explain a material trade-off in the owning document or ADR; do not add abstraction merely to make code shorter.

## Change discipline

- Follow the [review and close workflow](./docs/engineering/documentation-governance.md#when-finishing-a-bounded-task). Test each reviewable work package, send the findings to the Product Owner and wait for acceptance before closing its documentation and committing. Get explicit acceptance at every Phase gate before starting the next Phase.
- For a feature spanning Nest and Next, finish and verify the Nest package and generated HTTP contract first. Wait for Product Owner acceptance before implementing Next for that feature.
- Ask the Product Owner to resolve material scope, architecture or behavior choices that existing decisions do not settle. Identify each question, give an explicit recommendation and record the answer in the owning Markdown file. Resume from the recorded decision.
- Use the confirmed stack in production code. If an approved tool or dependency cannot be used, report the blocker and get the Product Owner's decision before substituting it.
- Keep Next `app/` focused on routing, layouts and thin Route Handlers. Follow the [repository placement rules](./docs/engineering/repository-structure.md#next-file-placement) for UI, helpers and shared packages.
- If a requirement and an ADR conflict, stop and surface it.
- When an architectural decision changes, write a replacement ADR and remove the obsolete ADR according to `domain-modeling` rules.
- Update the canonical document, then update pointers; do not copy an entire rule into several places.
- Any unresolved provider, legal, brand or operations decision stays in `docs/planning/open-items.md`.
- An unresolved `TECH-Q*` item requires asking the Product Owner; do not convert Proposed technology into Confirmed silently.
- Do not invent company facts, awards, testimonials, addresses, contacts, statistics or legal text.
- Update `PROJECT_STATE.md` at a material checkpoint, phase transition or blocker change. Do not turn it into a chronological activity log; Git owns history.
- Update `PROGRESS.md` when starting/finishing a bounded task or changing a blocker, and leave an exact Resume note for any `[-]` item.
- Update `SHARED.md` in the same change that adds, moves, removes or materially changes a public reusable contract.
- Follow `docs/engineering/documentation-governance.md`; code/test/docs that make a checkpoint true ship together.
- For version-sensitive framework/library behavior, verify the pinned version against current official documentation before coding. Prefer the official versioned page or official LLM/text endpoint, read only the relevant section and record a changed decision in the canonical owner; generic templates and training memory are not authority.

## Quality gates

- Typecheck, lint, unit, integration, contract and relevant E2E tests.
- Test authorization at the NestJS boundary even when Next.js already guards the UI/BFF.
- Verify no private address, owner contact, internal note, session or Inquiry payload reaches public HTML, API, analytics, logs or search index.
- Verify Thai/English metadata, canonical, hreflang, sitemap and robots behavior.
- Verify keyboard, reduced motion and responsive behavior from 360px upward.
- Measure LCP, INP and CLS; animation cannot waive performance targets.

## Prototype-specific rules

- Prototype data must be visibly labelled Demo and must not claim to be real company data.
- Include a Content Ownership Overlay mapping UI regions to Back Office owner, role and source field.
- Prototype behavior demonstrates requirements but does not redefine them.
- `guide/` is the Project Guide prototype for decisions, required inputs, operating instructions and launch readiness. It is not a production control panel and its browser-local state is not authoritative.
- Git branches represent release/work states. Do not use a documentation branch as the only home of operational knowledge; keep the Project Guide versioned with the system it explains.

## Agent skills

### Frontend UX/UI

Read [UI UX Pro Max](./.agents/skills/ui-ux-pro-max/SKILL.md) for user-facing Next work. Use the approved Prototype and follow the [Next work package review workflow](./docs/engineering/documentation-governance.md#when-finishing-a-bounded-task).

### Issue tracker

Track skill-managed tickets in GitHub Issues for `Sarunyamk/46RealEstate`. See [Issue tracker](./docs/agents/issue-tracker.md).

### Domain docs

Use a single context with the root glossary and shared ADR directory. See [Domain docs](./docs/agents/domain.md).
