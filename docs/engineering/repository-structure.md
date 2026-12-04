# Production Repository Structure

Phase 0 ได้รับอนุมัติแล้ว โครงสร้างตัวอย่างด้านล่างแสดงตำแหน่งปลายทาง ให้ตรวจ [PROGRESS.md](../../PROGRESS.md) เพื่อดูสิ่งที่สร้างแล้วและ Phase ที่เกี่ยวข้อง

เอกสารนี้กำหนดตำแหน่งและ ownership ของ Code เพื่อให้ Agent วางไฟล์สม่ำเสมอ Tech selection อยู่ใน [Technology Stack](../architecture/technology-stack.md), business ownership อยู่ใน [Module Boundaries](../architecture/module-boundaries.md) และ reuse catalog อยู่ใน [`SHARED.md`](../../SHARED.md)

## 1. Root Monorepo

```text
46-real-estate/
├─ apps/
│  ├─ web/                 Next.js public site + Back Office + thin BFF
│  ├─ api/                 NestJS modular monolith REST API
│  └─ worker/              Outbox consumers and scheduled reconciliation
├─ packages/
│  ├─ ui/                  shadcn source, Base UI adapters, static tokens
│  ├─ api-client/          generated from Nest OpenAPI; never hand-edited
│  ├─ config/              shared TS/lint/test/build config with real consumers
│  ├─ event-contracts/     create only when API producer + Worker consumer exist
│  └─ testkit/             create only after two real test consumers
├─ docs/
├─ prototype/
├─ guide/
├─ AGENTS.md
├─ PROJECT_STATE.md
├─ PROGRESS.md
├─ SHARED.md
├─ GLOSSARY.md
├─ srs.md
├─ package.json
├─ pnpm-workspace.yaml
├─ pnpm-lock.yaml
└─ turbo.json
```

ห้ามสร้าง `packages/types`, `packages/schemas`, `packages/utils` หรือ `packages/common` เป็น catch-all

## 2. NestJS Application Structure

```text
apps/api/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed/                approved reference/development seed only
├─ test/
│  ├─ integration/
│  ├─ contract/
│  └─ e2e/
└─ src/
   ├─ main.ts
   ├─ app.module.ts
   ├─ bootstrap/
   │  ├─ configure-http.ts
   │  ├─ configure-validation.ts
   │  ├─ configure-openapi.ts
   │  └─ configure-security.ts
   ├─ platform/
   │  ├─ config/
   │  ├─ database/
   │  ├─ errors/
   │  ├─ openapi/
   │  ├─ password-hasher/
   │  ├─ observability/
   │  ├─ health/
   │  └─ transactions/
   └─ modules/
      ├─ auth/
      ├─ user/
      ├─ property-catalog/
      ├─ property-schema/
      ├─ listings-publication/
      ├─ location-discovery/
      ├─ media/
      ├─ content-portfolio/
      ├─ inquiry/
      ├─ import-export/
      ├─ search-projection/
      ├─ audit/
      └─ site-configuration/
```

### Module Template

```text
modules/auth/
├─ auth.module.ts
├─ auth.controller.ts              # with HTTP sign-in
├─ auth.service.ts                 # login()
├─ auth.repository.ts
├─ interfaces/
│  ├─ auth-repository.interface.ts
│  └─ session-tokens.interface.ts
├─ schemas/
├─ decorators/
├─ guards/
├─ openapi/
└─ adapters/
   └─ opaque-session-tokens.ts
```

วางไฟล์ Module, Controller, Service และ Repository ที่รากของ feature เพื่อให้เห็นเส้นทางการทำงานจากชื่อไฟล์เดียวกัน ตัวอย่างงานจัดการบัญชีใช้ `user.module.ts`, `user.controller.ts`, `user.service.ts` และ `user.repository.ts` เพิ่มโฟลเดอร์ย่อย เช่น `domain/` เมื่อมี policy หรือ model ที่ feature ต้องใช้จริง

วางค่าที่ module เป็นเจ้าของใน `<module>.constants.ts` และแยก schema, decorator, guard และ OpenAPI metadata ไปยังไฟล์ตามหน้าที่ใน module นั้น เมื่อหลาย module ใช้สัญญาหรือการแปลงแบบเดียวกัน ให้วางไว้ใต้ `platform/<capability>/` เช่น `platform/openapi/` สำหรับตัวแปลง Zod และ OpenAPI constants ที่ Auth กับ Health ใช้ร่วมกัน

ใน `apps/api` ใช้ `#api/` เมื่อต้อง import ข้าม module หรือ platform capability เช่น `#api/platform/database/prisma.service` ใช้ relative import ที่ลงท้ายด้วย `.js` ภายใน module เดียวกัน Alias ประกาศใน `apps/api/package.json` ให้ TypeScript อ่านจาก `src/` และ Node.js โหลดจาก `dist/` หลัง build

### Correct Dependency Direction

```text
Controller/Transport
        |
        v
Application Use Case ------> Owned Port Interface
        |                         ^
        v                         |
Domain Entity/Policy       Infrastructure Adapter
```

- Domain imports no NestJS, Prisma, HTTP, provider SDK or Repository
- Application depends on Domain and owned Ports
- Infrastructure implements Ports and depends inward
- Controller maps transport to command/query and maps result to response
- Module อื่นเรียก exported Application interface/query ไม่ import Repository

## 3. Nest Foundation Components

สร้างใน Foundation เมื่อมีหน้าที่ชัด:

| Concern | Location | Rule |
| --- | --- | --- |
| Zod global validation | `bootstrap/configure-validation.ts` | Nest Standard Schema pipe; reject invalid/unknown fields ตาม contract |
| OpenAPI/Swagger | `bootstrap/configure-openapi.ts` | OpenAPI artifact canonical; UI Dev/Staging only if confirmed |
| Environment | `platform/config/` | `app-config.module.ts` registers Nest configuration, `api-config.ts` validates it, and `app-config.service.ts` exports typed settings |
| Prisma lifecycle | `platform/database/prisma.module.ts` and `prisma.service.ts` | Shared connection and shutdown lifecycle; repository owns queries |
| Transaction | `platform/transactions/` | explicit Unit of Work/transaction contract, not generic CRUD |
| Error mapping | `platform/errors/` | one owned Problem Details mapping path |
| Correlation/logging | `platform/observability/` | technical telemetry without PII |
| Health/readiness | `platform/health/` | Controller, service, repository and colocated response schemas |

### Error Handling

Do not create both a generic `errorHandler` and an Exception Filter with overlapping behavior

```text
Domain/Application owned error
  -> Error Mapper
  -> Global Problem Details Exception Filter
  -> documented HTTP response + correlation ID
```

Unexpected errors are logged safely and return a generic problem; raw Prisma/provider/stack detail never leaves the API

### Interceptors

Create only for real cross-cutting behavior:

- Standard Schema response serialization/allowlist
- correlation/observability only if middleware cannot cover the lifecycle
- explicit timeout at external-provider boundary

Do not add a global `{ success, data }` response wrapper or business mutation interceptor

### Guards

Created with Identity Phase, not empty placeholders:

- `SessionGuard`
- `CapabilityGuard`
- `InternalSystemGuard` only when Worker/system endpoint exists
- `@RequireCapabilities(...)` metadata decorator

Nest remains final authorization authority even if Next hides/guards UI

### Password Hashing and JWT

ดูจุดวาง PasswordHasher และเงื่อนไขแยก Module ใน [NestJS Standards](./nestjs-standards.md#authentication-and-security)

Do not create JWT support in MVP. `TECH-Q03` confirms opaque revocable server-side sessions with Secure HttpOnly Cookie; a new approved external-client use case is required before reconsidering JWT.

## 4. Next.js Application Structure

```text
apps/web/
├─ public/
├─ test/
└─ src/
   ├─ app/
   │  ├─ [locale]/
   │  │  ├─ (marketing)/
   │  │  ├─ (discovery)/
   │  │  └─ (content)/
   │  ├─ admin/
   │  ├─ api/               purpose-built BFF Route Handlers only
   │  ├─ providers.tsx
   │  ├─ layout.tsx
   │  ├─ loading.tsx
   │  ├─ error.tsx
   │  ├─ global-error.tsx
   │  └─ not-found.tsx
   ├─ features/
   │  ├─ identity/
   │  ├─ properties/
   │  ├─ listings/
   │  ├─ property-search/
   │  ├─ inquiries/
   │  └─ content/
   ├─ server/
   │  ├─ api/
   │  ├─ session/
   │  └─ revalidation/
   ├─ i18n/
   └─ proxy.ts
```

### Next Feature Template

```text
features/properties/
├─ components/
│  ├─ property-card.tsx
│  └─ property-table.tsx
├─ forms/
│  ├─ property-form.tsx
│  ├─ property-form.schema.ts
│  ├─ property-form.defaults.ts
│  └─ property-form.mapper.ts
├─ server/
│  ├─ get-property.ts
│  └─ save-property.ts
├─ view-models/
├─ hooks/                  create only when browser hook exists
└─ tests/
```

- Server Component is default
- Add `use client` only at smallest interactive boundary
- Search/filter state belongs to URL
- API DTO is mapped to View Model when presentation semantics differ
- No Prisma, Nest Domain import or provider SDK
- Do not create root `components/shared` containing business components

### Next File Placement

| Code | Location |
| --- | --- |
| Pages, layouts, route metadata and route states | `apps/web/src/app/` using the Next file conventions |
| Browser-facing BFF entry points | `apps/web/src/app/api/**/route.ts` with delegates imported from the owning feature or server folder |
| Feature UI, hooks, forms and styles specific to a feature | `apps/web/src/features/<feature>/` |
| Next-only Nest client configuration, session/cookie helpers and shared server capabilities | `apps/web/src/server/<capability>/` |
| Static labels and locale selection | `apps/web/src/i18n/` |
| Reusable UI primitives and semantic design tokens | `packages/ui` |
| HTTP client and cross-app request/response types | `packages/api-client`, generated from Nest OpenAPI |
| Shared TypeScript build settings | `packages/config` |

`app/` ประกอบหน้าจาก feature และเชื่อม URL เข้ากับตัวจัดการ request ส่วน component ที่ใช้แค่ feature เดียวและ helper ที่ขึ้นกับ Next อยู่ในแอปเจ้าของตามตาราง ตรวจ [SHARED.md](../../SHARED.md) ก่อนเพิ่ม API ใช้ร่วมกัน

ใน `apps/web` ให้ `@/` อ้างถึง `src/` และใช้สำหรับ import ข้ามโฟลเดอร์ ส่วนไฟล์ในโฟลเดอร์เดียวกันใช้ `./` ได้ ใช้ package exports ตามที่แต่ละ package เปิดให้ใช้ จัด React function component หนึ่งตัวต่อไฟล์ รวมถึง component ที่ใช้ภายใน feature เดียว

## 5. UI Package and shadcn Ownership

```text
packages/ui/
├─ components.json
└─ src/
   ├─ components/
   │  ├─ shadcn/           registry primitives and their local adaptations
   │  └─ shared/           project-owned UI compositions
   ├─ styles/
   │  ├─ tokens.css
   │  └─ globals.css
   ├─ icons/
   └─ index.ts
```

- Initialize shadcn with CSS variables enabled
- Use Base UI variant if `TECH-Q01` is confirmed
- Point the shadcn CLI `ui` alias at `components/shadcn`. Keep project-owned reusable tables, cards, navigation controls and motion compositions in `components/shared` when they have a shipped use and a stable, feature-neutral contract.
- Export shared UI through named package subpaths. Keep API requests, URL state and feature labels at the consuming feature.
- Run the shadcn CLI from the shared package, for example `pnpm dlx shadcn@latest add input --cwd packages/ui` from the repo root. Use the installed Base Nova registry source. Use `--dry-run` before replacing an installed component. Split grouped exports into one component per file and apply feature-specific sizing through component props.
- Feature imports package exports; do not duplicate generated shadcn file in App
- `packages/ui` cannot import `apps/*`, API DTO, Prisma or business feature
- Feature-specific component remains in App feature even if built from shared primitives
- Add every real reusable public item to [`SHARED.md`](../../SHARED.md)

## 6. Type and Schema Placement

เริ่มจากโมดูลเจ้าของ HTTP endpoint เช่น `modules/auth/schemas/login.request.schema.ts` และ `login.response.schema.ts` ในโมดูลเดียวกับ `auth.controller.ts` แล้ว derive DTO type จาก Zod schema เดียวกันเมื่อจำเป็น วาง type ที่ใช้เฉพาะกับ service ไว้ใกล้ service และใช้ `domain/` เมื่อมี business types หรือ policies ที่ต้องแยก

| Type/schema | Owner/location | Cross-app rule |
| --- | --- | --- |
| Nest request/response Zod | Module `presentation/http/schemas` | Produces OpenAPI; Next does not import source |
| Domain entity/value/policy | Module `domain` | Never imported by Next/Worker presentation |
| Use-case command/query | Module `application` | Exposed only through owned application interface |
| Prisma-generated type | Module infrastructure | Never crosses repository/API boundary |
| OpenAPI client type | `packages/api-client` | Generated; only general HTTP contract shared with Next |
| Next form Zod | Feature `forms`/`schemas` | UX schema; Nest still validates request |
| UI prop type | colocated with component or `packages/ui` export | Share only with UI public API |
| Environment schema | owning App platform/config | Do not create one union of every App secret |
| Integration event schema | `packages/event-contracts` when real producer/consumer exist | Versioned stable event only |

ถ้าใช้ซ้ำเฉพาะใน Nest หลายโมดูล ให้เก็บใน platform area ที่รับผิดชอบเรื่องนั้น เช่น Problem Details ใน `platform/errors/` การย้ายเข้าที่กลางต้องมีผู้ใช้จริงและความหมายเดียวกัน

ถ้าใช้ทั้ง Next และ Nest เพราะเป็นข้อมูลที่ส่งผ่าน HTTP ให้ Nest schema สร้าง OpenAPI แล้วใช้ type จาก `packages/api-client` ใน Next ส่วน Next form schema และ view model อยู่ใกล้ feature ของ Next หากมีสัญญาที่ใช้ข้าม runtime และไม่มี HTTP เป็นเจ้าของ ให้เลือก package ตามเรื่องเมื่อมีผู้ใช้จริง หลีกเลี่ยง `common`, `packages/types` และ `types.ts` ที่รวมหลายเรื่อง

## 7. Worker Structure

```text
apps/worker/src/
├─ main.ts
├─ platform/
│  ├─ config/
│  ├─ database/
│  └─ observability/
└─ consumers/
   ├─ media-import/
   ├─ search-projection/
   ├─ mail-delivery/
   └─ next-revalidation/
```

- Consumer parses versioned event, calls owned adapter/application boundary and records idempotency
- Worker does not import Prisma repository from another business Module to rewrite state
- Retry/dead-letter/reconciliation behavior is explicit per consumer

## 8. Foundation Build Order

Confirmed by Product Owner as `TECH-Q07` on 2026-12-02:

1. Root pnpm/Turborepo/TypeScript/CI configuration
2. Nest App skeleton and Platform foundation
3. OpenAPI artifact + generator spike + `packages/api-client`
4. `packages/ui` shadcn Base UI + static Semantic Tokens
5. Next App shell, i18n route skeleton and generated-client proof
6. Worker skeleton only when first Outbox consumer is scheduled, not empty architecture theater
7. First complete Identity vertical slice proves patterns before broad scaffolding

## 9. Agent Placement Checklist

Before creating a file ask:

1. Which App/Module/Feature owns this behavior?
2. Is it transport, application, domain, port or infrastructure?
3. Does a real implementation exist or am I creating an empty abstraction?
4. Is there already a reusable item in `SHARED.md` or Code search?
5. Would this import violate Module/App direction?
6. Is this schema authoritative, generated, presentation-only or duplicated accidentally?
7. Does `PROGRESS.md` authorize this task in the current Gate?

If ownership or authorization is unclear, add/consult an Open Item and ask Product Owner before writing Code
