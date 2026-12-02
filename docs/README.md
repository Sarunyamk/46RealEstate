# 46 Real Estate Documentation Index

เอกสารชุดนี้เป็นแหล่งอ้างอิงสำหรับ Product Owner, Designer, Developer, QA และ Coding Agent

## Reading Order

1. [Project State](../PROJECT_STATE.md) — จุด Resume, งานที่อนุญาต และ Gate ปัจจุบัน
2. [SRS](../srs.md) — ขอบเขตและข้อกำหนดที่ยอมรับร่วมกัน
3. [Glossary](../GLOSSARY.md) — คำศัพท์ที่ต้องใช้ให้ตรงกัน
4. [Feature Requirements](./product/feature-requirements.md) — Feature และ Acceptance Criteria
5. [Roles and Permissions](./product/roles-permissions.md) — สิทธิ์ Public และ Back Office
6. [Requirements Traceability](./product/requirements-traceability.md) — Requirement → UI/Data/Test evidence
7. [System Architecture](./architecture/system-architecture.md) — ขอบเขต Next.js, NestJS และ Infrastructure
8. [Module Boundaries](./architecture/module-boundaries.md) — เจ้าของข้อมูล, Public interface และ dependency ที่อนุญาต
9. [Logical Data Model](./architecture/data-model.md) — Entity, relationship และ invariants
10. [API Contract Rules](./architecture/api-contract.md) — REST/OpenAPI และ BFF contracts
11. [Code Quality and Reuse](./engineering/code-quality-and-reuse.md)
12. [Database Standards](./engineering/database-standards.md)
13. [Next.js Standards](./engineering/nextjs-standards.md)
14. [NestJS Standards](./engineering/nestjs-standards.md)
15. [Testing Strategy](./engineering/testing-strategy.md)
16. [Implementation Plan](./planning/implementation-plan.md)
17. [SEO Requirements](./seo/seo-requirements.md)
18. [Prototype Brief](./prototype/prototype-brief.md)
19. [Content Control Matrix](./prototype/content-control-matrix.md)
20. [Open Items](./planning/open-items.md)
21. [Project Guide Prototype](../guide/README.md) — โครงคู่มือซึ่งเลื่อนไปเติมรายละเอียดช่วงใกล้ Production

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
- Phase scope and gates: `docs/planning/implementation-plan.md`
- Module/data ownership: `docs/architecture/module-boundaries.md`
- Cross-stack code/reuse rules: `docs/engineering/code-quality-and-reuse.md`
- Physical database conventions: `docs/engineering/database-standards.md`; once implementation begins, `schema.prisma` and migrations own the actual physical schema

When documents conflict, stop and resolve the conflict before implementation. Do not copy the same rule into multiple documents unless one document is an index pointing to its canonical owner.
