# System Architecture

Module/data ownership และ cross-module dependency ที่อนุญาตอยู่ใน [Module Boundaries](./module-boundaries.md); เอกสารนี้ยังคงเป็นเจ้าของภาพรวม runtime และ deployment topology

## 1. Architectural Style

TypeScript monorepo, modular monolith backend, hybrid Next.js Backend-for-Frontend (BFF), PostgreSQL authoritative store, Typesense disposable search read model and asynchronous Worker/Outbox processing.

```text
Browser
  ├─ HTML/navigation ──> Next.js Server Components ──> NestJS API
  ├─ client mutation ──> Next.js Route Handler/BFF ──> NestJS API
  └─ media ────────────> CDN/Object Storage

NestJS API ──> PostgreSQL
           └─> Transactional Outbox ──> Worker
                                      ├─> Typesense
                                      ├─> Object Storage/Image Processor
                                      ├─> Mail provider
                                      └─> Next.js targeted revalidation
```

## 2. Monorepo Shape

```text
apps/
  web/       Next.js public site + Back Office + thin BFF
  api/       NestJS REST API
  worker/    background consumers/scheduled work
packages/
  api-client/ generated OpenAPI client; never hand-edited
  ui/         design system and reusable presentation primitives
  config/     TypeScript/lint/test/build configuration
  testkit/    stable fixtures/builders only when real consumers exist
```

Use pnpm workspaces and Turborepo unless implementation research finds a blocking incompatibility. Pin exact versions during implementation; do not write unbounded version ranges.

## 3. Next.js Boundary

Next.js owns:

- App Router, Server Components, streaming and route-level rendering strategy
- localized `/th` and `/en` routing
- metadata, canonical, hreflang, robots, sitemap and social previews
- public/admin UI and local interaction state
- thin same-origin BFF endpoints for browser mutations and protected client reads
- session-cookie handling, CSRF/origin checks at the web edge and forwarding identity context
- cache tags and revalidation endpoint

Next.js does not own:

- business validation or final authorization
- Prisma/database access
- Listing workflow or publication rules
- search-index writes
- provider SDK orchestration beyond web-specific adapters

Server Components call NestJS directly through the generated server-only client. They do not call Next Route Handlers because that adds a redundant HTTP hop. Client Components use Next BFF routes; the first-party browser does not call NestJS directly.

## 4. NestJS Boundary

NestJS is a modular monolith organized by business capability:

- Identity and Access
- Property Catalog
- Listings and Publication
- Property Schema
- Content and Portfolio
- Inquiry
- Media
- Search Projection
- Audit
- Import/Export
- Site Configuration

Inside a module:

```text
Controller/Transport
  → Application Service / Use Case
      ├→ Domain policy/entity/value object
      └→ owned Port interface
             ↑
       Infrastructure Adapter
```

Controllers translate HTTP only. Use cases coordinate a business operation and depend on Domain plus owned Ports. Domain imports neither Repository, NestJS, Prisma nor provider SDK. Infrastructure implements Ports and points inward. Cross-module calls use exported application interfaces/events, never another module's repository.

## 5. Replaceable Infrastructure

Owned ports exist where dependency replacement has real value:

- PasswordHasher
- PropertyRepository / ListingRepository / InquiryRepository
- ListingSearch
- ObjectStorage
- ImageProcessor
- MailSender
- MapProvider configuration
- JobQueue
- AnalyticsPublisher when server-side events are needed

Adapters normalize library/provider errors into owned errors. Provider-specific types never cross the adapter boundary. Do not wrap every small library automatically.

## 6. Persistence and Search

- PostgreSQL is authoritative.
- Prisma is used only by NestJS infrastructure repositories.
- Migrations are versioned, reviewed and applied through CI/CD; dynamic property attributes do not require schema migrations.
- Typesense contains public, searchable projections only and can be rebuilt completely.
- A Transactional Outbox records integration events in the same transaction as business changes.
- Worker jobs are retryable and idempotent.

## 7. Media

- Staff supplies Google Drive file/folder links.
- Worker validates and imports source media into managed object storage.
- Image variants and dimensions are generated before publication.
- Public pages use CDN URLs, never Drive hotlinks.
- YouTube iframe is lazy-loaded after explicit user action.

## 8. Map

- UI renderer is provider-agnostic through a web map adapter; initial prototype uses Leaflet.
- Tile source/configuration is environment-owned and cannot be hard-coded into Domain/Application.
- Prototype may use standard OSM tiles under its policy with visible attribution.
- Production must select an approved no-cost/self-hosted source; standard OSM tile service has no SLA and cannot be assumed for heavy traffic.
- Store approximate public coordinates separately from private exact coordinates.

### Location and distance boundary

- Geographic Area, POI, Transit Line/Station and Nearby Place Relation are authoritative PostgreSQL domain data; they are not Dynamic Attributes.
- Typesense projection includes approved POI IDs/categories and approximate distance data needed for public filtering; it remains rebuildable.
- A provider-free DistanceCalculator computes straight-line Approximate Distance from coordinates.
- Optional routed walking distance/time uses a replaceable adapter and must record provider/method/freshness; it cannot silently masquerade as approximate distance.
- Project location/nearby relations feed its Property/Unit projection unless an audited Property override exists.

## 9. Authentication and Authorization

- No public accounts.
- Internal accounts are invitation-only.
- PasswordHasher default adapter uses Argon2id with version-aware verification/rehash.
- Opaque server-side sessions use Secure, HttpOnly, SameSite cookies; no auth token in web storage.
- MFA required for privileged publish/admin capabilities.
- Next guards UX/BFF; NestJS always performs final authorization.
- Capability-based checks derive from role grants.

## 10. Deployment Topology

- Next.js managed runtime/CDN
- NestJS API container
- Worker container
- managed PostgreSQL
- Typesense
- durable queue/session store
- S3-compatible object storage/CDN
- isolated development, staging and production data/secrets

Providers remain pending and require explicit approval, particularly any paid service.

## 11. Cache and Consistency

- Public pages cache by stable tags aligned to entities/collections.
- NestJS publishes events after committed changes.
- Worker updates search/media and requests targeted Next.js revalidation.
- Do not clear the whole site cache for one listing update.
- Public search only includes Published + Available.
- Publish must not be reported successful when required bilingual content/media/schema validation fails.

## 12. Failure Principles

- Save Inquiry before sending acknowledgement/Email.
- A failed notification never deletes business data.
- Search indexing failure is retryable; PostgreSQL remains correct.
- Media import failure blocks publication of required media but does not corrupt Property data.
- Errors expose safe codes/messages and retain correlation IDs; secrets/PII never appear in responses.
