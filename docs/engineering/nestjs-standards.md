# NestJS Standards

## Responsibilities

NestJS is authoritative for business rules, authorization, workflow, validation, persistence coordination, audit and integration events.

## Module Design

- Organize by business capability, not technical folders across the whole application.
- Each module exports the smallest application interface required by other modules.
- A module never imports another module's repository or infrastructure adapter.
- Cross-module side effects use an explicit application call or domain/integration event.
- Avoid global modules except infrastructure whose lifecycle genuinely requires it.

Nest recommends modules for encapsulating closely related capabilities: https://docs.nestjs.com/modules

## Layer Direction

```text
Controller → Application/Use Case → Domain
                         |
                         └────────→ owned Port
                                        ↑
                               Adapter implementation
```

### Controller

- HTTP-only translation, authentication context and response status.
- No Prisma calls and no business branching.
- Do not use framework response objects unless a streaming/file boundary requires them.

Nest controller responsibility reference: https://docs.nestjs.com/controllers

### Application Service / Use Case

- One business intention per entry point.
- Coordinates authorization policy, repositories, transactions, domain behavior, audit and outbox.
- Accepts owned command/query models.

### Domain

- Framework- and ORM-free rules, entities/value objects/policies.
- Enforces invariants that must hold regardless of transport.
- Imports no Repository/Port whose purpose is database/network/provider access; Application coordinates those dependencies.
- Does not perform network or database calls.

### Repository / Adapter

- Repository interfaces speak domain language.
- Prisma adapters map rows to/from domain/application models.
- No generic base repository exposing arbitrary ORM operations.
- Normalize unique/not-found/concurrency/provider errors into owned errors.

## Prisma and PostgreSQL

- Prisma exists only in infrastructure.
- Register the global `PrismaModule` once in `AppModule`. It exports `PrismaService` for persistence adapters. The service owns the client lifecycle and disconnects on Nest shutdown.
- API/Domain never returns Prisma-generated types.
- Use database foreign keys, unique/check constraints and decimal/time types to reinforce invariants.
- Multi-write business operations and Outbox Event are atomic.
- Review generated migrations; use expand → migrate/backfill → contract for breaking changes.
- Pin Prisma version and follow the commands for that version; do not assume old CLI commands. Current official migration guidance: https://www.prisma.io/docs/orm/migrations/how-migrations-work

## Validation

Validation is layered:

1. Transport shape and payload limits
2. Application permission/preconditions
3. Domain invariants
4. Database constraints
5. Dynamic Attribute Definition validation

Reject unknown/unapproved fields. Never accept an arbitrary JSON object as a trusted dynamic schema/value.

## Bootstrap and HTTP Security

- Declare one static `AppModule` in `apps/api/src/app.module.ts`. List application imports and controllers there. `bootstrap/create-api.ts` creates the app and registers HTTP-wide behavior, and `main.ts` starts the server.
- Register `@nestjs/config` in `platform/config/app-config.module.ts`. The `api-config.ts` namespace validates and normalizes environment values with Zod at startup. Consumers inject `AppConfigService` and read typed settings through its getters. Keep database credentials out of the HTTP settings getter.
- Bootstrap through small configuration functions owned by `bootstrap/`; validate environment before listening.
- Apply security headers and an explicit CORS origin allowlist from typed configuration. Never use reflected arbitrary origins with credentials.
- Register the one Problem Details filter/mapping path and the confirmed Standard Schema validation/serialization path; do not add a global `{ success, data }` response wrapper.
- OpenAPI artifact generation is mandatory; Swagger UI is enabled only in Development/Staging and is not a Public Production surface (`TECH-Q06`).
- Global guards/interceptors exist only when their real Phase/use case exists; do not scaffold JWT, audit or mutation behavior globally in Phase 0.

Official references: https://docs.nestjs.com/security/helmet and https://docs.nestjs.com/security/cors

## Health and Readiness

- Health follows `HealthController → HealthService → HealthRepository → PrismaService`. Health-specific response schemas live next to the controller in `health.schema.ts`.
- Liveness proves the process/event loop can respond and must not fail only because a downstream dependency is unavailable.
- Readiness verifies dependencies required to accept traffic, including PostgreSQL when applicable, with strict timeouts and no secret/config detail.
- Health endpoints return a small owned response, avoid sensitive diagnostics and are excluded from ordinary user authentication while remaining protectable at the network/operations layer.
- Do not couple health semantics to Docker; the same endpoints serve local checks, hosting platforms and monitoring.

Official health-check reference: https://docs.nestjs.com/recipes/terminus

## Dynamic Attributes

- Core fields are code/database-owned.
- Attribute Definitions are business-configurable and versioned/audited.
- Validate type, required, option membership, unit and min/max before persistence.
- Only explicitly filterable/searchable/comparable definitions enter those projections.
- Definition deprecation must not make historical records unreadable.
- Schema configuration cannot create executable code, SQL, permission or workflow rules.

## Publication Use Case

Publish validates at least:

- role/capability
- Property/Unit/Listing relationships
- transaction-specific terms
- bilingual approved translations
- required attributes/options
- cover media and processed variants
- public location and contact fallback
- publication/transaction status compatibility
- SEO-safe slug and redirect rules

On commit, create Audit and Outbox events. Do not update Typesense or Next cache inside the database transaction.

## Authentication and Security

- The PasswordHasher interface owns `hash()` and `verify()`. Verification requests a rehash when a valid stored password uses an older policy. Argon2id is the default adapter.
- Keep the session token adapter in Auth. When account setup or password reset first needs password hashing outside Auth, extract the existing interface, adapter and provider registration to `PasswordHasherModule`. Export the injection token and import the module explicitly in both consumers.
- Opaque revocable session and protected cookie attributes.
- MFA and invitation/reset tokens are single-use, expiry-limited and safely stored.
- Capability authorization on every admin endpoint.
- Apply rate limits by risk class. The current HTTP login limiter is process-local. Instances do not share its counters.
- Secrets come from managed environment/secret store, never repository or CMS.

## Audit

- Audit Event is separate from logs.
- Record actor, action, target, result, timestamp, correlation and safe changes.
- Audit price/status/publication/role/user/schema/import/export/sensitive-data actions.
- Do not place passwords, session tokens or full Inquiry messages in audit payloads.

## Worker and Outbox

- Worker claims durable work idempotently.
- Retries use bounded backoff and dead-letter/manual-review state.
- Consumers tolerate duplicate delivery.
- Search index/media/email/cache failures do not roll back an already committed domain transaction.
- Reconciliation jobs detect stuck/missing projections.

## OpenAPI

- NestJS OpenAPI is canonical and generated as part of CI.
- Decorate/document success and owned error responses.
- CI checks generated client freshness and breaking changes.
- Official Nest OpenAPI integration: https://docs.nestjs.com/openapi/introduction
