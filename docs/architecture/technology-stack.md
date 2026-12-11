# Technology Stack and Selection Status

เอกสารนี้เป็น Canonical Technology Matrix สำหรับ Production implementation โดยแยกสิ่งที่ Product Owner ยืนยันแล้ว, ข้อเสนอที่ยังต้องยืนยัน และสิ่งที่เลื่อนไปเลือกใน Phase ที่ใช้งานจริง Runtime topology อยู่ใน [System Architecture](./system-architecture.md), folder/import rules อยู่ใน [Repository Structure](../engineering/repository-structure.md) และเหตุผลของ decision ที่ hard-to-reverse อยู่ใน `docs/adr/`

สถานะอ้างอิง: 2026-12-02 — ห้ามติดตั้งจากคำว่า `latest` ในเอกสารนี้; Phase 0 ต้องตรวจ official support/security แล้ว pin exact version ลง manifest/lockfile

## Status Legend

- **Confirmed** — Product Owner ยืนยันแล้ว
- **Proposed** — Agent แนะนำและรอ Product Owner ตอบใน `open-items.md`
- **Deferred** — เลือก/ติดตั้งเมื่อถึง Phase ที่มี use case จริง
- **Generated** — สร้างจาก Source of Truth อื่นและห้ามแก้มือ

## Core Platform

| Concern | Selection | Status | Notes |
| --- | --- | --- | --- |
| Runtime | Node.js 24 LTS, exact patched `24.x >=24.15` at Phase 0 | Proposed | เลือกสาย mature; Nest 12 schematics กำหนด 24.15+ บน Node 24 line |
| Language | TypeScript 6, strict | Proposed | `noUncheckedIndexedAccess` และ strict flags ตาม config ที่ยืนยัน |
| Package manager | pnpm workspace, exact version pinned | Proposed | root lockfile เดียวและ workspace protocol |
| Task orchestration | Turborepo | Proposed | build/typecheck/test/cache ตาม package graph |
| Module format | ESM | Proposed | สอดคล้องกับ NestJS 12/new project ecosystem |
| Frontend | Next.js 16 Active LTS + React 19.3 | Proposed | App Router, RSC, SEO และ BFF; pin patched release |
| Backend | NestJS 12 modular monolith | Proposed | Business capability modules, REST/OpenAPI |
| Database | PostgreSQL 18 latest supported minor | Proposed | PostgreSQL authoritative store; ยังไม่ใช้ PostgreSQL 19 เพราะ Prisma 7 support matrix ที่ทบทวนครอบคลุมถึง 18 |
| ORM | Prisma ORM 7 | **Confirmed** | อยู่ Nest Infrastructure เท่านั้น; pin `prisma@7` และ `@prisma/client@7` ที่ compatible กัน ห้ามใช้ unqualified `latest` |

## Validation and Contracts

| Boundary | Selection | Status | Source-of-truth rule |
| --- | --- | --- | --- |
| Nest request/query/path | Zod Standard Schema + Nest `StandardSchemaValidationPipe` | Proposed | ตรวจ transport shape, coercion, limit และ unknown fields |
| Nest response | Zod Standard Schema serializer/allowlist | Proposed | ป้องกัน private field รั่วออก API |
| Environment | Zod schema per runtime app | Proposed | Fail fast ตอน bootstrap; `.env.example` ไม่มี secret |
| Next complex forms | React Hook Form + Zod resolver + shadcn Field | **Confirmed** | Client validation เพื่อ UX; Nest ตรวจซ้ำ |
| Simple browser forms | Native constraints + server-side Zod | Proposed | Progressive enhancement ตาม use case |
| Business invariant | Domain entity/value/policy, not Zod-only | Proposed | Nest Module owner เป็น authority |
| Database invariant | PostgreSQL FK/unique/check/not-null | Proposed | เสริม Domain/Application rule ที่ database พิสูจน์ได้ |
| HTTP contract | Nest-generated OpenAPI | **Confirmed** (`TECH-Q06`) | Canonical contract; generated client ห้ามแก้มือ |
| API explorer | Swagger UI in Development/Staging only | **Confirmed** (`TECH-Q06`) | ไม่เปิดเป็น Public Production surface |

Validation layers:

```text
Untrusted input
  -> Zod transport schema
  -> Application authorization/precondition
  -> Domain invariant
  -> PostgreSQL constraint
  -> explicit response schema
```

การใช้ Zod ทั้ง Nest/Next ไม่ได้ทำให้ Next เป็น authority Next schema ช่วย Form UX ส่วน Nest/Domain/PostgreSQL ยังคงตัดสินขั้นสุดท้าย

## Styling, UI and Theme

| Concern | Selection | Status | Rule |
| --- | --- | --- | --- |
| Styling | Tailwind CSS 4 | **Confirmed** | Utility for layout/spacing; color ผ่าน semantic token |
| Component source | shadcn/ui installed into `packages/ui` | **Confirmed** | Code-owned components ไม่ copy หลายที่ |
| Headless primitive | shadcn Base UI variant, explicitly not Radix | **Confirmed** | Product Owner confirmed 2026-12-02 |
| Color styles | Static CSS variables + Tailwind `@theme inline` | **Confirmed** (updated `TECH-Q02`) | ใช้ Semantic Color Tokens สำหรับสไตล์พื้นฐาน และถอดระบบ theme switching, Theme Provider และ Light/Dark ออกจาก scope |
| Color policy | Semantic Color Tokens | **Confirmed** | Feature ห้าม raw palette/arbitrary hex |
| Forms | shadcn Field + React Hook Form + Zod | **Confirmed** | Accessible error/description/label states |
| Icons | Lucide through UI-owned wrapper/convention | Proposed | Icon size/color ใช้ token |
| Animation | CSS/View Transition first; animation library only for proven need | Proposed | reduced motion required |
| Component workbench | Storybook when shared UI has real consumers | Deferred | ไม่ติดตั้งเพียงเพื่อมี tooling |

Required semantic token families:

```text
background / foreground
card / card-foreground
popover / popover-foreground
primary / primary-foreground
secondary / secondary-foreground
accent / accent-foreground
muted / muted-foreground
destructive / destructive-foreground
success / success-foreground
warning / warning-foreground
info / info-foreground
border / input / ring
overlay / skeleton
chart-1 ... chart-n
```

Feature code prohibited examples:

```text
bg-red-500
text-blue-700
border-gray-200
bg-[#061425]
style={{ color: "#..." }}
```

Allowed examples:

```text
bg-primary text-primary-foreground
bg-destructive text-destructive-foreground
bg-card text-card-foreground border-border
text-muted-foreground ring-ring
```

Phase 0 ตรวจ raw palette/arbitrary color นอกไฟล์ `packages/ui/src/styles/tokens.css`

## API and Client

- Nest Controllers + Zod schemas produce OpenAPI JSON
- OpenAPI is the specification; Swagger UI is a Development/Staging viewer and request explorer
- `packages/api-client` is **Generated** from OpenAPI and is the only general Nest client used by Next
- Generator selection is Deferred to a Phase 0 spike because current generators differ in stability/security/output
- Candidate spike: pinned `@hey-api/openapi-ts` versus OpenAPI Generator `typescript-fetch`
- CI regenerates to a clean directory and fails on diff/stale output
- Feature code wraps transport calls in domain-named Next server functions/view-model mappers; it does not hand-write duplicate HTTP DTOs

## Authentication and Security

| Concern | Selection | Status |
| --- | --- | --- |
| Public accounts | None in MVP | Confirmed by SRS |
| Internal auth | Invitation-only | Confirmed by SRS |
| Browser authentication | Opaque revocable server-side session + Secure HttpOnly Cookie | **Confirmed** (`TECH-Q03`) |
| JWT | Not in MVP; requires a new approved mobile/third-party/service use case | **Rejected for MVP** (`TECH-Q03`) |
| Password hashing | `PasswordHasher` owned Port + Argon2id adapter | Existing ADR/Proposed implementation |
| Authorization | Capability Guard in Nest; Next guard only for UX/BFF | Confirmed architecture |
| CSRF | Same-origin/origin validation and BFF protection | Confirmed architecture |

ห้ามสร้างทั้ง JWT และ opaque session เผื่อไว้พร้อมกัน หาก owner ไม่เปลี่ยน ADR ให้สร้างเฉพาะ opaque session

## Search and Location

**Typesense** คือ search read model สำหรับ typo-tolerant text search, autocomplete, facets, filters, ranking และ distance sort ไม่ใช่ Database และห้ามเป็น authoritative write source

```text
PostgreSQL authoritative Listing
  -> committed Outbox Event
  -> Worker projection
  -> Typesense public Published + Available documents
```

- Typesense remains the planned search read model, but installation is Deferred to Phase 5 Search and excluded from Repository Foundation (`TECH-Q05`, Confirmed)
- Back Office authoritative lookup remains PostgreSQL
- `ListingSearch` Port prevents provider types from entering Application/Domain
- If Typesense is rejected later, PostgreSQL search or another engine implements the same owned capability after requirement/load evaluation

## Media

Media architecture is required by the approved Google Drive workflow:

```text
Drive file/folder link
  -> Media Source record
  -> Worker validates/downloads
  -> ImageProcessor creates dimensions/variants
  -> S3-compatible Object Storage/CDN
  -> public Next image URL
```

| Concern | Selection | Status |
| --- | --- | --- |
| Staff input | Google Drive links, not direct upload in MVP | Confirmed requirement |
| Public source | Managed object storage/CDN, never Drive hotlink | Confirmed architecture |
| Storage API | S3-compatible adapter | Proposed; provider Deferred |
| Image processing | Sharp behind `ImageProcessor` port | Proposed; implementation Deferred to Media Phase |
| Local object storage | Filesystem-backed `ObjectStorage` adapter | Confirmed by no-Docker local policy; implement in Media Phase |
| Video | YouTube custom poster + lazy iframe | Confirmed requirement; separate from image import |

## Async Work, Sessions and Cache

| Concern | Selection | Status |
| --- | --- | --- |
| Transactional work | PostgreSQL Outbox committed with business write | Confirmed architecture |
| Worker dispatch baseline | PostgreSQL claim/poll/retry/idempotency | Proposed |
| Session store baseline | PostgreSQL | Proposed implementation for confirmed opaque sessions; verify in Identity Phase |
| Redis/Valkey | Do not install until load/queue use case proves need | Proposed |
| BullMQ | Not in Foundation | Deferred |
| Next public cache | cache tags + targeted revalidation | Confirmed architecture |

## Logging, Audit and Observability

- Logging records technical runtime events: request failure, duration, database/provider error and Worker retry
- Audit Event records business/privileged action: who changed price, published Listing or changed Role
- They are separate stores/retention/payload policies
- Start with Nest structured JSON logger and correlation ID; Pino/OpenTelemetry/hosted destination is Deferred until a measured need/provider decision
- Never log password, token, full Inquiry message, private address, owner contact or secret

## Local Development and Deployment

| Concern | Selection | Status |
| --- | --- | --- |
| App dev processes | `pnpm dev` for Next/Nest/Worker | Proposed |
| Local PostgreSQL | Native PostgreSQL installation with dedicated dev/test databases | **Confirmed** (`TECH-Q04`) |
| Local auxiliary services | No Docker Compose; add a native process or owned local adapter only in the Phase that needs it | **Confirmed** (`TECH-Q04`) |
| API/Worker Production | Container images | Proposed; provider Deferred |
| Next Production | Managed runtime/CDN or approved container platform | Provider Deferred |
| Staging/Production data | isolated database/storage/secrets | Confirmed architecture |

Docker is not required for Local Development or Business/Application code. Local workflows use no Docker Compose unless the Product Owner approves a future change. Production packaging remains a separate provider/deployment decision and does not require the Product Owner to operate Docker locally.

## Testing and Quality Tooling

| Layer | Tool/approach | Status |
| --- | --- | --- |
| Unit/application/contract | Vitest | Proposed |
| Repository integration | Dedicated native PostgreSQL test database + real migrations + deterministic reset | Proposed approach under confirmed no-Docker local policy |
| API integration | Nest testing + HTTP adapter test client | Proposed |
| Browser E2E | Playwright | Proposed |
| Accessibility automation | Playwright + axe plus manual review | Proposed |
| Formatting/lint | Exact tool selection in Phase 0; must support Next/Nest/TS6 and import boundaries | Deferred |
| Architecture checks | restricted imports/dependency graph + custom raw-color scan | Proposed |

## Pending Decision

Installed UI primitives include Checkbox and Textarea from shadcn CLI `4.23.1` (Base UI variant). Checkbox uses `lucide-react` as its registry dependency; this does not confirm a product-wide icon policy. Keep exact dependency versions in manifests and the lockfile. With Base UI `1.9.0`, sibling checkbox labels use the [documented native-button composition](https://base-ui.com/react/components/checkbox) and horizontal Field orientation.

The `@hey-api/shared>cross-spawn` override is patched to `7.1.2` for [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f), which affects Windows command escaping before `7.1.1`. The installed dependency tree passes the audit; `pnpm-workspace.yaml` and `pnpm-lock.yaml` own the exact resolution.

`TECH-Q01` ถึง `TECH-Q07` ยืนยันครบแล้ว และ `PHASE0-Q01: A` อนุมัติการเริ่ม Foundation เมื่อ 2026-12-03 ดูเวอร์ชันที่ติดตั้งจริงจาก manifests และ `pnpm-lock.yaml` ส่วนการตัดสินใจด้าน Hosting อยู่ใน [Open Items](../planning/open-items.md)

## Official References Reviewed

Version-sensitive API details must be rechecked against the pinned release during the implementing Phase. Official versioned documentation or an official LLM/text view may accelerate lookup, but copied generic templates are never a source of truth.

- [Node.js releases](https://nodejs.org/en/about/previous-releases)
- [Next.js support policy](https://nextjs.org/support-policy)
- [NestJS validation](https://docs.nestjs.com/techniques/validation)
- [NestJS migration guide](https://docs.nestjs.com/migration-guide)
- [Prisma release status](https://www.prisma.io/docs/orm/release-status)
- [PostgreSQL versioning](https://www.postgresql.org/support/versioning/)
- [shadcn/ui theming](https://ui.shadcn.com/docs/theming)
- [shadcn/ui React Hook Form](https://ui.shadcn.com/docs/forms/react-hook-form)
