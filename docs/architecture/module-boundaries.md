# Module Boundaries and Ownership

เอกสารนี้กำหนดว่า Business capability ใดเป็นเจ้าของข้อมูลและกฎใด เพื่อป้องกัน Business Logic ซ้ำ, Repository ข้าม Module และ dependency ที่ย้อนทิศทาง รายละเอียด Entity อยู่ใน [Logical Data Model](./data-model.md) และ HTTP contract อยู่ใน [API Contract Rules](./api-contract.md)

## 1. Boundary Rules

1. Module เจ้าของข้อมูลเป็นผู้เดียวที่เขียนข้อมูลนั้น Module อื่นอ้างด้วย ID หรือเรียก Public Application Interface
2. ห้าม import Repository, Prisma model, database row หรือ Infrastructure Adapter ของ Module อื่น
3. การอ่านข้าม Module ใช้ exported query/application interface หรือ dedicated read model ที่เจ้าของอนุมัติ
4. Cross-module synchronous call ใช้เมื่อผู้เรียกต้องทราบผลทันทีเพื่อรักษา invariant; side effect หลัง commit ใช้ Outbox/Integration Event
5. Event คือ fact ที่เกิดแล้ว ไม่ใช่คำสั่งแอบแฝง และ consumer ต้อง idempotent
6. API DTO ไม่ใช่ Domain Entity และ Generated OpenAPI type ไม่เข้ามาเป็น Domain model
7. Shared package ห้ามเป็นเจ้าของ Business Rule; ownership ต้องกลับไปยัง Module ใด Module หนึ่ง

## 2. Module Ownership

| Module | Owns | Public application surface | Must not own |
| --- | --- | --- | --- |
| Identity and Access | Internal User, Role, Capability, User Grant, Invite, Session | identity context, capability decision, user lifecycle commands | Property permission policy, company content |
| Property Catalog | Project, Building, Property, Unit และ Core Property Fields | create/update/archive/query catalog, resolve hierarchy | Listing price/status, configurable definition lifecycle |
| Property Schema | Property Type/Group, Attribute Definition, Attribute Value validation contract | validate/describe applicable schema, definition lifecycle | authorization, publication workflow, arbitrary executable rules |
| Listings and Publication | Listing, Listing Translation, transaction terms, publication/transaction status, Listing Assignee | draft/preview/publish/unpublish/close/archive/query listing | Property master data, media processing, search storage |
| Location and Discovery | Geographic Area, POI, Transit Line/Station, Nearby Place Relation, Discovery Collection | resolve area/POI, calculate/review nearby relation, collection rules | private address disclosure, Typesense as authority |
| Media | Media Source, Media Asset, Property Media association and processing state | request/import/arrange/approve media, public asset descriptor | Property/Listing publication decision |
| Content and Portfolio | Site Page, Service content, Case Study, Article/Guide, SEO Landing Page content | content lifecycle, localized publishable content queries | Property Listing, arbitrary SEO mechanics/code |
| Inquiry | Inquiry, Inquiry status, privacy acknowledgment and marketing consent evidence | accept/query/change lightweight status | CRM pipeline, booking, deal, commission |
| Import and Export | Import Batch/Row, template version, validation/result report | preview/confirm/query import, permission-aware export orchestration | bypassing owning Module validation/repository |
| Search Projection | public search document shape, projection checkpoint and rebuild state | project/rebuild/reconcile/query public search | authoritative Property/Listing state |
| Audit | immutable Audit Event | append/query authorized audit evidence | operational logging, deciding business permission |
| Site Configuration | approved company contact/display configuration and non-secret site settings | typed configuration query/update | secrets, executable code, database schema changes |

## 3. Write Ownership Examples

### Publish a Listing

`Listings and Publication` owns the use case and coordinates:

1. `Identity and Access` capability decision
2. `Property Catalog` snapshot/reference validity
3. `Property Schema` attribute validation
4. `Media` required cover/processed state
5. `Location and Discovery` public location readiness
6. its own Listing invariant and state transition
7. atomic Listing write + Audit Event + Outbox Event

It does not update Typesense or Next.js cache inside the transaction. Consumers react to the committed Outbox Event.

### Import Property and Listing Rows

`Import and Export` owns batch parsing, preview and row result, but calls the same Catalog/Schema/Listing application commands used by interactive Back Office. It cannot write their tables through Prisma or weaken validation because the input came from CSV.

### Close a Listing

`Listings and Publication` changes Transaction Status. Search Projection removes it from public results after the event; the public Detail query still returns the closed-safe representation and alternatives. Content/Portfolio does not rewrite the Listing into a Case Study automatically.

### Recalculate Nearby Places

`Location and Discovery` reads approved public coordinates through a Catalog query interface, owns the distance method/result/freshness and emits projection change. Catalog does not store free-form `nearBts` flags.

## 4. Allowed Dependency Direction

Inside every NestJS module:

```text
Controller/Transport
  -> Application Use Case
    -> Domain policy/entity/value object
      -> Owned Port
        <- Infrastructure Adapter
```

Across runtime applications:

```text
Browser Client Component -> Next.js BFF -> NestJS Controller
Next.js Server Component ----------------> NestJS Controller
NestJS committed Outbox -> Worker -> Search/Media/Mail/Revalidation adapter
```

Forbidden:

```text
Next.js -> Prisma/PostgreSQL
Controller -> Prisma
Domain -> NestJS/Prisma/provider SDK
Module A -> Module B repository
Worker -> rewrite business state without an owned application command
Search index -> become authoritative write source
```

## 5. Cross-module Contract Rules

- Command/query models use domain language and expose the minimum fields required
- Contracts have an owner and are versioned by compatible change, not copied into `common`
- Use stable IDs and Money/Area/Locale value contracts; never pass mutable ORM objects
- Cross-module error codes are owned and safe; provider/Prisma error classes stop at adapters
- Transactions that require writes across owned tables use an explicit application orchestration and transaction boundary, not nested repository side effects
- Circular module dependency is a design failure to resolve, not a reason to use `forwardRef` by default

## 6. Catalog Reference Read Models

Property Catalog persistence owns bounded read projections of Property Type identity/Thai-English names/archive state and Identity actor/session/role/capability facts and current creator display names for its transaction boundary. These projections never write the owning modules' data or expose Prisma types across modules. Catalog uses the public Identity `roleFromCapabilityContext` application decision, then applies its own eligible-role policy; it does not duplicate ALLOW/DENY rules. Keeping reads on the transaction connection avoids extra pool acquisition while row locks are held. Actor/session and referenced-type locks serialize relevant concurrent changes. Catalog writes only its Property aggregate and the required atomic Audit Event; Property Schema remains the only writer of its types/definitions.

### Property Attribute read projection

The Catalog attribute-read package extends its transaction-local reference projection to Attribute Definition identities, latest applicable metadata, saved-version metadata/options/applicability and its own non-retired Property Attribute Values. This dedicated projection is read-only: Property Schema remains the sole writer of definitions/versions/options/assignments, and its public rule/value validators check the selected metadata and saved values before a response. Prisma/raw-query types remain inside Catalog persistence. Use the existing authorized RepeatableRead boundary so Property version, selected definitions, count and page share one snapshot. This grants Catalog read access to the metadata needed to describe its fields; it does not grant Property Schema editing capability or public disclosure permission.

## 7. Review Questions for Every New Capability

1. Which Module owns the truth and invariant?
2. Is this a synchronous requirement or an after-commit side effect?
3. Does another Module need a command, query, event or only an ID?
4. Is any private/provider/database type crossing the boundary?
5. Would failure leave authoritative data correct and retryable?
6. Is the same rule being reimplemented in Next.js, Worker, CSV or Search?

หากตอบ ownership ไม่ได้ ห้ามสร้าง `shared service` เพื่อหลบการตัดสินใจ ให้หยุดและแก้ Boundary ก่อน
