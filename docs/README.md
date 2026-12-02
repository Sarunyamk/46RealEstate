# 46 Real Estate Documentation Index

เอกสารชุดนี้เป็นแหล่งอ้างอิงสำหรับ Product Owner, Designer, Developer, QA และ Coding Agent

## Reading Order

1. [SRS](../srs.md) — ขอบเขตและข้อกำหนดที่ยอมรับร่วมกัน
2. [Glossary](../GLOSSARY.md) — คำศัพท์ที่ต้องใช้ให้ตรงกัน
3. [Feature Requirements](./product/feature-requirements.md) — Feature และ Acceptance Criteria
4. [Roles and Permissions](./product/roles-permissions.md) — สิทธิ์ Public และ Back Office
5. [Requirements Traceability](./product/requirements-traceability.md) — Requirement → UI/Data/Test evidence
6. [System Architecture](./architecture/system-architecture.md) — ขอบเขต Next.js, NestJS และ Infrastructure
7. [Logical Data Model](./architecture/data-model.md) — Entity, relationship และ invariants
8. [API Contract Rules](./architecture/api-contract.md) — REST/OpenAPI และ BFF contracts
9. [Next.js Standards](./engineering/nextjs-standards.md)
10. [NestJS Standards](./engineering/nestjs-standards.md)
11. [Testing Strategy](./engineering/testing-strategy.md)
12. [SEO Requirements](./seo/seo-requirements.md)
13. [Prototype Brief](./prototype/prototype-brief.md)
14. [Content Control Matrix](./prototype/content-control-matrix.md)
15. [Open Items](./planning/open-items.md)
16. [Project Guide Prototype](../guide/README.md) — Decision Center, input checklist และคู่มือเริ่มต้น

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

When documents conflict, stop and resolve the conflict before implementation. Do not copy the same rule into multiple documents unless one document is an index pointing to its canonical owner.
