# 46 Real Estate — Project State

ไฟล์นี้คือจุด Resume สำหรับคนและ AI Agent โดยสรุปสถานะปัจจุบันเท่านั้น Git เป็นเจ้าของประวัติการเปลี่ยนแปลง และเอกสาร Canonical ที่ลิงก์ด้านล่างเป็นเจ้าของรายละเอียด

## Current Gate

- Stage: Phase 1 — Identity, Access and Audit
- Production implementation: Product Owner อนุมัติ Phase 1 เมื่อ 2026-12-03
- Active objective: ชุดออกคำเชิญและส่งลิงก์ฝั่ง Nest หลัง Product Owner รับขั้นตั้งรหัสผ่านครั้งแรกแล้ว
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

## Outside Phase 1

- Worker, Property/Listing features และบัญชีสำหรับ Public actors
- สมัคร/ซื้อ Domain, Hosting, Database, Email, Map หรือ Provider อื่น
- Deploy Production/Staging ไปบริการภายนอก
- ใส่ข้อมูลบริษัท ลูกค้า Agent หรือ Property จริง

## Next Decision Gate

ส่งชุดออกคำเชิญและส่งลิงก์ฝั่ง Nest ให้ Product Owner ตรวจตาม [Progress](./PROGRESS.md#phase-1-review) ขอบเขตบัญชีอยู่ใน [Roles and Permissions](./docs/product/roles-permissions.md#internal-user-lifecycle)

## Phase 1 Review Order

1. **PasswordHasher และ login session ฝั่ง Nest** ตรวจ hash/rehash, การปฏิเสธบัญชีที่ใช้ไม่ได้ และการเก็บเฉพาะ digest ของ session token
2. **HTTP และ Back Office sign-in** ส่งตรวจ Nest ก่อนโดยครอบคลุม login/logout, session guard, rate limit และ OpenAPI เมื่อรับโค้ด Nest แล้วจึงทำหน้า Next, BFF, HttpOnly cookie, CSRF และทดสอบครบ flow ขอบเขตที่ต้องใช้ MFA คงปิดไว้จนทดสอบ MFA ผ่าน
3. **Invitation และ user lifecycle ฝั่ง Nest** ตรวจขั้นรับคำเชิญ ตามด้วยขั้นออกลิงก์และตัวรับอีเมลทดสอบ แล้วส่งชุดรีเซ็ตรหัสผ่าน ปิด/เปิดบัญชี และเพิกถอน session แยกกัน
4. **Capabilities, MFA และ Audit Event** ตรวจสิทธิ์ Admin/Superadmin/Agent และการป้องกัน endpoint จัดการบัญชีก่อนเปิดให้ใช้งาน
5. **Account lifecycle ฝั่ง Next** เริ่มหลังรับชุด Nest ทำหน้ารับคำเชิญ รีเซ็ตรหัสผ่าน และจัดการบัญชีตาม HTTP contract
6. **ตรวจรับ Phase 1** รันเส้นทางจริงจาก Back Office ถึง Nest/PostgreSQL และส่งคุณตรวจ Gate ก่อน Phase 2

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
