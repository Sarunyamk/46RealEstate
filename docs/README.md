# 46 Real Estate Documentation Index

เอกสารชุดนี้เป็นแหล่งอ้างอิงสำหรับ Product Owner, Designer, Developer, QA และ Coding Agent

## Reading Order

1. [Project State](../PROJECT_STATE.md) — จุด Resume, งานที่อนุญาต และ Gate ปัจจุบัน
2. [Progress](../PROGRESS.md) — Checklist, Resume point, blocker และ phase status
3. [SRS](../srs.md) — ขอบเขตและข้อกำหนดที่ยอมรับร่วมกัน
4. [Glossary](../GLOSSARY.md) — คำศัพท์ที่ต้องใช้ให้ตรงกัน
5. [Feature Requirements](./product/feature-requirements.md) — Feature และ Acceptance Criteria
6. [Roles and Permissions](./product/roles-permissions.md) — สิทธิ์ Public และ Back Office
7. [Requirements Traceability](./product/requirements-traceability.md) — Requirement → UI/Data/Test evidence
8. [System Architecture](./architecture/system-architecture.md) — ขอบเขต Next.js, NestJS และ Infrastructure
9. [Technology Stack](./architecture/technology-stack.md) — เครื่องมือ, version policy และสถานะ Confirmed/Proposed/Deferred
10. [Module Boundaries](./architecture/module-boundaries.md) — เจ้าของข้อมูล, Public interface และ dependency ที่อนุญาต
11. [Logical Data Model](./architecture/data-model.md) — Entity, relationship และ invariants
12. [API Contract Rules](./architecture/api-contract.md) — REST/OpenAPI และ BFF contracts
13. [Repository Structure](./engineering/repository-structure.md) — ตำแหน่ง Nest/Next/Worker/packages และ type/schema placement
14. [Code Quality and Reuse](./engineering/code-quality-and-reuse.md)
15. [Shared and Reusable Catalog](../SHARED.md)
16. [Documentation Governance](./engineering/documentation-governance.md) — Trigger → เอกสารที่ต้องอัปเดตเมื่อเริ่ม/จบ Feature หรือ Phase
17. [Database Standards](./engineering/database-standards.md)
18. [Next.js Standards](./engineering/nextjs-standards.md)
19. [NestJS Standards](./engineering/nestjs-standards.md)
20. [Testing Strategy](./engineering/testing-strategy.md)
21. [Implementation Plan](./planning/implementation-plan.md)
22. [SEO Requirements](./seo/seo-requirements.md)
23. [Prototype Brief](./prototype/prototype-brief.md)
24. [Content Control Matrix](./prototype/content-control-matrix.md)
25. [Open Items](./planning/open-items.md)
26. [Project Guide Prototype](../guide/README.md) — โครงคู่มือซึ่งเลื่อนไปเติมรายละเอียดช่วงใกล้ Production

## Supporting Documents

- [Architecture Decision Records](./adr/)
- [Property Discovery Benchmark](./research/property-discovery-benchmark.md)
- [Data Governance and PDPA](./privacy/data-governance.md)
- [Production Readiness](./operations/production-readiness.md)
- [Version the Project Guide with the product](./adr/0021-version-guide-with-product.md)

## Source-of-truth Rules

- Business vocabulary: `GLOSSARY.md`
- Approved scope and acceptance: `srs.md` and `docs/product/`
- Architectural rationale: `docs/adr/`
- Current architecture rules: `docs/architecture/` and `docs/engineering/`
- Prototype is an explanatory artifact, never the source of truth over approved requirements
- Open or provisional decisions must remain in `docs/planning/open-items.md`; an Agent must not silently decide them
- Current work and resume point: `PROJECT_STATE.md`; Git remains the historical record
- Detailed execution checklist and interrupted-work handoff: `PROGRESS.md`
- Phase scope and gates: `docs/planning/implementation-plan.md`
- Technology selection/status: `docs/architecture/technology-stack.md`
- Module/data ownership: `docs/architecture/module-boundaries.md`
- File/folder/type/schema placement: `docs/engineering/repository-structure.md`
- Cross-stack code/reuse rules: `docs/engineering/code-quality-and-reuse.md`
- Existing public reusable contracts: `SHARED.md`; Code/export/tests remain authoritative for implementation
- Documentation update triggers and phase/feature close procedure: `docs/engineering/documentation-governance.md`
- Physical database conventions: `docs/engineering/database-standards.md`; once implementation begins, `schema.prisma` and migrations own the actual physical schema

When documents conflict, stop and resolve the conflict before implementation. Do not copy the same rule into multiple documents unless one document is an index pointing to its canonical owner.
