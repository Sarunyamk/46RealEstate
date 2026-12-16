# 46 Real Estate — Project State

ไฟล์นี้คือจุด Resume สำหรับคนและ AI Agent โดยสรุปสถานะปัจจุบันเท่านั้น Git เป็นเจ้าของประวัติการเปลี่ยนแปลง และเอกสาร Canonical ที่ลิงก์ด้านล่างเป็นเจ้าของรายละเอียด

## Current Gate

- Stage: Phase 2 — Property Catalog and Configurable Schema
- Production implementation: Product Owner รับ Phase 1 และอนุมัติ Phase 2 เมื่อ 2026-12-05 (`PHASE1-Q01: A`)
- Active objective: Product Owner รับ Project concurrency schema foundation แล้วเมื่อ 2026-12-16; ปิด checkpoint schema/tests/docs งานถัดไปคือสรุปขอบเขต Nest Project detail/edit และถามพฤติกรรมที่ยังไม่ยืนยัน ก่อนทำ contract และส่งตรวจแยกจาก Next Building lifecycle และ Unit อยู่ถัดไป Phase2 ยังไม่ปิด ดูหลักฐานและ Resume ใน PROGRESS
- Last verified Git state: ใช้ `git log -1 --oneline`; เอกสารนี้ต้องถูก commit พร้อม checkpoint ที่อธิบาย

## Completed Baseline

- SRS, Feature Requirements, Roles/Permissions และ Requirements Traceability
- System Architecture, Logical Data Model, API/BFF rules และ ADRs
- Next.js, NestJS, Testing และ SEO standards
- Full interactive HTML prototype สำหรับ Product Review
- Full Prototype ผ่าน Product Review, revision และ Product Owner อนุมัติว่าเพียงพอแล้ว (`PROTO-R01: A`); known limitations บันทึกใน [`product-review.md`](./docs/prototype/product-review.md)
- Location/POI/Discovery Collection research และ prototype coverage
- Project Guide scaffold; รายละเอียดถูกเลื่อนไปช่วงใกล้ Production
- Engineering Execution Pack ผ่าน final consistency/version review: Implementation Plan, Technology Stack, Repository Structure, Module Boundaries, Code Quality/Reuse, Database Standards และ Quality Gates
- Progress/Handoff protocol และ Shared Reuse Catalog
- Phase 0 workspace, Nest/Next foundation และ OpenAPI client อยู่บน `feature/phase-0-foundation` ดูวิธีรันใน [README](./README.md)
- Phase map และ Foundation order: monorepo → Nest → OpenAPI client → Next → Identity vertical slice
- Markdown ownership map และ consistency audit ครบทั้ง Repository; Agent entry point คือ `AGENTS.md`

## Outside Phase 2

- Worker, การเผยแพร่ Listing, Media, Search และบัญชีสำหรับ Public actors
- สมัคร/ซื้อ Domain, Hosting, Database, Email, Map หรือ Provider อื่น
- Deploy Production/Staging ไปบริการภายนอก
- ใส่ข้อมูลบริษัท ลูกค้า Agent หรือ Property จริง

## Next Decision Gate

Product Owner รับ Attribute Definition lifecycle, User Grant ฝั่ง Nest/Next และ Property Catalog root schema แล้ว CATALOG-Q01/Q02/Q03/Q04 เป็น A ทั้งหมดใน [Open Items](./docs/planning/open-items.md#phase-2--property-catalog-foundation) Nest/Next Catalog create/list/type choices รับแล้ว; Project/Building/Unit และรายละเอียดทรัพย์เพิ่มเป็นชุดย่อยต่อไป ดูหลักฐานและจุด Resume ใน [PROGRESS.md](./PROGRESS.md)

Project decisions ยืนยัน `PROJECT-Q01: B`, `PROJECT-Q02: A`, `PROJECT-Q03: A`: ชื่อบังคับสองภาษา ระบบสร้าง immutable PJ code และ archive โดยเก็บ references เดิม Project schema และ Nest/Next create/list รับแล้ว; Building assignment eligibility รับแล้ว ส่วน Property context API อยู่ที่ gate ด้านล่าง Archive command ยังไม่เริ่ม

Building decisions ยืนยัน `BUILDING-Q01/Q02/Q03: A`: required TH/EN names, server-owned immutable BL code และ archive โดยเก็บ references เดิม Building schema และ Nest/Next create/list พร้อม active-Project eligibility รับแล้ว; Property context อยู่ที่ gate ด้านล่าง ส่วน archive workflow และ Unit association ยังไม่เริ่ม

Property context ยืนยัน `REL-Q01/Q02: A` และบันทึก ADR-0023: อ้าง direct Project หรือ Building อย่างใดอย่างหนึ่ง; กรณี Building อ่าน Project จาก Building เท่านั้น และห้ามเปลี่ยน Project ของ Building เมื่อมี Property อ้าง (รวม archived) Product Owner รับ schema และ Nest create/read/choices พร้อม OpenAPI/client แล้ว Next create/list context UI และข้อมูล Demo ที่สร้างผ่าน UI ในฐานจริงรับเมื่อ 2026-12-15; การแก้บริบททรัพย์เดิมอยู่ใน Nest update gate ด้านล่าง

Draft Property editing ยืนยัน `PROPERTY-EDIT-Q01: A` เมื่อ 2026-12-15: แก้ข้อมูลปัจจุบันรวมประเภททรัพย์และโครงการ/อาคารได้ โดย identity/code/creator/createdAt คงเดิม ชุด schema version counter และ Nest GET/PUT detail/edit พร้อม generated client รับแล้ว Next editor ใช้ shared create/edit form, private BFF, read-only attribution และ manual stale recovery ที่คง draft จนผู้ใช้เลือก ผ่าน build/typecheck/PostgreSQL+HTTP smoke/Chrome360–1440px/native DB และ Product Owner รับเมื่อ 2026-12-15; ปิดเอกสารพร้อม checkpoint ชุด Next แล้ว รายละเอียดและ Demo ตาม [PROGRESS](./PROGRESS.md)

Local preview defaults: API `56531`, Web `56532`, Studio `51212` ใช้ `pnpm preview` และ `pnpm db:studio` จาก root; เปิดใหม่หลัง schema verification แล้ว ดู sessions/Resume ใน PROGRESS และตรวจ ports ก่อนเปิดใหม่เพื่อไม่ให้ process ซ้อน ไม่ใช้ fallback `56530` จาก blocker เก่า Disk-full blocker เดิมแก้แล้วและ Next checkpoint commit สำเร็จ

## Phase 2 Review Order

1. **Property Type และ Property Type Group** ตรวจ schema, migration และข้อจำกัดข้อมูล ก่อนเพิ่ม API ฝั่ง Nest และหน้าจัดการ Next ตามลำดับ
2. **Property Attribute Definition และ User Grant** ตรวจ lifecycle และ versioning พร้อมสิทธิ์ Property Schema ของ Manager ตาม `PHASE1-Q01: A`
3. **Property Catalog** ตรวจ Project, Building, Draft Property, Unit, Core Property Fields และการใช้ค่า attribute ตาม definition ที่ผูกไว้
4. **ตรวจรับ Phase 2** ตรวจสิทธิ์ การคง historical values และ Back Office flow ตาม [Implementation Plan](./docs/planning/implementation-plan.md#phase-2--property-catalog-and-configurable-schema)

แต่ละชุดทดสอบและส่งตรวจรับแยกตาม [Documentation Governance](./docs/engineering/documentation-governance.md#when-finishing-a-bounded-task)

## Resume Reading

1. [Agent Instructions](./AGENTS.md)
2. [Progress and Resume Checkpoint](./PROGRESS.md)
3. [SRS](./srs.md)
4. [Glossary](./GLOSSARY.md)
5. [Documentation Index](./docs/README.md)
6. [Shared and Reusable Catalog](./SHARED.md) ก่อนสร้างของใช้ร่วมกัน
7. เอกสารของ Phase/Module ที่กำลังทำและ ADR ที่อ้างถึง

## Update Rule

อัปเดตไฟล์นี้เมื่อ Phase/Gate เปลี่ยน, Scope ได้รับอนุมัติ, เกิด Blocker ใหม่ หรือผลตรวจสอบสำคัญเปลี่ยน ห้ามเพิ่มบันทึกรายวัน รายชื่อไฟล์ที่แก้ทุกไฟล์ หรือคัดลอก Requirement/Architecture มาไว้ที่นี่
