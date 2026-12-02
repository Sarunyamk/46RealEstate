# 46 Real Estate Agent Instructions

## Current phase

Requirements and architecture documentation are approved for prototype work. The Product Owner authorized the full interactive HTML prototype on 2 December 2026; the implementation in `prototype/` is awaiting Product Review. `guide/` is an approved scaffold whose detailed content is deferred until the system approaches Production, so agents must not expand it ahead of confirmed workflows. Production application implementation is not yet authorized.

## Read before changing anything

1. `PROJECT_STATE.md`
2. `srs.md`
3. `GLOSSARY.md`
4. `docs/README.md`
5. The relevant product/architecture/engineering document
6. ADRs referenced by that document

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
- NestJS modular monolith: controller → application/use case → domain → owned port; infrastructure adapters point inward.
- Never expose Prisma types, provider SDK types or database rows across module/API boundaries.
- Do not create generic `utils`, `helpers`, `common`, base repositories or service locators without an explicit owned abstraction and at least two real consumers.
- Reuse business knowledge, not superficial similarity. Prefer composition and domain-specific modules.
- Core Property Fields are fixed. Configurable Property Attribute Definitions may not control authorization, workflow or publication semantics.
- Published data is archived, not hard-deleted.
- Every privileged change goes through server-side authorization and produces the required Audit Event.

## Change discipline

- If a requirement and an ADR conflict, stop and surface it.
- When an architectural decision changes, write a replacement ADR and remove the obsolete ADR according to `domain-modeling` rules.
- Update the canonical document, then update pointers; do not copy an entire rule into several places.
- Any unresolved provider, legal, brand or operations decision stays in `docs/planning/open-items.md`.
- Do not invent company facts, awards, testimonials, addresses, contacts, statistics or legal text.
- Update `PROJECT_STATE.md` at a material checkpoint, phase transition or blocker change. Do not turn it into a chronological activity log; Git owns history.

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
