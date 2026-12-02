# 46 Real Estate — Progress

ไฟล์นี้เป็น Execution Checklist และ Handoff checkpoint สำหรับงานปัจจุบัน เพื่อให้ Agent กลับมาทำต่อได้หลัง context หาย, network หลุด หรือเปลี่ยน session แผนเต็มอยู่ใน [Implementation Plan](./docs/planning/implementation-plan.md), สถานะย่ออยู่ใน [Project State](./PROJECT_STATE.md) และ Git เป็นเจ้าของประวัติ

## Status Legend

- `[x]` เสร็จและมี Evidence/ไฟล์/commit
- `[-]` กำลังทำ; ต้องมี Resume note
- `[ ]` ยังไม่เริ่ม
- `[?]` รอ Product Owner ตอบ; ห้าม Agent เดา
- `[!]` Blocked; ระบุสาเหตุและสิ่งที่ต้องเปลี่ยน

## Current Workstream

**Engineering Architecture and Technology Confirmation — ก่อน Phase 0**

### Completed

- [x] Product/SRS baseline — [`srs.md`](./srs.md), [`docs/product/`](./docs/product/)
- [x] Domain language — [`GLOSSARY.md`](./GLOSSARY.md)
- [x] System architecture and ADR baseline — [`docs/architecture/system-architecture.md`](./docs/architecture/system-architecture.md), [`docs/adr/`](./docs/adr/)
- [x] Module ownership — [`docs/architecture/module-boundaries.md`](./docs/architecture/module-boundaries.md)
- [x] Cross-stack code/reuse rules — [`docs/engineering/code-quality-and-reuse.md`](./docs/engineering/code-quality-and-reuse.md)
- [x] Database/migration rules — [`docs/engineering/database-standards.md`](./docs/engineering/database-standards.md)
- [x] Confirmed production phase map — [`docs/planning/implementation-plan.md`](./docs/planning/implementation-plan.md)
- [x] Full HTML Prototype baseline — [`prototype/`](./prototype/README.md)
- [x] Project Guide scaffold deferred until pre-production — [`guide/`](./guide/README.md)
- [x] Progress and shared-code handoff protocol — this file and [`SHARED.md`](./SHARED.md)
- [x] Documentation update matrix and feature/phase close protocol — [`documentation-governance.md`](./docs/engineering/documentation-governance.md)
- [x] Phase map and Foundation order confirmed (`TECH-Q07`) — [`implementation-plan.md`](./docs/planning/implementation-plan.md)
- [x] Full Markdown audit and per-file Agent documentation map — [`docs/README.md`](./docs/README.md); 52 files checked for ownership, consistency and local links

### In Progress

- [-] Record current Tech Stack decisions and explanations — [`docs/architecture/technology-stack.md`](./docs/architecture/technology-stack.md)
  - Confirmed: Prisma ORM 7
  - Confirmed: Tailwind CSS + shadcn/ui
  - Confirmed: shadcn/ui Base UI variant; explicitly not Radix
  - Confirmed: Theme Provider + Semantic Color Tokens; no raw palette classes in feature code
  - Confirmed: React Hook Form + Zod for complex forms
  - Pending items are listed by ID in [`open-items.md`](./docs/planning/open-items.md)
- [-] Define production repository/folder structure — [`docs/engineering/repository-structure.md`](./docs/engineering/repository-structure.md)

### Waiting for Product Owner

- [?] Confirm Light/Dark theme scope (`TECH-Q02`)
- [?] Confirm opaque session only and no JWT in MVP (`TECH-Q03`)
- [?] Confirm Docker for local infrastructure (`TECH-Q04`)
- [?] Confirm Typesense remains deferred to Search Phase (`TECH-Q05`)
- [?] Confirm OpenAPI required and Swagger UI limited to Development/Staging (`TECH-Q06`)

### Not Started — Requires Phase 0 Authorization

- [ ] Create pnpm/Turborepo production workspace
- [ ] Create Phase 0 Apps: `apps/api`, `apps/web`; create `apps/worker` with its first real consumer in Phase 3
- [ ] Create `packages/ui`, `packages/api-client`, `packages/config`
- [ ] Install or pin any Production dependency
- [ ] Create Prisma schema/migration
- [ ] Run Docker/local infrastructure
- [ ] Implement Nest/Next foundation source code

## Phase Status

| Phase | Status | Gate evidence |
| --- | --- | --- |
| Pre-production requirements | Complete | SRS/Product docs/ADRs |
| Prototype | Awaiting Product Review | `prototype/` |
| Engineering stack/structure | In review | Tech Stack + Repository Structure + pending `TECH-Q*` |
| Phase 0 — Repository Foundation | Not authorized | Owner approval required |
| Phase 1 — Identity/Access/Audit | Not started | Phase 0 exit required |
| Phase 2+ | Not started | See Implementation Plan |

## Resume Checkpoint

หากเริ่ม session ใหม่ ให้ทำตามลำดับ:

1. Run `git status --short` และ `git log -1 --oneline`
2. อ่าน [`PROJECT_STATE.md`](./PROJECT_STATE.md)
3. อ่านหัวข้อ Current Workstream และ Waiting for Product Owner ในไฟล์นี้
4. อ่านคำถาม `TECH-Q*` ใน [`open-items.md`](./docs/planning/open-items.md)
5. ห้ามเริ่ม Production code จนกว่า Phase 0 จะถูกอนุมัติใน `PROJECT_STATE.md`
6. ก่อนสร้าง shared component/function/schema ให้ตรวจ [`SHARED.md`](./SHARED.md) และค้น Code ด้วย `rg`

## Update Protocol

- อัปเดตทันทีเมื่อเริ่ม/จบ bounded task, พบ blocker, เปลี่ยน Gate หรือรอคำตอบ
- รายการ `[-]` ต้องบอกไฟล์/จุด Resume; ห้ามเขียนเพียง “กำลังทำ”
- เปลี่ยนเป็น `[x]` เมื่อมี Evidence และ validation ผ่านเท่านั้น
- เมื่อ Phase จบ ให้ย่อ checklist เก่าเหลือ Gate evidence แล้วเปิด Current Workstream ใหม่
- ห้ามคัดลอก Git log, รายการ commit รายวัน หรือรายละเอียด Requirement ทั้งชุดมาที่นี่
- Commit การเปลี่ยน Progress พร้อมงานที่ทำให้สถานะเปลี่ยน ไม่สร้าง commit ที่โกหกว่างานเสร็จก่อน Code/Test
