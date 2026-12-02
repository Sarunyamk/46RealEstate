# Production Implementation Plan

สถานะ: Proposed — รอ Product Owner ยืนยันก่อนอนุญาต Phase 0

กลยุทธ์แนะนำ: Foundation ก่อน แล้วส่งมอบแบบ Vertical Slice ที่ผ่าน Database → API → UI → Test ตามขอบเขตของแต่ละ Phase

## 1. Planning Contract

- Phase ถัดไปเริ่มได้เมื่อ Entry Criteria ครบและ Product Owner อนุมัติ Gate
- Agent ทำได้เฉพาะ In Scope ของ Phase ปัจจุบัน ห้ามดึง Future Scope เข้ามาเพราะทำพร้อมกันสะดวก
- ทุก Phase ต้องมีผลลัพธ์ที่ตรวจได้ ไม่จบเพียงสร้างโครง Folder หรือ Interface ที่ยังไม่มีผู้ใช้
- งานข้าม Phase ที่จำเป็นต่อความปลอดภัยหรือความถูกต้องต้องบันทึกเป็น Dependency และขอขยาย Scope ก่อนลงมือ
- Provider ที่มีค่าใช้จ่าย, Production credential และข้อมูลจริงต้องได้รับอนุมัติเฉพาะเรื่อง
- Phase plan อธิบายลำดับและ Gate; Feature Requirements ยังคงเป็นเจ้าของ Acceptance Criteria

## 2. Workflow Proposal — Awaiting Confirmation

- `main`: checked-in state ที่ผ่าน Gate; เป้าหมายระยะยาวคือ Production release line
- `feature/<scope>`: branch อายุสั้นสำหรับงานหนึ่ง Phase slice หรือ bounded change
- `demo`: Full Prototype สำหรับนำเสนอ; ไม่ใช่ Production/Staging
- Merge เมื่อ required tests, documentation และ review ของ change ผ่าน
- ห้ามใช้ long-lived `develop` จนกว่าขนาดทีม/parallel release จะพิสูจน์ว่าจำเป็น
- Dev ใช้ local/disposable services; Staging เริ่มหลัง Phase 0 เมื่อเลือกวิธีที่ไม่ก่อค่าใช้จ่ายโดยไม่ได้รับอนุมัติ

## 3. Universal Definition of Ready

งานพร้อมเริ่มเมื่อ:

- Requirement ID และ Acceptance Criteria ชัดเจน
- คำศัพท์ตรงกับ `GLOSSARY.md`
- Module owner และ Source of Truth ชัดเจน
- API/data/security/privacy impact ถูกระบุ
- Dependency และ migration impact ถูกระบุ
- UI state ที่เกี่ยวข้องมี loading, empty, error, unauthorized และ stale behavior
- Test evidence ที่ต้องสร้างถูกระบุ
- ไม่มี Pending Business Input ที่เปลี่ยนผลลัพธ์หลักของงาน

## 4. Universal Definition of Done

งานเสร็จเมื่อ:

- Acceptance Criteria ผ่านและมี traceability ไปยัง test/evidence
- Typecheck, lint และ test suites ที่เกี่ยวข้องผ่าน
- Boundary, authorization, validation และ private-data tests ผ่าน
- OpenAPI/client/schema/migration artifacts สดและตรวจแล้วเมื่อเกี่ยวข้อง
- Loading/error/empty/accessibility/responsive states ผ่านเมื่อมี UI
- Audit, outbox, idempotency และ observability ครบเมื่อ operation ต้องใช้
- Documentation และ `PROJECT_STATE.md` อัปเดตเฉพาะจุดที่ Source of Truth เปลี่ยน
- ไม่มี placeholder, secret, Demo data หรือ provider-specific type รั่วเข้า Production boundary

## 5. Proposed Phases

### Phase 0 — Repository Foundation

Objective: สร้างฐาน monorepo ที่ build/test/run ซ้ำได้โดยยังไม่มี Business Feature

In Scope:

- ยืนยัน exact supported versions จาก official sources ณ วันเริ่มงาน
- pnpm workspace + Turborepo ตาม Architecture หากไม่มี blocking incompatibility
- `apps/web`, `apps/api`, `apps/worker`, `packages/api-client`, `packages/ui`, `packages/config`
- TypeScript strict, lint/format, unit-test runners และ shared config ที่มีผู้ใช้จริง
- environment schema แยก Web/API/Worker; committed `.env.example` ไม่มี secret
- local disposable PostgreSQL และ test database workflow
- Health/readiness endpoints ที่ไม่เปิด secret
- CI baseline: install with frozen lockfile, typecheck, lint, test, build และ secret scan
- OpenAPI generation pipeline skeleton และ check ว่า generated client ไม่ stale
- Architecture/import-boundary checks เท่าที่ tooling รองรับ

Out of Scope: User authentication, Prisma domain schema, Property API, UI feature และ paid deployment

Exit Gate:

- Fresh clone ทำตาม README แล้ว install/build/test/run ได้
- Apps ไม่ import ข้าม boundary ที่ห้าม
- CI ผ่านจาก lockfile เดียวกัน
- Staging approach และ provider/cost decision ถูกบันทึกก่อน deploy ภายนอก

### Phase 1 — Identity, Access and Audit Foundation

Objective: สร้าง Internal User security boundary ก่อนมี Back Office mutation

In Scope:

- Internal User, Role, Capability, invitation, activation/deactivation
- Opaque server-side session, secure cookie, CSRF/origin protection และ session revocation
- PasswordHasher port + Argon2id adapter พร้อม version-aware rehash
- MFA สำหรับ privileged capability ตาม Requirement
- NestJS authorization policy เป็น final authority; Next.js guard เพื่อ UX/BFF
- Audit Event append/query foundation สำหรับ privileged change
- Login/invite/reset/session/role security tests

Out of Scope: Public account, social login, Agent self-service, Property CRUD

Exit Gate:

- Authorization matrix ที่เกี่ยวข้องผ่าน API integration tests
- Admin แตะ Superadmin ไม่ได้ และ Agent ไม่มี mutation capability
- Session/token/PII ไม่รั่วสู่ log, HTML หรือ client storage

### Phase 2 — Property Catalog and Configurable Schema

Objective: จัดการ Project/Building/Property/Unit และโครงข้อมูลเฉพาะประเภทผ่าน Back Office

In Scope:

- Property Catalog และ Property Schema modules ตาม ownership document
- Core fields, Property Type/Group, Attribute Definition/Value lifecycle
- Back Office create/edit/view/archive สำหรับ Draft Property/Unit
- Type-aware validation, stable attribute keys, definition version/deprecation
- Creator/timestamps/audit และ capability checks
- Database constraints, migrations, fixtures/builders และ API/UI tests

Out of Scope: Public Listing, publish workflow, media processing, search index

Exit Gate:

- Admin/Manager สร้าง Property Type/attribute และ Draft Property ได้ตามสิทธิ์
- Core workflow field สร้าง/ลบผ่าน Dynamic Attribute ไม่ได้
- การเปลี่ยน definition ไม่ทำให้ historical value อ่านไม่ได้

### Phase 3 — Media Import Foundation

Objective: เปลี่ยน Drive source ให้เป็น managed media ที่พร้อมใช้โดยไม่ hotlink ต้นทาง

In Scope:

- Media Source/Asset/Property Media ownership
- Drive link validation และ SSRF/permission/type/size protection
- ObjectStorage/ImageProcessor ports และ local/test adapters
- Worker import, image variants, retry/idempotency และ failure visibility
- Cover/order/alt text TH/EN และ audit

Out of Scope: Production storage provider purchase และ public gallery polish

Exit Gate:

- Import ซ้ำไม่สร้าง asset ซ้ำโดยไม่ตั้งใจ
- Failure ไม่ทำลาย Property data และ required media state ตรวจได้
- Public-ready URL ไม่ชี้ Google Drive โดยตรง

### Phase 4 — Listings and Publication Vertical Slice

Objective: ส่งมอบเส้นทางแรกที่ครบ Back Office → Publish → Public Listing Detail

In Scope:

- Sale/Rental/Transfer Listing แยกตาม Transaction Type
- localized content, transaction terms, publication/transaction status
- Preview, publish, unpublish, archive และ closed-page behavior
- Publication validation รวม permission, schema, media, location, contact และ bilingual content
- Audit + transactional outbox + targeted Next.js revalidation
- Public Listing Detail, Responsible Agent, contact actions และ related fallback ขั้นพื้นฐาน

Out of Scope: Full search, compare, favorites, POI collections และ corporate CMS

Exit Gate:

- Manager ทำ Draft → Preview → Publish ได้และหน้า Public แสดง initial HTML ที่ SEO อ่านได้
- Invalid/unauthorized publish ถูกปฏิเสธโดย NestJS
- Closed Listing คง URL, noindex/follow และแนะนำรายการ Available

### Phase 5 — Search, Location and Property Discovery

Objective: ส่งมอบเส้นทางค้นหาและ discovery ครบตาม MVP

In Scope:

- Typesense projection/rebuild/reconciliation จาก PostgreSQL
- URL-owned search/filter/sort/pagination
- Geographic Area, POI, Transit, Nearby Relation และ Approximate Distance
- Discovery Collection, related listing, Hot Property
- Listing Card, gallery/map/nearby context
- Compare สูงสุดสี่, favorites local และ canonical share
- SEO/noindex behavior สำหรับ arbitrary filters และ curated landing contexts

Out of Scope: Draw-boundary map, routed commute time, saved alerts และ valuation

Exit Gate:

- Search แสดงเฉพาะ Published + Available และ rebuild ได้จาก authoritative store
- URL state/share/language context และ performance baseline ผ่าน
- Private coordinate/address ไม่รั่วสู่ public artifacts

### Phase 6 — Corporate Portfolio, Content and SEO

Objective: ทำ Corporate Portfolio และ Content Hub ที่ธุรกิจแก้ไขได้โดยคุม SEO

In Scope:

- Home, About, Services, Contact, Portfolio/Case Study
- Article, News, Transaction Guide, Area Guide และ approved SEO Landing Page
- Draft/preview/review/publish/schedule/version behavior ตาม Requirement
- Metadata, canonical, hreflang, sitemap, robots และ structured data ที่ระบบควบคุม
- Content ownership and bilingual publication

Out of Scope: AI translation auto-publish และ invented company content

Exit Gate:

- ไม่มี placeholder/invented fact ใน publishable content
- Localized route/metadata/sitemap tests ผ่าน
- Editor ควบคุมได้เฉพาะ SEO field ที่อนุมัติ

### Phase 7 — Inquiry, CSV and Operational Workflows

Objective: ครบ workflow ติดต่อกลับและ bulk operations โดยไม่กลายเป็น CRM

In Scope:

- Unified Inquiry form/inbox, privacy acknowledgment และ marketing consent แยกกัน
- Save-before-notify, spam/rate/payload protection และ central email adapter
- Versioned CSV template, preview, per-row validation, confirm, idempotency และ result report
- Hot/collection operational scheduling ที่ยังขาดจาก slice ก่อนหน้า
- Export permission/audit และ CSV formula-injection protection

Out of Scope: CRM pipeline, agent assignment, commission, booking/payment และ LINE sync

Exit Gate:

- Notification failure ไม่ทำ Inquiry หาย
- CSV invalid row ไม่ถูกบันทึกเงียบและ confirmation ทำซ้ำได้อย่างปลอดภัย
- Sensitive export มี permission และ Audit Event

### Phase 8 — Hardening, Staging and Production Readiness

Objective: ทำให้ระบบพร้อมรับข้อมูลจริงและเปิด Public traffic

In Scope:

- Provider selection/approval, isolated Staging/Production และ secret management
- Full authorization/privacy/security/performance/accessibility/SEO E2E
- Backup, restore test, rollback/forward-fix และ incident ownership
- Monitoring, error tracking, alert, queue/search/media reconciliation
- Load baseline ตาม Testing Strategy
- Real content/data migration rehearsal และ Back Office training
- Project Guide อัปเดตจาก Workflow จริง

Exit Gate:

- Production readiness checklist และ legal/business inputs ได้รับอนุมัติ
- Restore, deployment และ rollback rehearsal ผ่านใน Staging
- Critical/High security defect ไม่มีค้าง
- Product Owner อนุมัติ Go-live แยกจาก code-complete

## 6. Change Control

- การสลับลำดับ Phase ต้องบันทึก dependency และผลต่อ Gate
- Feature ที่ต้องใช้ร่วมกับ Phase ถัดไปอาจทำเป็น thin seam ได้ แต่ห้ามสร้าง speculative framework
- เมื่อ Phase เริ่ม ให้แตกเป็น bounded milestones ใน `PROJECT_STATE.md` หรือ issue tracker; ห้ามคัดลอกทั้งแผนไปสร้าง progress log อีกชุด
- เมื่อ Production behavior เปลี่ยน ให้แก้ Canonical requirement/architecture ก่อน แล้วจึงแก้ Phase evidence และ tests
