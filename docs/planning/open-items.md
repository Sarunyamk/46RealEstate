# Open Items and Pending Business Inputs

สถานะล่าสุด: 2026-12-02

รายการนี้มีไว้กัน Agent เดาหรือสร้างข้อมูลเอง ไม่ใช่รายการที่อนุญาตให้ตัดสินใจแทนเจ้าของโครงการ

## Brand and Company Inputs

- [ ] โลโก้และรูปแบบการใช้งาน
- [ ] สีแบรนด์ฉบับอนุมัติ; ทิศทางปัจจุบันคือ Navy + Gold
- [ ] ฟอนต์ไทยและอังกฤษพร้อมสิทธิ์ใช้งาน
- [ ] ชื่อนิติบุคคล เลขทะเบียน ที่อยู่ เวลาทำการ และข้อมูลติดต่อ
- [ ] LINE Official Account, Email และหมายเลขโทรศัพท์จริง
- [ ] ประวัติ วิสัยทัศน์ บริการ ผลงาน และคำรับรองที่อนุญาตให้เผยแพร่
- [ ] ภาพบริษัทและภาพทรัพย์ที่มีสิทธิ์ใช้งาน

## Deployment Decisions

- [ ] Domain และ DNS owner
- [ ] Hosting/Cloud provider; ห้ามเลือกบริการมีค่าใช้จ่ายโดยไม่ได้รับอนุมัติ
- [ ] PostgreSQL, Typesense, Queue/Session Store และ Object Storage provider
- [ ] Email delivery provider หรือ SMTP account
- [ ] Tile source สำหรับ Production map; Prototype ใช้ Leaflet + OSM ตาม usage policy
- [ ] Analytics account, Search Console และ consent configuration
- [ ] Region ที่จัดเก็บข้อมูลและ Data Processing Agreements

## Legal and Privacy Review

- [ ] Privacy Notice และ lawful basis
- [ ] Cookie categories และ vendor list
- [ ] Retention Matrix
- [ ] Data Subject Request owner
- [ ] Incident/Data Breach procedure
- [ ] Terms of Use และ disclaimer ของข้อมูลประกาศ

## Provisional Operations Targets

- Availability, RPO และ RTO ยังเป็น provisional ตาม [Production Readiness](../operations/production-readiness.md)
- ต้องยืนยันหลัง Private Beta และข้อมูลใช้งานจริง 30–60 วัน

## Engineering Workflow Confirmation

ข้อเสนอเหล่านี้ถูกใช้ร่าง Engineering Execution Pack แต่ Product Owner ยังต้องยืนยันก่อนเริ่ม Phase 0:

- Foundation แล้วพัฒนาแบบ Vertical Slice
- `main` เป็น checked-in baseline, ใช้ short-lived `feature/*` และคง `demo` สำหรับ Prototype
- เตรียม Staging หลัง Repository Foundation โดยห้ามสมัครบริการมีค่าใช้จ่ายก่อนอนุมัติ
- [x] ลำดับ Phase, Foundation-first strategy และ Exit Gate ตาม [Implementation Plan](./implementation-plan.md) — Confirmed 2026-12-02

## Phase Authorization

Engineering Execution Pack ผ่าน final consistency/version review แล้วใน [Final Review](./engineering-execution-pack-review.md) แต่ Production implementation ยังไม่ได้รับอนุญาต

- [?] `PHASE0-Q01` — อนุมัติให้เริ่ม Phase 0 ตาม Baseline, Scope, Out of Scope และ Exit Evidence ที่ review แล้วหรือไม่?
  - **A — อนุมัติ (แนะนำ):** เริ่ม Phase 0 และ pin exact patch versions หลัง compatibility checks
  - **B — ยังไม่อนุมัติ:** คง Pre-production planning และระบุสิ่งที่ต้องแก้

## Technology Decision Register

สถานะที่ยืนยันแล้ว:

- [x] Prisma ORM 7
- [x] Tailwind CSS + shadcn/ui
- [x] Theme Provider + Semantic Color Tokens; Feature code ห้าม raw palette/arbitrary hex
- [x] React Hook Form + Zod สำหรับ Complex Form
- [x] Local Development ไม่ใช้ Docker Compose; Phase 0 ใช้ PostgreSQL ที่ติดตั้งในเครื่อง และ Phase ถัดไปใช้ native process หรือ owned local adapter จนกว่า Product Owner จะอนุมัติให้เปลี่ยน
- [x] Initial visual theme ใช้ Luxury Navy/Gold theme เดียว; exact brand token values ยังรอ Brand Input
- [x] Internal authentication ใช้ Opaque Session + Secure HttpOnly Cookie; ไม่มี JWT ใน MVP
- [x] Typesense อยู่ใน Architecture แต่ติดตั้งเมื่อถึง Phase 5 Search
- [x] OpenAPI เป็น HTTP contract; Swagger UI เปิดเฉพาะ Development/Staging

Decision IDs:

- [x] `TECH-Q01` — ยืนยัน shadcn/ui แบบ Base UI ซึ่งไม่ใช้ Radix — Confirmed 2026-12-02
- [x] `TECH-Q02` — Initial UI ใช้ Luxury Navy/Gold theme เดียวผ่าน Theme Provider/Semantic Tokens; ยังไม่มี user-facing Light/Dark toggle — Confirmed 2026-12-02
- [x] `TECH-Q03` — Opaque revocable server-side session + Secure HttpOnly Cookie; ไม่สร้าง JWT ใน MVP — Confirmed 2026-12-02
- [x] `TECH-Q04` — ไม่ใช้ Docker Compose สำหรับ Local Development; Next/Nest/Worker รันด้วย `pnpm dev`, ใช้ Native PostgreSQL และเลือก native process/local adapter สำหรับ service อื่น — Confirmed 2026-12-02
- [x] `TECH-Q05` — Typesense อยู่ในแผน Search Phase และไม่ติดตั้งใน Repository Foundation — Confirmed 2026-12-02
- [x] `TECH-Q06` — OpenAPI เป็น contract ที่ต้องมี; Swagger UI เปิดเฉพาะ Development/Staging และไม่เปิด Public Production — Confirmed 2026-12-02
- [x] `TECH-Q07` — ลำดับ Foundation: monorepo → Nest foundation → generated OpenAPI client → Next foundation/theme → first Identity vertical slice — Confirmed 2026-12-02

## Future Scope — Not MVP

- CRM และ Lead Pipeline
- Agent commission, revenue, ranking, target หรือ sales countdown
- Public/External Agent accounts และ self-publishing
- Booking, online payment, reservation และ contract management
- Map/draw-boundary search and commute-time routing
- Saved Search alerts and public notification preferences
- External market-price comparison/valuation
- Automated LINE conversation synchronization
- AI translation auto-publish

## Confirmed Prototype Follow-up

- Full interactive HTML prototype หลังเอกสารได้รับการยืนยันร่วมกัน
- ต้องมี Content Ownership Overlay ระบุสิ่งที่แก้ผ่าน Back Office, system-generated และ code-owned
- เก็บ Project Guide prototype ปัจจุบันเป็นโครงตั้งต้น และเลื่อนการเติมรายละเอียดจริงไปช่วงใกล้ Production หลัง Workflow และหน้าจอ Back Office มีความเสถียร เพื่อลดเอกสารล้าสมัยหรือการแก้ซ้ำ

## Prototype Review Decision

- [x] `PROTO-R01` — เลือก A, ดำเนินการ revision และ Product Owner ยืนยันว่า Prototype เพียงพอแล้ว — Confirmed 2026-12-02; known limitations อยู่ใน [`product-review.md`](../prototype/product-review.md)
