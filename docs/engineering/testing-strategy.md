# Testing Strategy

## Principles

- Test behavior at the deepest stable seam that proves the requirement.
- Do not test framework/library internals.
- Every production defect receives a regression test at the smallest useful level.
- Fixtures use explicit domain builders; avoid one giant mutable fixture.
- Tests must not require production credentials or mutate production services.

## Test Layers

### Domain Unit Tests

Cover status transitions, publication prerequisites, transaction pricing, area conversion, dynamic attribute validation, protected-role rules and closed-listing behavior. Pure, fast, no Nest/Prisma.

### Application Use-case Tests

Use owned fake ports to verify orchestration, authorization, audit and outbox. Examples:

- Publish refuses missing bilingual content/cover/required attributes
- Price update creates Audit and reindex event
- Admin cannot grant Superadmin
- Manager CSV confirmation is idempotent
- Inquiry saves before notification attempt

### Adapter Contract Tests

Every implementation of PasswordHasher, Repository, ObjectStorage, SearchIndex and MailSender runs the same owned contract suite where applicable.

### Repository Integration Tests

Run against real disposable PostgreSQL with migrations. Verify constraints, transaction rollback, JSON/dynamic values, queries and concurrency assumptions. Do not mock Prisma for repository correctness.

The current API suites share one disposable database, including global pagination/count assertions. Run files sequentially (`vitest run --no-file-parallelism`) so one file's fixtures cannot change another file's expected page between its SQL query and HTTP request. Keep explicit concurrent requests/transactions inside tests: these still prove row locking, stale writes and rollback. Parallel file execution requires independent database/schema fixtures first; do not add retries to hide shared-state races. This trades some suite speed for deterministic verification; see [Vitest fileParallelism](https://vitest.dev/config/fileparallelism).

### API Integration and OpenAPI Tests

- Boot Nest modules with real validation/authorization.
- Verify status/error shape and absence of private fields.
- Snapshot/check OpenAPI intentionally; generated-client freshness is a CI gate.
- Verify BFF mapping separately from Nest business tests.
- Verify collection defaults/max limits, deterministic pagination and rejection of invalid bounds.
- Verify liveness/readiness semantics independently, including dependency failure without exposing diagnostics.

### Worker Integration Tests

- Duplicate delivery/idempotency
- retry/dead-letter behavior
- Outbox claim/recovery
- Typesense rebuild/reconciliation
- POI projection and Nearby Place Relation recalculation/idempotency
- Drive import validation and partial failure
- targeted revalidation message

### Browser E2E

Critical public paths:

1. Home → Hot Property → Listing Detail → LINE/Inquiry
2. Search/filter/pagination → language switch with context
3. Discovery Collection → POI filter → Listing Detail nearby context
4. Compare up to four and handle closed item
5. Owner/Partner Inquiry with privacy choices
6. Closed URL → unavailable message → related listing

Critical Back Office paths:

1. Invitation, sign-in and role denial
2. Manager creates Property/Unit/Listing → preview → publish
3. Price/status update reflected publicly after revalidation
4. Dynamic attribute definition/template and validation
5. CSV preview/errors/confirm
6. Hot Property scheduling/removal
7. Archive and forbidden hard delete
8. POI create/verify → Project relation recalculate → public approximate distance
9. Dynamic Discovery Collection preview/publish with Published + Available enforcement

### Accessibility Tests

- Automated axe/static checks plus manual keyboard/screen-reader review
- Focus order/visibility, dialog/drawer trapping and escape behavior
- contrast, labels, errors and announcements
- reduced motion
- map has an accessible textual location alternative

### SEO Tests

- initial HTML contains title/description/canonical/hreflang/robots
- sitemap contains only approved/indexable localized URLs
- filter/closed/admin pages have correct robots behavior
- redirects preserve locale/entity
- structured data validates and matches visible content
- private data never appears in HTML/JSON-LD
- arbitrary POI/filter URLs stay non-indexable while approved POI Landing Pages have unique localized metadata

### Performance Tests

- Mobile lab budgets before release and field Web Vitals after release
- Public Search p95 ≤ 500 ms; Detail p95 ≤ 300 ms under agreed dataset/load
- Admin mutation p95 ≤ 1 s excluding async processing
- Test at 10,000 published listings and 50 concurrent users as initial baseline
- Monitor LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at p75

### Security Tests

- authorization matrix and IDOR attempts
- CSRF/origin and session rotation/revocation
- rate limiting/spam/payload limits
- XSS in localized rich content/dynamic values
- CSV formula injection and malicious file/link handling
- SSRF protection for Drive/external URLs
- dependency/secret/container scans
- deployed-edge security headers/CSP/CORS behavior for approved origins and providers

## Definition of Done

- Acceptance Criteria mapped to tests
- required test suites green
- no Critical/High unresolved security defects
- no unauthorized private data in public artifacts
- migration reviewed and exercised in Staging when applicable
- monitoring/runbook/rollback or forward-fix path exists for material changes
