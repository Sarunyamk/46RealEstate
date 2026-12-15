# 46 Real Estate Documentation Guide

เอกสารนี้เป็นแผนที่ Markdown ทั้ง Repository สำหรับ Product Owner, Designer, Developer, QA และ Coding Agent โดยบอกว่าไฟล์ใดเป็นเจ้าของเรื่องอะไร ต้องอ่านเมื่อไร และไม่ควรนำไฟล์ใดมาใช้แทน Source of Truth

## Start Here

### Coding/AI Agent

ไฟล์เริ่มต้นคือ [`AGENTS.md`](../AGENTS.md) เสมอ แล้วอ่านตามลำดับ:

1. [`PROJECT_STATE.md`](../PROJECT_STATE.md) — Gate, authorization และ objective ปัจจุบัน
2. [`PROGRESS.md`](../PROGRESS.md) — งานที่กำลังทำ, blocker และจุด Resume
3. [`srs.md`](../srs.md) — ขอบเขต Product ที่ตกลงร่วมกัน
4. [`GLOSSARY.md`](../GLOSSARY.md) — ภาษาของ Domain ที่ต้องใช้ตรงกัน
5. ไฟล์นี้ — เลือก Canonical document ที่เกี่ยวข้องกับ Task
6. [`SHARED.md`](../SHARED.md) ก่อนสร้างของใช้ร่วมกัน
7. [`documentation-governance.md`](./engineering/documentation-governance.md) ก่อนเริ่ม/หยุด/จบ Feature หรือ Phase
8. ADR ที่เอกสาร Canonical อ้างถึง

ไม่ต้องอ่านทุกไฟล์ทุก Task หลังจาก Audit ครั้งแรก ให้เลือกอ่านตาม owner และ Phase แต่ห้ามข้ามห้าไฟล์แรกเมื่อเริ่ม Session ใหม่

### Human Reader

- ต้องการเข้าใจ Product: เริ่ม [`srs.md`](../srs.md) แล้วไป Feature Requirements
- ต้องการรู้ว่าตอนนี้ทำถึงไหน: เริ่ม [`PROJECT_STATE.md`](../PROJECT_STATE.md) แล้วไป `PROGRESS.md`
- ต้องการเริ่มหรือส่งต่องานพัฒนา: เริ่ม [`AGENTS.md`](../AGENTS.md)
- ต้องการดูรายการเอกสารทั้งหมด: ใช้ Catalog ในไฟล์นี้

## Authority and Overlap Rules

เนื้อหาที่คล้ายกันไม่ถือว่าซ้ำเสมอไป หากทำหน้าที่ต่างระดับ:

- `srs.md` สรุปขอบเขตและพฤติกรรมระดับ Product; `feature-requirements.md` ให้ Acceptance Criteria ราย Feature
- ADR บันทึกว่า “ทำไมตัดสินใจ”; Architecture/Engineering documents บอก “กฎปัจจุบันคืออะไร”
- `PROJECT_STATE.md` สรุป Gate; `PROGRESS.md` เก็บ execution checklist; Git เก็บประวัติ
- Prototype/Research อธิบายหรือให้หลักฐาน แต่ห้าม override Requirement/Architecture
- `implementation-plan.md` เป็นเจ้าของ Phase; SRS มีเพียง Delivery Lifecycle ระดับสูง

หากข้อความสองไฟล์กำหนดกฎเดียวกันแต่ให้คำตอบต่างกัน ให้หยุดงานส่วนที่ได้รับผลกระทบ หา owner จาก Catalog นี้ และแก้ Canonical owner ก่อน pointer/summary ห้ามเลือกคำตอบเอง

## Root and Handoff Documents

| File | Owns / ใช้ทำอะไร | Update trigger |
| --- | --- | --- |
| [`README.md`](../README.md) | วิธี install, run และตรวจ Repository Foundation | Local setup, command หรือ prerequisite เปลี่ยน |
| [`AGENTS.md`](../AGENTS.md) | คำสั่งบังคับสำหรับ Agent, ลำดับอ่าน, invariant และ quality gate | เมื่อกฎที่ Agent ทุก Task ต้องรู้เปลี่ยน |
| [`PROJECT_STATE.md`](../PROJECT_STATE.md) | Snapshot ของ current Gate, authorization, objective และ blocker สำคัญ | Material checkpoint, Gate/authorization/blocker เปลี่ยน |
| [`PROGRESS.md`](../PROGRESS.md) | Checklist งานปัจจุบัน, evidence และ resume point | เริ่ม/หยุด/จบ bounded task หรือ blocker เปลี่ยน |
| [`srs.md`](../srs.md) | ขอบเขต Product, actors, high-level behavior และ non-functional requirements | Product scope/behavior ที่ตกลงร่วมกันเปลี่ยน |
| [`GLOSSARY.md`](../GLOSSARY.md) | คำศัพท์ Domain และคำที่ห้ามใช้สลับกัน; ไม่มี implementation detail | ความหมายหรือ canonical term เปลี่ยน |
| [`SHARED.md`](../SHARED.md) | Catalog ของ public reusable contract ที่มี Code จริงหรือ platform contract ที่อนุมัติ | เพิ่ม/ย้าย/ลบ/เปลี่ยน reusable public API |
| [`docs/README.md`](./README.md) | Documentation map, entry point และ ownership ของ Markdown ทุกไฟล์ | เพิ่ม/ลบ/ย้าย Canonical document หรือ owner เปลี่ยน |

## Product Documents

| File | Owns / ใช้ทำอะไร | Update trigger |
| --- | --- | --- |
| [`feature-requirements.md`](./product/feature-requirements.md) | Requirement ID และ Acceptance Criteria ราย Feature | Feature behavior/scope เปลี่ยน |
| [`roles-permissions.md`](./product/roles-permissions.md) | Role, capability defaults, protected boundary และ lifecycle permission | Role/capability policy เปลี่ยน |
| [`requirements-traceability.md`](./product/requirements-traceability.md) | Requirement → surface/data/test evidence | Feature ได้ implementation/test evidence ใหม่ |

## Planning and Execution

| File | Owns / ใช้ทำอะไร | Update trigger |
| --- | --- | --- |
| [`implementation-plan.md`](./planning/implementation-plan.md) | Phase order, In/Out of Scope, entry/exit gate และ Vertical Slice order | Phase scope/order/gate เปลี่ยนหรือ Phase ปิด |
| [`engineering-execution-pack-review.md`](./planning/engineering-execution-pack-review.md) | Final pre-Phase-0 consistency/version review, reviewed scope และ `PHASE0-Q01` | Review evidence/scope เปลี่ยนหรือ Product Owner ตัดสิน Phase 0 |
| [`open-items.md`](./planning/open-items.md) | Business/brand/legal/provider/technology decision ที่ยัง Pending และคำตอบที่ยืนยันแล้ว | พบคำถามใหม่หรือ Product Owner ตอบ |

## Architecture Documents

| File | Owns / ใช้ทำอะไร | Update trigger |
| --- | --- | --- |
| [`system-architecture.md`](./architecture/system-architecture.md) | Runtime topology และขอบเขต Next/Nest/Worker/Infrastructure | Runtime boundary/topology เปลี่ยน |
| [`module-boundaries.md`](./architecture/module-boundaries.md) | Business module ownership, write authority และ dependency direction | Capability owner/cross-module contract เปลี่ยน |
| [`data-model.md`](./architecture/data-model.md) | Logical entities, relationships และ invariants | ความหมายของ business data เปลี่ยน |
| [`api-contract.md`](./architecture/api-contract.md) | REST/OpenAPI/BFF contract family, errors, pagination และ security rules | Contract-wide API policy เปลี่ยน |
| [`technology-stack.md`](./architecture/technology-stack.md) | Technology matrix พร้อม Confirmed/Proposed/Deferred/Generated status | Library/platform policy หรือ status เปลี่ยน |

## Engineering Documents

| File | Owns / ใช้ทำอะไร | Update trigger |
| --- | --- | --- |
| [`repository-structure.md`](./engineering/repository-structure.md) | Folder/file/type/schema placement และ Foundation build order | Placement/import/build-order rule เปลี่ยน |
| [`code-quality-and-reuse.md`](./engineering/code-quality-and-reuse.md) | SSOT, separation, DRY, interface/port และ reuse rules ข้าม Stack | Cross-stack coding rule เปลี่ยน |
| [`database-standards.md`](./engineering/database-standards.md) | PostgreSQL/Prisma physical convention, constraints, transaction และ migration workflow | Database convention/migration policy เปลี่ยน |
| [`nextjs-standards.md`](./engineering/nextjs-standards.md) | Next rendering, routing, data access, SEO, BFF และ UI ownership | Next-specific policy เปลี่ยน |
| [`nestjs-standards.md`](./engineering/nestjs-standards.md) | Nest module/layer, validation, persistence, auth, audit และ OpenAPI rules | Nest-specific policy เปลี่ยน |
| [`testing-strategy.md`](./engineering/testing-strategy.md) | Test layers, critical journeys, security/SEO/performance evidence | Test policy/budget/release evidence เปลี่ยน |
| [`documentation-governance.md`](./engineering/documentation-governance.md) | Trigger → เอกสารที่ต้องอัปเดต และ Feature/Phase close checklist | Documentation workflow/ownership เปลี่ยน |

## Agent skill configuration

| Document | Owns | Read when |
| --- | --- | --- |
| [Issue tracker](./agents/issue-tracker.md) | GitHub Issues and Wayfinder ticket conventions | A skill reads or publishes tickets |
| [Domain docs](./agents/domain.md) | Domain documentation layout and reading rules | A skill explores or records domain concepts |

## Specialist and Delivery Documents

| File | Owns / ใช้ทำอะไร | Update trigger |
| --- | --- | --- |
| [`seo-requirements.md`](./seo/seo-requirements.md) | Indexability, URL, metadata, sitemap, structured data และ SEO monitoring | Public SEO behavior เปลี่ยน |
| [`data-governance.md`](./privacy/data-governance.md) | PDPA behavior, data minimization, consent, retention และ privacy gate | Privacy requirement/legal decision เปลี่ยน |
| [`production-readiness.md`](./operations/production-readiness.md) | Provisional availability, backup, restore, RPO/RTO และ launch follow-up | Operations target/evidence/provider เปลี่ยน |
| [`property-discovery-benchmark.md`](./research/property-discovery-benchmark.md) | Research evidence และที่มาของ Discovery additions/deferment | Benchmark ใหม่เปลี่ยนข้อสรุป; ไม่ใช่ Requirement owner |
| [`prototype-brief.md`](./prototype/prototype-brief.md) | หน้าจอ/flow/state ที่ Prototype ต้องสาธิต | Prototype acceptance/scope เปลี่ยน |
| [`content-control-matrix.md`](./prototype/content-control-matrix.md) | UI region → BO/System/Code/Pending owner และ editor | Editability/source/role ของ UI เปลี่ยน |
| [`product-review.md`](./prototype/product-review.md) | ผลตรวจ Full Prototype, route matrix, must-fix และคำถามอนุมัติ | เมื่อ review ซ้ำ, แก้ revision หรือ Product Owner ตัดสิน Prototype Gate |
| [`prototype/README.md`](../prototype/README.md) | วิธีรันและข้อจำกัดของ Full HTML Demo | วิธีรันหรือข้อจำกัด artifact เปลี่ยน |
| [`guide/README.md`](../guide/README.md) | สถานะ วิธีรัน และข้อจำกัดของ Project Guide prototype | Guide workflow/deployment status เปลี่ยน |

## Architecture Decision Records

ADR เก็บเหตุผลของการตัดสินใจที่เปลี่ยนยาก ไม่ใช่คู่มือ implementation ปัจจุบัน หาก decision เปลี่ยน ให้ทำตาม `domain-modeling` skill: สร้าง ADR ใหม่ที่บอกเหตุผลและทางเลือกเดิม แล้วลบ ADR เก่าโดยให้ Git รักษาประวัติ

| ADR | Decision it explains |
| --- | --- |
| [`0001`](./adr/0001-separate-listings-per-transaction.md) | แยก Listing/URL ต่อ transaction type |
| [`0003`](./adr/0003-import-drive-images-into-managed-storage.md) | Import รูป Drive เข้า managed storage |
| [`0004`](./adr/0004-url-driven-search-and-crawlable-pagination.md) | URL เป็น owner ของ search state และ crawlable pagination |
| [`0005`](./adr/0005-canonical-area-and-transaction-specific-pricing.md) | Canonical area และ transaction-specific pricing |
| [`0006`](./adr/0006-bilingual-publication-and-localized-urls.md) | Bilingual publication และ localized URLs |
| [`0007`](./adr/0007-curated-seo-landing-pages.md) | Index เฉพาะ curated landing pages |
| [`0008`](./adr/0008-governed-seo-controls.md) | Editor คุม SEO content แต่ไม่คุม mechanics |
| [`0009`](./adr/0009-hybrid-nextjs-bff.md) | Hybrid Next.js BFF |
| [`0010`](./adr/0010-replaceable-infrastructure-adapters.md) | Replaceable infrastructure ผ่าน owned ports |
| [`0011`](./adr/0011-versioned-password-hasher-port.md) | Version-aware PasswordHasher port |
| [`0012`](./adr/0012-opaque-server-side-sessions.md) | Opaque revocable sessions |
| [`0013`](./adr/0013-postgres-source-typesense-search-read-model.md) | PostgreSQL authority, Typesense disposable projection |
| [`0014`](./adr/0014-worker-outbox-and-targeted-revalidation.md) | Worker, transactional outbox และ targeted revalidation |
| [`0015`](./adr/0015-provider-neutral-deployment-topology.md) | Provider-neutral deployment topology |
| [`0016`](./adr/0016-separate-audit-trail-from-operational-logs.md) | แยก Audit Event จาก operational telemetry |
| [`0017`](./adr/0017-separate-privacy-notice-from-marketing-consent.md) | แยก Privacy Notice จาก Marketing Consent |
| [`0018`](./adr/0018-property-publishing-not-crm.md) | Back Office เป็น publishing system ไม่ใช่ CRM |
| [`0019`](./adr/0019-hybrid-property-schema.md) | Fixed core + configurable attributes |
| [`0020`](./adr/0020-core-location-poi-and-derived-distance.md) | Location/POI เป็น Core Domain และ distance เป็น derived data |
| [`0021`](./adr/0021-version-guide-with-product.md) | Version Project Guide ร่วมกับ Product |
| [`0022`](./adr/0022-model-brokered-assets-as-properties.md) | Property เป็นทรัพย์ที่รับฝากเดี่ยว; Unit เป็นส่วนย่อยของทรัพย์ใหญ่ที่จัดการ |
| [`0023`](./adr/0023-derive-property-project-through-building.md) | Property ใช้ Project จาก Building โดยไม่เก็บซ้ำ และตรึงบริบท Building เมื่อมี Property อ้าง |
| [`0024`](./adr/0024-retain-versioned-property-attribute-values.md) | ค่าเพิ่มเติมผูก definition version เก็บประวัติและไม่คืนค่าหลังเปลี่ยนประเภทเอง |

เลข ADR ไม่จำเป็นต้องต่อเนื่อง เพราะ ADR ที่ถูกแทนที่หรือตกเกณฑ์อาจถูกลบโดย Git ยังคงเก็บประวัติ

## Documentation Update Rule

ใช้ [Documentation Governance](./engineering/documentation-governance.md) เป็นกฎกลาง สรุปสั้นที่สุดคือ “แก้ owner ไม่ใช่แก้ทุกไฟล์” แล้วอัปเดตเฉพาะ status, pointer และ evidence ที่ได้รับผลกระทบ ห้ามทำให้หลายไฟล์กลายเป็น Source of Truth ของกฎเดียวกัน
