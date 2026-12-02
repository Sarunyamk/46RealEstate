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
- [x] Full Prototype Product Review และ revision — เพิ่ม review states, URL search, responsive fixes, Public/Content routes และ Back Office representative interactions; Product Owner อนุมัติว่าเพียงพอแล้ว (`PROTO-R01: A`) — [`product-review.md`](./docs/prototype/product-review.md)
- [x] Project Guide scaffold deferred until pre-production — [`guide/`](./guide/README.md)
- [x] Progress and shared-code handoff protocol — this file and [`SHARED.md`](./SHARED.md)
- [x] Documentation update matrix and feature/phase close protocol — [`documentation-governance.md`](./docs/engineering/documentation-governance.md)
- [x] Phase map and Foundation order confirmed (`TECH-Q07`) — [`implementation-plan.md`](./docs/planning/implementation-plan.md)
- [x] Full Markdown audit and per-file Agent documentation map — [`docs/README.md`](./docs/README.md); 52 files checked for ownership, consistency and local links
- [x] Reviewed external Next/Nest agent templates and integrated only compatible rules — official-doc verification, contract-first UI, route resilience, explicit cache policy, HTTP security/health and bounded pagination
- [x] Final Engineering Execution Pack review — stack/version baseline, architecture boundaries, Phase 0 scope/out-of-scope, database boundary and quality gates verified; stale Prototype Gate wording corrected — [`engineering-execution-pack-review.md`](./docs/planning/engineering-execution-pack-review.md)
- [x] Record current Tech Stack decisions and explanations — [`technology-stack.md`](./docs/architecture/technology-stack.md); exact patches remain a Phase 0 compatibility task
- [x] Define production repository/folder structure — [`repository-structure.md`](./docs/engineering/repository-structure.md)

### In Progress

- ไม่มีงาน implementation ที่กำลังทำ; รอ `PHASE0-Q01`

### Waiting for Product Owner

- [?] `PHASE0-Q01` — Explicitly authorize Phase 0 ตาม [`engineering-execution-pack-review.md`](./docs/planning/engineering-execution-pack-review.md)

### Not Started — Requires Phase 0 Authorization

- [ ] Create pnpm/Turborepo production workspace
- [ ] Create Phase 0 Apps: `apps/api`, `apps/web`; create `apps/worker` with its first real consumer in Phase 3
- [ ] Create `packages/ui`, `packages/api-client`, `packages/config`
- [ ] Install or pin any Production dependency
- [ ] Set up Prisma 7 connection/lifecycle without Business models; first Business migration belongs to Phase 1
- [ ] Prepare native local PostgreSQL dev/test databases and reset workflow; no Docker Compose in Phase 0
- [ ] Implement Nest/Next foundation source code

## Phase Status

ตารางนี้ใช้ดู Roadmap และสถานะแบบเร็ว รายละเอียด Objective, In/Out of Scope และ Exit Gate ทั้งหมดอยู่ใน [Implementation Plan](./docs/planning/implementation-plan.md)

| Phase | Goal | Status / Next Gate |
| --- | --- | --- |
| Pre-production requirements | Scope, requirements and architecture baseline | Complete — SRS/Product docs/ADRs |
| Prototype | Validate public/back-office UX and content ownership | Complete — Product Owner approved as sufficient |
| Engineering confirmation | Close stack/structure decisions before code | Complete — waiting for `PHASE0-Q01` only |
| Phase 0 — Repository Foundation | Reproducible monorepo, API/Web foundations and quality gates | Not authorized — owner approval required |
| Phase 1 — Identity, Access and Audit | Secure internal users, sessions, capabilities and audit | Not started — requires Phase 0 exit |
| Phase 2 — Property Catalog and Schema | Draft Property/Unit CRUD and configurable attributes | Not started — requires Phase 1 exit |
| Phase 3 — Media Import | Worker imports Drive media into managed storage | Not started — requires Phase 2 exit |
| Phase 4 — Listings and Publication | Draft → Preview → Publish → Public Detail | Not started — requires Phase 3 exit |
| Phase 5 — Search and Discovery | Search, filters, POI, collections, compare and favorites | Not started — requires Phase 4 exit |
| Phase 6 — Portfolio, Content and SEO | Corporate portfolio, CMS and governed SEO | Not started — requires Phase 5 exit |
| Phase 7 — Inquiry, CSV and Operations | Lightweight inquiries and safe bulk workflows | Not started — requires Phase 6 exit |
| Phase 8 — Production Readiness | Staging, security, recovery and go-live evidence | Not started — requires Phase 7 exit |

## Resume Checkpoint

หากเริ่ม session ใหม่ ให้ทำตามลำดับ:

1. Run `git status --short` และ `git log -1 --oneline`
2. อ่าน [`PROJECT_STATE.md`](./PROJECT_STATE.md)
3. อ่านหัวข้อ Current Workstream และ Waiting for Product Owner ในไฟล์นี้
4. อ่านคำถาม `PHASE0-Q01` ใน [`engineering-execution-pack-review.md`](./docs/planning/engineering-execution-pack-review.md)
5. ห้ามเริ่ม Production code จนกว่า Phase 0 จะถูกอนุมัติใน `PROJECT_STATE.md`
6. ก่อนสร้าง shared component/function/schema ให้ตรวจ [`SHARED.md`](./SHARED.md) และค้น Code ด้วย `rg`

## Update Protocol

- อัปเดตทันทีเมื่อเริ่ม/จบ bounded task, พบ blocker, เปลี่ยน Gate หรือรอคำตอบ
- รายการ `[-]` ต้องบอกไฟล์/จุด Resume; ห้ามเขียนเพียง “กำลังทำ”
- เปลี่ยนเป็น `[x]` เมื่อมี Evidence และ validation ผ่านเท่านั้น
- เมื่อ Phase จบ ให้ย่อ checklist เก่าเหลือ Gate evidence แล้วเปิด Current Workstream ใหม่
- ห้ามคัดลอก Git log, รายการ commit รายวัน หรือรายละเอียด Requirement ทั้งชุดมาที่นี่
- Commit การเปลี่ยน Progress พร้อมงานที่ทำให้สถานะเปลี่ยน ไม่สร้าง commit ที่โกหกว่างานเสร็จก่อน Code/Test
