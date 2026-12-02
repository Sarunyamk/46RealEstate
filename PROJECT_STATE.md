# 46 Real Estate — Project State

ไฟล์นี้คือจุด Resume สำหรับคนและ AI Agent โดยสรุปสถานะปัจจุบันเท่านั้น Git เป็นเจ้าของประวัติการเปลี่ยนแปลง และเอกสาร Canonical ที่ลิงก์ด้านล่างเป็นเจ้าของรายละเอียด

## Current Gate

- Stage: Pre-production planning
- Current branch: `main`
- Production implementation: ยังไม่ได้รับอนุญาต
- Active objective: ยืนยัน Engineering Execution Pack และลำดับ Phase ก่อนสร้าง Production monorepo
- Last verified Git state: ใช้ `git log -1 --oneline`; เอกสารนี้ต้องถูก commit พร้อม checkpoint ที่อธิบาย

## Completed Baseline

- SRS, Feature Requirements, Roles/Permissions และ Requirements Traceability
- System Architecture, Logical Data Model, API/BFF rules และ ADRs
- Next.js, NestJS, Testing และ SEO standards
- Full interactive HTML prototype สำหรับ Product Review
- Location/POI/Discovery Collection research และ prototype coverage
- Project Guide scaffold; รายละเอียดถูกเลื่อนไปช่วงใกล้ Production
- Engineering Execution Pack ฉบับร่าง: Implementation Plan, Module Boundaries, Code Quality/Reuse และ Database Standards

## In Review — Owner Confirmation Required

ค่าแนะนำต่อไปนี้ใช้เพื่อร่างแผน แต่ยังเปลี่ยนได้ก่อนอนุมัติ Phase 0:

1. Delivery strategy: Foundation แล้วส่งมอบแบบ Vertical Slice
2. Git workflow: `main` เป็นฐานที่ผ่าน Gate, งานใช้ `feature/*`, `demo` ใช้นำเสนอ Prototype
3. Environment strategy: สร้าง Dev/Staging หลัง Foundation โดยยังไม่สมัครบริการมีค่าใช้จ่ายหากไม่ได้รับอนุมัติ
4. Phase order และขนาดของแต่ละ Gate ใน [Implementation Plan](./docs/planning/implementation-plan.md)

## Explicitly Not Authorized Yet

- สร้าง `apps/web`, `apps/api`, `apps/worker` หรือ Production database schema
- ติดตั้ง Dependency หรือเลือก version จริง
- สมัคร/ซื้อ Domain, Hosting, Database, Email, Map หรือ Provider อื่น
- Deploy Production/Staging ไปบริการภายนอก
- ใส่ข้อมูลบริษัท ลูกค้า Agent หรือ Property จริง

## Next Decision Gate

Product Owner และ Agent ต้องร่วมกันทบทวน:

- Tech Stack และ version-selection policy
- Module ownership และกรณี cross-module ที่สำคัญ
- Code quality/reuse rules
- Database/migration rules
- Proposed phases, entry criteria และ exit gate

เมื่อยืนยันแล้วจึงเปลี่ยน Current Gate เป็น `Phase 0 — Repository Foundation` และอนุญาตเฉพาะ Deliverables ของ Phase 0

## Resume Reading

1. [Agent Instructions](./AGENTS.md)
2. [SRS](./srs.md)
3. [Glossary](./GLOSSARY.md)
4. [Documentation Index](./docs/README.md)
5. เอกสารของ Phase/Module ที่กำลังทำและ ADR ที่อ้างถึง

## Update Rule

อัปเดตไฟล์นี้เมื่อ Phase/Gate เปลี่ยน, Scope ได้รับอนุมัติ, เกิด Blocker ใหม่ หรือผลตรวจสอบสำคัญเปลี่ยน ห้ามเพิ่มบันทึกรายวัน รายชื่อไฟล์ที่แก้ทุกไฟล์ หรือคัดลอก Requirement/Architecture มาไว้ที่นี่
