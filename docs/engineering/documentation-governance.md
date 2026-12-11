# Documentation Governance and Update Matrix

เอกสารนี้กำหนดว่าเมื่อเริ่มงาน, จบ Feature, เปลี่ยน Architecture, แก้ Schema หรือปิด Phase ต้องอัปเดตเอกสารใดบ้าง เป้าหมายคือให้คนและ AI Agent Resume ได้โดยไม่สร้าง Markdown ซ้ำหรือปล่อยเอกสารล้าสมัย

## 1. Core Rules

1. Update the owner, not every document: แก้ Canonical Source ที่เป็นเจ้าของเรื่อง แล้วแก้เฉพาะ pointer/evidence ที่เกี่ยวข้อง
2. Documentation changes ship with the code/decision that makes them true; ห้ามติ๊กเสร็จก่อนมี Evidence
3. `PROGRESS.md` owns current execution state, Git owns history; ห้ามสร้าง daily changelog ซ้ำ
4. `PROJECT_STATE.md` เปลี่ยนเฉพาะ material checkpoint, authorization, current objective, gate หรือ blocker สำคัญ
5. Proposed/Pending decision stays in `open-items.md`; เปลี่ยนเป็น Confirmed เมื่อ Product Owner ตอบชัดเจน
6. ADR เขียนเฉพาะ decision ที่ hard to reverse, surprising without context และมี real trade-off ครบทั้งสามข้อ
7. Generated artifacts เช่น OpenAPI client และ schema documentation ต้อง regenerate/check freshness ไม่แก้มือ
8. งานเล็กที่ไม่เปลี่ยน behavior, contract, architecture, reusable API หรือ phase state ไม่ต้องแก้เอกสารทุกไฟล์

## 2. Start / Pause / Finish Protocol

### Before Starting a Bounded Task

- ตรวจ `git status` และ branch
- อ่าน `PROJECT_STATE.md` และ `PROGRESS.md`
- ตรวจ current Phase/Gate ว่าอนุญาตงานนี้
- ตรวจ `open-items.md` ว่ามีคำตอบที่ยัง Pending หรือไม่
- ตรวจ `SHARED.md` และใช้ `rg` ก่อนสร้างของใช้ร่วมกัน
- เปลี่ยน task ใน `PROGRESS.md` เป็น `[-]` พร้อม path/scope และ Resume note

### When Pausing or Interrupted

อัปเดต `PROGRESS.md` ให้ระบุ:

- ทำสำเร็จถึงจุดใด
- ไฟล์ใดถูกแก้
- validation/test ใดผ่านหรือยังไม่รัน
- command หรือ step ถัดไป
- blocker/question ID ถ้ามี

ห้ามใช้คำว่า “กำลังทำ” โดยไม่มีจุด Resume ที่ลงมือทำต่อได้

### When Finishing a Bounded Task

1. แบ่งงานเป็นชุดที่ตรวจแยกได้ตามพฤติกรรมหรือหัวข้อ งานที่แตะ Nest และ Next ให้ปิดชุด Nest พร้อม OpenAPI และ generated client ตามขั้นตอนด้านล่างก่อนเริ่มชุด Next ของ feature เดียวกัน
   - สำหรับชุด Next ที่มีหน้าจอ ให้ทำการเชื่อม API, การโต้ตอบและ UX/UI ของ flow เดียวกันในชุดเดียว ใช้ Prototype ที่อนุมัติเป็นภาพอ้างอิง และทดสอบสถานะสำคัญที่ผู้ใช้จะเจอ
2. รัน Quality Gate ที่เกี่ยวข้องให้ครบก่อนส่งตรวจ รวม typecheck, build และลองเปิด flow ที่ผู้ใช้จะใช้จาก workspace จริง ระบุ path หรือ environment ที่เทสจริง ผลตรวจ และรายการที่ยังติดข้อจำกัด หากใช้สำเนาแยก ให้รายงานผลของสำเนาแยกและตรวจ workspace จริงก่อนระบุว่าพร้อมใช้งานใน editor หากแก้โค้ดหลัง review ให้ทดสอบส่วนที่ได้รับผลกระทบอีกครั้ง
3. ส่งให้ Product Owner ตรวจพร้อม path และวิธีลองที่สั้นที่สุด สำหรับชุด Next ที่มีหน้าจอ ให้ส่งพรีวิวที่ลอง flow ได้จริงพร้อมข้อมูล Demo ที่จำเป็น ระหว่างรอให้บันทึกเป็น `[?]` พร้อม Resume note เมื่อได้รับ feedback ให้แก้และส่งตรวจซ้ำ
4. เมื่อ Product Owner รับงานชุดนั้น ให้อัปเดต `PROGRESS.md` เป็น `[x]` พร้อมผลตรวจ อัปเดต canonical docs ตาม Update Matrix รวมถึง `SHARED.md` และ traceability เมื่อเกี่ยวข้อง
5. ตรวจ diff แล้ว commit code, tests และเอกสารของชุดที่รับแล้วใน checkpoint เดียวกัน

### When a Decision Needs the Product Owner

- อ่านเอกสารเจ้าของเรื่องและคำตอบเดิมก่อน หากยังมีทางเลือกที่เปลี่ยนขอบเขต โครงสร้าง หรือพฤติกรรมที่ผู้ใช้เห็น ให้ถามเป็นข้อและระบุคำตอบที่แนะนำพร้อมผลของแต่ละทางเลือก
- บันทึกคำถามที่ยังค้างใน [Open Items](../planning/open-items.md) เมื่อเป็นการตัดสินใจของโครงการ ใช้ `PROGRESS.md` ระบุจุดที่งานหยุดและส่วนที่เดินต่อได้ ระงับงานส่วนที่ขึ้นกับคำตอบจนกว่าจะได้รับคำยืนยัน
- เมื่อได้คำตอบ ให้บันทึกที่เอกสารเจ้าของเรื่องและอัปเดตจุด Resume ใช้เอกสารนี้เป็นทางเข้าเพื่อค้นคำตอบครั้งต่อไป

## 3. Update Matrix

| Trigger | Required updates | Conditional updates |
| --- | --- | --- |
| เริ่ม Feature/Task | `PROGRESS.md` เป็น `[-]` พร้อม Resume note | `open-items.md` หากมีคำถาม/blocker ใหม่ |
| จบ Feature | `PROGRESS.md` เป็น `[x]` + test/evidence | Feature Requirements/Traceability เมื่อ acceptance/evidence เปลี่ยน; `SHARED.md` เมื่อมี reuse API |
| Feature scope เปลี่ยน | `srs.md` หรือ `docs/product/feature-requirements.md`; `open-items.md` ถ้ายังไม่อนุมัติ | Traceability, prototype brief, roles/permissions, ADR เมื่อเข้าเกณฑ์ |
| จบ Phase | `PROGRESS.md` phase status/evidence; `PROJECT_STATE.md` current gate/objective; `implementation-plan.md` gate status | `open-items.md`, production readiness, guide status ตาม Phase |
| Architecture boundary เปลี่ยน | Canonical architecture/module-boundary document | ADR เมื่อเข้าเกณฑ์; Repository Structure; AGENTS หากเป็น global invariant |
| Tech Stack/library policy เปลี่ยน | `technology-stack.md` | ADR เมื่อ hard-to-reverse; lockfile/manifests; migration note; `SHARED.md` หาก public API เปลี่ยน |
| Folder/type/schema placement rule เปลี่ยน | `repository-structure.md` | `code-quality-and-reuse.md`, `SHARED.md`, AGENTS หาก Agent ทุกงานต้องรู้ |
| Database business model เปลี่ยน | `data-model.md`; Prisma schema/migration เมื่อ implementation เริ่มแล้ว | ADR, SRS/Feature, API contract, migration/runbook, traceability |
| Database convention/migration policy เปลี่ยน | `database-standards.md` | AGENTS หากเป็น global prohibition; ADR เมื่อเข้าเกณฑ์ |
| API request/response/error เปลี่ยน | Nest schema/controller + generated OpenAPI + `packages/api-client` | `api-contract.md` เมื่อ rule/contract family เปลี่ยน; Next mapper/form; contract tests; traceability |
| Role/permission เปลี่ยน | `roles-permissions.md`; Nest authorization tests | SRS, Feature, audit requirements, prototype/content matrix |
| Public SEO behavior เปลี่ยน | `seo-requirements.md` | Next standards/rendering matrix, SRS/Feature, SEO tests, traceability |
| Shared component/function/schema/type เพิ่ม/เปลี่ยน/ลบ | Code/export/tests + `SHARED.md` | Storybook/examples, migration note for consumers |
| Provider/config เพิ่ม | `technology-stack.md` status + typed environment schema/`.env.example` | `open-items.md` จน owner/cost อนุมัติ; operations/deployment docs; ADR เมื่อ lock-in สูง |
| Security/privacy rule เปลี่ยน | Security owner document/ADR + tests | SRS, data governance, roles, API, logging/audit policy |
| Production defect แก้ | Regression test + `PROGRESS.md` task evidence | Requirement/architecture docs เฉพาะเมื่อ behavior ที่ตั้งใจเปลี่ยน ไม่ใช่ทุก bug |
| เปิด/เปลี่ยน reusable UI token/theme | `technology-stack.md` policy + UI token source + `SHARED.md` | Storybook/visual regression evidence, design docs |
| เพิ่มเอกสารใหม่ | `docs/README.md` เมื่อเป็น Canonical/reading-order document | AGENTS เมื่อ Agent ต้องอ่านทุกงาน |

## 4. Feature Completion Checklist

Feature หนึ่งรายการถือว่า Documentation Complete เมื่อ:

- [ ] Requirement/Acceptance Criteria ที่ทำมี ID หรือ link ชัด
- [ ] `PROGRESS.md` มี Evidence และไม่มี `[-]` ค้างโดยไม่มี Resume note
- [ ] Tests ที่ Requirements Traceability ระบุผ่าน
- [ ] API/OpenAPI/client สดเมื่อ contract เปลี่ยน
- [ ] Prisma migration/data model สดเมื่อ schema เปลี่ยน
- [ ] `SHARED.md` สดเมื่อ reusable public API เปลี่ยน
- [ ] Open Item ถูกปิดหรือยังแสดงเป็น Pending อย่างตรงไปตรงมา
- [ ] ไม่มีเอกสารกล่าวว่า “เสร็จ” ขณะที่ code/test ยังไม่ผ่าน

## 5. Phase Completion Checklist

ก่อนเปลี่ยน Phase:

1. ตรวจ Exit Gate ใน `implementation-plan.md`
2. รัน required typecheck/lint/unit/integration/contract/E2E/security checks
3. ตรวจ Requirement Traceability ไม่มี requirement ใน Phase ที่ขาด evidence
4. ส่งสรุปขอบเขต ผลตรวจ และสิ่งที่ยังค้างให้ Product Owner ตรวจรับ Phase รอคำตอบก่อนปิด Gate
5. หลังรับ Phase แล้ว บันทึกผลตรวจและการตรวจรับใน `PROGRESS.md` อัปเดต `PROJECT_STATE.md`, `implementation-plan.md` และ canonical docs ที่ได้รับผลกระทบ
6. ตรวจ `open-items.md` และ `SHARED.md` ให้ตรงกับของจริง แล้ว commit checkpoint และยืนยัน Working Tree สะอาด
7. เริ่ม Phase ถัดไปเมื่อ Gate ปัจจุบันปิดครบและได้รับอนุมัติตามขอบเขต Phase ใหม่

## 6. What Not to Update Automatically

- ไม่แก้ SRS เพราะ implementation detail เปลี่ยน แต่ behavior เดิม
- ไม่สร้าง ADR ให้การเลือก library เล็กที่เปลี่ยนง่าย
- ไม่เพิ่มทุก function/component ลง `SHARED.md`; ลงเฉพาะ public reuse contract
- ไม่คัดลอก Prisma fields ทั้งหมดเข้า Markdown; `schema.prisma` เป็น physical source
- ไม่คัดลอก OpenAPI DTO ลง Next type file ด้วยมือ
- ไม่เขียน Git commit list ลง `PROGRESS.md`
- ไม่แก้หลายเอกสารให้พูดกฎเดียวกันเต็ม ๆ; ใช้ link ไป Canonical owner

## 7. Documentation Review Cadence

- Commit แยกตามหัวข้องานที่ตรวจสอบได้ แต่ละ Phase มีหลาย commits ได้ เก็บ code, tests และเอกสารที่ทำให้ checkpoint นั้นเป็นจริงไว้ด้วยกัน
- Product Owner อนุญาตให้ push ทุก commit ของ `feature/phase-2-property-catalog` ขึ้น `origin` เมื่อปิดงาน branch นี้แล้ว หลังผ่าน quality gates และตรวจรับตามขั้นตอนข้างต้น ให้ push branch นี้และตรวจว่า remote HEAD ตรงกับ local HEAD ไม่ต้องถามอนุญาต push ซ้ำ คำสั่งนี้ไม่ใช่การอนุมัติ merge หรือ deploy

- ทุก bounded task: Progress/Resume accuracy
- ทุก Feature completion: Feature/traceability/API/shared evidence
- ทุก Phase gate: Full checkpoint ตาม Phase Completion Checklist
- ก่อน Staging/Production: operations, security, privacy, backup, deployment และ guide review
- เมื่อ Agent พบ contradiction: หยุดงานที่ได้รับผลกระทบ, ระบุไฟล์ที่ขัดกัน และถาม Product Owner ก่อนเลือกคำตอบ
