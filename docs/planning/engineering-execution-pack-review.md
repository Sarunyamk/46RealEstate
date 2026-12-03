# Engineering Execution Pack — Final Review

Product Owner อนุมัติ Phase 0 เมื่อ 2026-12-03 (`PHASE0-Q01: A`) ดูสถานะการทำงานที่ [Project State](../../PROJECT_STATE.md)

วันที่ทบทวน: 2026-12-02

## 1. Review Outcome

Engineering Execution Pack สอดคล้องกันและพร้อมใช้เป็นกติกาสำหรับ Phase 0 โดยไม่พบ Architecture conflict ที่ขัดขวางการเริ่มงาน หลังแก้สถานะ Prototype ที่ล้าสมัยใน `AGENTS.md` และ `implementation-plan.md`

ข้อสรุปสำคัญ:

- Logical Database Design เสร็จแล้วใน [Logical Data Model](../architecture/data-model.md)
- Phase 0 ใช้ `schema.prisma` ที่มี datasource และ generator ส่วน Business models, tables และ migrations เริ่มใน Phase 1 ตาม Use Case จริง
- Phase 0 สร้างเฉพาะ Prisma lifecycle/connection/health และ migration workflow โดยไม่มี Business model
- Browser ใช้ `Next Client -> Next BFF -> Nest`; Server Component เรียก Nest ผ่าน generated client ได้โดยตรง
- Nest เป็น authority ของ validation, authorization, workflow และ persistence
- OpenAPI เป็น HTTP contract; Next ไม่ import Nest Domain, Prisma type หรือเขียน DTO ซ้ำด้วยมือ
- PostgreSQL เป็น Source of Truth; Typesense เป็น disposable search projection และยังไม่ติดตั้งจนถึง Phase 5
- Local Development ไม่ใช้ Docker Compose
- `apps/worker` ยังไม่สร้างจนมี Media Outbox consumer ตัวแรกใน Phase 3

## 2. Documents Reviewed

- [Technology Stack](../architecture/technology-stack.md)
- [Repository Structure](../engineering/repository-structure.md)
- [Implementation Plan](./implementation-plan.md)
- [System Architecture](../architecture/system-architecture.md)
- [Module Boundaries](../architecture/module-boundaries.md)
- [Code Quality and Reuse](../engineering/code-quality-and-reuse.md)
- [Database Standards](../engineering/database-standards.md)
- [Next.js Standards](../engineering/nextjs-standards.md)
- [NestJS Standards](../engineering/nestjs-standards.md)
- [Testing Strategy](../engineering/testing-strategy.md)
- [SEO Requirements](../seo/seo-requirements.md)
- [Logical Data Model](../architecture/data-model.md)

## 3. Recommended Phase 0 Baseline

| Concern | Baseline for authorization | Why / constraint |
| --- | --- | --- |
| Runtime | Node.js 24 LTS; exact patched `24.x` must be `>=24.15` | Mature LTS line; Nest 12 schematics require Node 24.15+ on the 24 line |
| Language | TypeScript 6 strict | Required peer line for Nest 12 schematics; strict flags remain mandatory |
| Workspace | pnpm workspace + Turborepo + ESM | One lockfile, explicit package graph and modern module boundary |
| Frontend | Next.js 16 Active LTS + React 19.3 | Current supported major and current stable React line; exact patches require compatibility proof |
| Backend | NestJS 12 modular monolith | Matches TypeScript 6/ESM foundation and approved module architecture |
| Database | PostgreSQL 18, latest supported minor | Prisma 7 support matrix currently lists PostgreSQL through 18; do not adopt PostgreSQL 19 yet |
| ORM | Prisma ORM 7, explicit `@7` pin | Product Owner confirmed; never install unqualified `latest` because Prisma 8 is a separate release line |
| UI | Tailwind CSS 4 + shadcn/ui Base UI + Semantic Tokens | Product Owner confirmed; raw palette/hex values prohibited in Feature code |
| Forms | React Hook Form + Zod | Client UX validation; Nest validates all untrusted input again |
| Tests | Vitest + real PostgreSQL integration + Playwright | Fits Nest 12 ESM defaults and proves application, database and browser boundaries |

Exact dependency patches are selected only inside Phase 0 after peer-dependency, security and minimal build/test checks. Approval of this baseline does not authorize automatic future major upgrades.

Official evidence reviewed:

- [Next.js Support Policy](https://nextjs.org/support-policy) lists Next.js 16 as Active LTS.
- [React 19.3 release](https://react.dev/blog/2026/09/09/react-19-3) confirms React 19.3 as a stable release.
- [NestJS 12 Migration Guide](https://docs.nestjs.com/migration-guide) documents TypeScript 6, ESM packages, Vitest defaults and the Node 24.15+ schematics floor.
- [PostgreSQL Versioning Policy](https://www.postgresql.org/support/versioning/) documents supported server lines.
- [Prisma Supported Databases](https://docs.prisma.io/docs/orm/reference/supported-databases) is the compatibility authority; the reviewed matrix covers PostgreSQL through 18.
- [Prisma Release Status](https://www.prisma.io/docs/orm/release-status) requires deliberate major selection instead of relying on `latest`.
- [shadcn/ui Tailwind v4](https://ui.shadcn.com/docs/tailwind-v4) documents Tailwind 4 and React 19 support.

## 4. Phase 0 Authorized Scope If Approved

1. Create root pnpm/Turborepo/TypeScript/quality configuration.
2. Create `apps/api` Nest skeleton and only the Platform foundation required for configuration, safe errors, validation, OpenAPI, observability, health and Prisma lifecycle.
3. Generate the OpenAPI artifact, run a bounded client-generator spike and create generated `packages/api-client`.
4. Create `packages/ui` with shadcn Base UI and static Semantic Tokens. The updated `TECH-Q02` removes theme switching from scope.
5. Create `apps/web` Next shell, localized route skeleton and one generated-client connectivity proof.
6. Create `packages/config` only for configuration with real consumers.
7. Pass build, lint, typecheck, unit, foundation integration, boundary, raw-color and generated-artifact freshness checks.

Explicitly out of scope:

- Authentication, Session Guard, Capability Guard and PasswordHasher implementation
- Business `schema.prisma` models or Business migration
- Property/Listing CRUD or UI Feature
- `apps/worker`, Typesense, Media import and external provider integration
- Staging/Production deployment, paid services and real company/customer/property data

## 5. Bounded Technical Spikes Inside Phase 0

Agent may evaluate and record these reversible choices without creating a new Product Owner question, provided every candidate satisfies the approved constraints:

- exact patched package versions and peer compatibility
- OpenAPI generator: pinned `@hey-api/openapi-ts` versus OpenAPI Generator `typescript-fetch`
- lint/format tooling compatible with Next 16, Nest 12, TypeScript 6 and import-boundary enforcement
- whether Next Cache Components are enabled in Foundation or deferred until a measured public data path

Any choice that changes Product behavior, incurs cost, introduces a provider lock-in, changes the approved runtime topology or requires a new major version must return to Product Owner approval.

## 6. Exit Evidence Required

Phase 0 is complete only when:

- clean checkout installs reproducibly from the pinned lockfile
- API and Web build, lint, typecheck and test successfully
- Nest health/config/database lifecycle works with native local PostgreSQL
- OpenAPI regenerates the client without an uncommitted diff
- Next connectivity proof uses the generated client and respects BFF/server boundary rules
- import-boundary and raw-color checks fail on known invalid fixtures or equivalent tests
- no Business feature, speculative abstraction, secret or real data entered the Foundation
- `PROJECT_STATE.md`, `PROGRESS.md`, `SHARED.md` and traceability/evidence documents are updated according to Documentation Governance

## 7. Product Owner Decision

### `[คำถามที่ต้องตอบ] PHASE0-Q01`

อนุมัติให้เริ่ม **Phase 0 — Repository Foundation** ตาม Baseline, Scope, Out of Scope และ Exit Evidence ในเอกสารนี้หรือไม่?

- **A — อนุมัติ (แนะนำ):** เริ่ม Phase 0 เต็มขอบเขตที่ระบุ และให้ Agent pin exact patch versions หลัง compatibility checks
- **B — ยังไม่อนุมัติ:** คงสถานะ Pre-production planning และระบุสิ่งที่ต้องแก้ก่อน

คำตอบที่บันทึกไว้คือ `PHASE0-Q01: A` การสร้าง business models และ migrations เริ่มตามขอบเขต Phase 1
