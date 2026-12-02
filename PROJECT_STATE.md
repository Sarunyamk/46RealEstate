# 46 Real Estate — Project State

ไฟล์นี้คือจุด Resume สำหรับคนและ AI Agent โดยสรุปสถานะปัจจุบันเท่านั้น Git เป็นเจ้าของประวัติการเปลี่ยนแปลง และเอกสาร Canonical ที่ลิงก์ด้านล่างเป็นเจ้าของรายละเอียด

## Current Gate

- Stage: Pre-production planning
- Current branch: `main`
- Production implementation: ยังไม่ได้รับอนุญาต
- Active objective: รอคำตอบ `PHASE0-Q01`; Engineering Execution Pack ผ่าน final review แล้ว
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
- Technology Stack/Repository Structure ผ่าน final review พร้อมสถานะ Confirmed/Proposed/Deferred; Proposed baseline รอ `PHASE0-Q01`
- Phase map และ Foundation order: monorepo → Nest → OpenAPI client → Next → Identity vertical slice
- Markdown ownership map และ consistency audit ครบทั้ง Repository; Agent entry point คือ `AGENTS.md`

## In Review — Owner Confirmation Required

ค่าแนะนำต่อไปนี้ใช้เพื่อร่างแผน แต่ยังเปลี่ยนได้ก่อนอนุมัติ Phase 0:

1. Delivery strategy: Foundation แล้วส่งมอบแบบ Vertical Slice
2. Git workflow: `main` เป็นฐานที่ผ่าน Gate, งานใช้ `feature/*`, `demo` ใช้นำเสนอ Prototype
3. Environment strategy: สร้าง Dev/Staging หลัง Foundation โดยยังไม่สมัครบริการมีค่าใช้จ่ายหากไม่ได้รับอนุมัติ
4. Repository Structure และ Engineering Execution Pack review เสร็จแล้ว; รอ Product Owner ตอบ `PHASE0-Q01`
5. Technology decisions `TECH-Q01–Q07` ยืนยันครบแล้ว; exact dependency versions ยังคงตรวจและ pin ใน Phase 0

## Explicitly Not Authorized Yet

- สร้าง `apps/web`, `apps/api`, `apps/worker` หรือ Production database schema
- ติดตั้ง Dependency หรือเลือก version จริง
- สมัคร/ซื้อ Domain, Hosting, Database, Email, Map หรือ Provider อื่น
- Deploy Production/Staging ไปบริการภายนอก
- ใส่ข้อมูลบริษัท ลูกค้า Agent หรือ Property จริง

## Next Decision Gate

Final review ครบแล้วใน [Engineering Execution Pack Review](./docs/planning/engineering-execution-pack-review.md) คำถามที่ Product Owner ต้องตอบคือ `PHASE0-Q01` เท่านั้น

เมื่อ Product Owner ตอบ `PHASE0-Q01: A` จึงเปลี่ยน Current Gate เป็น `Phase 0 — Repository Foundation` และอนุญาตเฉพาะ Deliverables ของ Phase 0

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
