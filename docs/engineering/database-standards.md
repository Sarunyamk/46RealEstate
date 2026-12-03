# PostgreSQL, Prisma and Migration Standards

เอกสารนี้กำหนดกฎ Physical Data Model เมื่อ Production implementation ได้รับอนุญาต [Logical Data Model](../architecture/data-model.md) เป็นเจ้าของความหมายทางธุรกิจ ส่วน `schema.prisma` และ migration ที่ review แล้วจะเป็น Source of Truth ของ schema จริง

## 1. Ownership and Access

- PostgreSQL เป็น authoritative store
- Prisma ใช้เฉพาะ NestJS Infrastructure Repository และ migration tooling
- Next.js, React, Domain, API DTO และ Worker handler ห้าม import Prisma-generated type/client โดยตรง
- Worker ที่ต้องเปลี่ยน business state เรียก owned application command หรือ adapter ของ Module owner; ห้ามเขียน table ข้าม ownership
- Repository หนึ่งตัวอยู่กับ Module owner และ expose operation ตาม domain language ไม่ใช่ generic CRUD
- Production database ห้ามแก้ schema/data ด้วยมือโดยไม่มี reviewed migration/runbook/audit path

## 2. Naming Convention

- Prisma model/type: `PascalCase`
- Prisma field/relation: `camelCase`
- PostgreSQL table/column/index/constraint: `snake_case` ผ่าน explicit mapping
- Primary key ใช้ `id`; foreign key ใช้ `<entity>_id` ใน database และ `<entity>Id` ใน Prisma
- Timestamp ลงท้าย `At`; boolean ขึ้นต้น `is`, `has` หรือคำกริยาที่สื่อความหมาย
- Unique/index/constraint มีชื่อ deterministic เช่น `uq_listing_code`, `idx_listing_publication_status`, `chk_listing_price_nonnegative`
- ห้ามใช้ reserved/generic table names เช่น `user`, `data`, `value` โดยไม่มี domain context

## 3. Identity and Public Codes

- Internal entity ID ใช้ UUID ที่ไม่สื่อ business meaning; implementation เริ่มต้นใช้ UUID v4 เว้นแต่ benchmark/official support พิสูจน์ว่าต้องเปลี่ยน
- Public Listing Code เป็น immutable unique business identifier แยกจาก primary key
- External/import ID มี namespace/source และ unique constraint ที่ตรง idempotency requirement
- ห้าม expose sequential database ID เพื่อใช้ authorization หรือเดาจำนวนข้อมูล
- ID จาก client ต้อง validate shape แต่ existence/permission ตรวจที่ application boundary

## 4. Time and Concurrency

- เก็บเวลาเป็น PostgreSQL `timestamptz` ใน UTC; แปลง timezone เฉพาะ presentation
- ใช้ database/application clock ตาม contract เดียวใน transaction; test ใช้ controllable clock
- ตารางที่เก็บข้อมูลธุรกิจมี `createdAt` ทุกตาราง รวมถึงตารางเชื่อม ตารางที่แก้ข้อมูลในแถวเดิมได้มี `updatedAt` ด้วย เช่น User Grant, Session และ invite/reset token
- ตาราง append-only และตารางเชื่อมที่เพิ่มหรือลบความสัมพันธ์ด้วยการเพิ่มหรือลบแถวใช้ `createdAt` ส่วนเวลาเชิงธุรกิจใช้ field ตามเหตุการณ์ เช่น `occurredAt`, `revokedAt`, `publishedAt` และ `archivedAt`
- วันที่ธุรกิจที่ไม่มีเวลาใช้ date type ไม่แปลงเป็น midnight timestamp
- Operation ที่เสี่ยง lost update ใช้ optimistic concurrency/version หรือ conditional update ที่ตรวจผล
- ห้ามพึ่ง timestamp เพียงอย่างเดียวเป็น idempotency key

## 5. Numeric, Money and Area

- ห้ามใช้ floating-point สำหรับ Money หรือ Canonical Area
- Money เก็บ amount แบบ exact decimal พร้อม currency code; THB เป็นค่าเริ่มต้นแต่ไม่ hard-code ใน generic value
- Canonical Area เก็บ sqm เป็น exact decimal; ไร่–งาน–ตารางวาเป็น display/input conversion จาก canonical value
- ระบุ precision/scale จาก domain range ก่อน migration และมี check constraint สำหรับค่าติดลบ/ศูนย์ตาม semantics
- Application ใช้ decimal-safe representation; ห้ามแปลงเป็น JavaScript `number` หากสูญเสียความแม่นยำ

## 6. Status, Enum and Configurable Values

- Fixed workflow/transaction status ที่ Code ต้อง handle exhaustive ใช้ code-owned enum/check constraint และเปลี่ยนผ่าน migration
- Business-configurable option ใช้ owned table/stable key ไม่ใช้ database enum
- Localized label ไม่เป็น identity; relation/filter/CSV ใช้ stable ID/key
- ห้ามให้ Dynamic Attribute สร้าง permission, executable rule หรือ publication status ใหม่
- Deprecated option/definition ยังคงอ่าน historical record ได้และไม่ถูก reuse key เพื่อความหมายใหม่

## 7. JSON and Dynamic Attributes

JSON ใช้เมื่อ shape ยืดหยุ่นโดยตั้งใจ เช่น validated Dynamic Attribute values, safe provider metadata หรือ immutable audit diff ที่จำกัด ห้ามใช้ JSON เพื่อหลบการออกแบบ relation/core field

กฎ:

- Validate ด้วย Attribute Definition version ก่อน persistence
- Core searchable/workflow/security fields เป็น typed columns/relations
- Index JSON path เฉพาะ query ที่พิสูจน์ด้วย workload
- จำกัด payload depth/size/key และ reject unknown/unapproved values
- Migration/backfill plan ต้องมีเมื่อย้ายข้อมูลจาก JSON เป็น core field หรือกลับกัน
- Search projection รับเฉพาะ definition ที่ filterable/searchable/comparable ได้รับอนุมัติ

## 8. Relations and Constraints

- ใช้ foreign key สำหรับ authoritative relation; ระบุ `onDelete/onUpdate` โดยตั้งใจ ห้ามพึ่ง default โดยไม่ review
- Default deletion คือ restrict/archive สำหรับข้อมูลธุรกิจที่มีประวัติ
- Cascade delete อนุญาตเฉพาะ owned child ที่ไม่มี identity/audit/reference นอก aggregate และต้องมี integration test
- ใช้ unique/check/not-null constraint เสริม invariant ที่ database พิสูจน์ได้
- Partial unique/index ใช้ migration SQL เมื่อ Prisma schema แสดงไม่ได้ และต้องมี comment/test อธิบาย
- Nullable field ต้องหมายถึง state ที่ถูกต้องจริง ไม่ใช้เพราะยังไม่อยากออกแบบ
- Relation ข้าม Module อ้าง ID; write ผ่าน owner boundary แม้อยู่ database เดียวกัน

## 9. Archive and Deletion

- Published Property/Listing ใช้ Archive/Closed lifecycle ห้าม hard-delete
- ไม่เพิ่ม `deletedAt` ให้ทุก table โดยอัตโนมัติ; lifecycle ต้องสื่อ domain state
- Draft/Test ที่ไม่เคย publish ลบถาวรได้เฉพาะตาม permission และไม่มี Inquiry/Audit/dependency
- Audit Event และ evidence ที่กฎหมาย/operations ต้องเก็บเป็น append-only ตาม retention policy
- Media deletion แยก metadata lifecycle จาก object cleanup; cleanup เป็น retryable job หลังตรวจ reference

## 10. Transactions and Outbox

- Multi-write operation ที่ต้องสำเร็จร่วมกันอยู่ database transaction เดียว
- Business state + Audit Event + Outbox Event ที่เกี่ยวข้อง commit แบบ atomic
- ห้ามเรียก email, object storage, Typesense หรือ Next revalidation ภายใน database transaction
- Outbox consumer ใช้ stable event ID, idempotency record/conditional write และ bounded retry
- Transaction scope อยู่ Application Use Case/Unit of Work ที่ชัด ไม่ซ่อนใน generic repository method
- หลีกเลี่ยง transaction ยาวระหว่าง user interaction หรือ external network call

## 11. Index and Query Review

- สร้าง index จาก query/constraint ที่ทราบ ไม่ index ทุก foreign key/field โดยอัตโนมัติ
- Composite index เรียงตาม actual filter/sort/selectivity และมี integration/query-plan evidence สำหรับเส้นทางสำคัญ
- ตรวจ pagination strategy; public large result ห้ามใช้ unbounded query
- Search text/discovery หลักไป Typesense projection; PostgreSQL ยังรองรับ authoritative lookup/admin query
- ตรวจ N+1, selected columns, relation cardinality และ payload limit ที่ Repository boundary
- Migration ที่สร้าง index ใหญ่ใน Production ต้องมี non-blocking/operational plan ตาม provider capability

## 12. Migration Workflow

1. แก้ Logical Model/ADR ก่อนเมื่อความหมายหรือ decision เปลี่ยน
2. แก้ `schema.prisma` และสร้าง migration ด้วย pinned tool version
3. อ่าน generated SQL ทุกบรรทัด; ตั้งชื่อ constraint/index ให้ deterministic
4. เพิ่ม manual SQL เฉพาะเมื่อ schema DSL ไม่พอ พร้อม comment และ integration test
5. Run migration จาก empty database และจาก previous representative schema
6. Run repository/integration/contract tests ด้วย PostgreSQL จริงแบบ disposable
7. Breaking change ใช้ Expand → Migrate/Backfill → Switch → Contract หลาย release เมื่อจำเป็น
8. Backup/restore/rollback หรือ forward-fix plan ต้องชัดก่อน Staging/Production
9. CI ตรวจ migration drift และห้าม application start แล้ว auto-migrate Production แบบไม่ควบคุม

ห้ามแก้ migration ที่ถูก apply ใน shared/Staging/Production; สร้าง corrective migration ใหม่

## 13. Seed, Fixture and Test Data

- Seed development เป็น deterministic, rerunnable และ label ว่า Demo/Test
- Production seed มีเฉพาะ required reference/bootstrap data ที่ review แล้ว ไม่ใส่ invented company/property data
- Test ใช้ builder ที่ explicit ต่อ scenario ไม่ใช้ giant mutable fixture
- Integration test ใช้ isolated disposable database และ apply migrations จริง
- ห้ามใช้ Production dump ใน local/test เว้นแต่มี approved sanitized process
- Reference key ที่ CSV/API พึ่งต้อง stable และ seed/update แบบ idempotent

## 14. Security and Privacy

- Password hash, session/token secret และ MFA recovery data ใช้ purpose-specific protected columns และไม่ถูก select โดย default query
- Private Address, owner contact, Inquiry และ internal notes แยกจาก public read model/projection
- Sensitive export/query มี capability check และ Audit Event
- Encryption/provider features เป็น infrastructure decision; secret key ไม่อยู่ database row/repository
- Log/migration error/fixture ห้ามมี credential, token หรือ production PII
- Row-level security ไม่ใช้แทน NestJS authorization โดยไม่ผ่าน ADR และ threat review

## 15. Schema Review Checklist

- Entity/field นี้มี owner และอยู่ Logical Model หรือไม่?
- เป็น Core Field, configurable definition หรือ projection?
- Type/precision/nullability/default สื่อ valid state จริงหรือไม่?
- Database constraint ใดช่วยยืนยัน invariant ได้?
- Delete/archive behavior และ historical reference เป็นอย่างไร?
- Query/index/pagination ที่ใช้ field นี้คืออะไร?
- Migration จากข้อมูลเดิมและ rollback/forward-fix ทำอย่างไร?
- Public projection มีโอกาสรั่วข้อมูลส่วนตัวหรือไม่?
- Prisma/provider type ถูกกักใน Infrastructure หรือไม่?
- Integration test พิสูจน์ constraint/transaction/concurrency ที่สำคัญหรือยัง?
