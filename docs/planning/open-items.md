# Open Items and Pending Business Inputs

สถานะล่าสุด: 2026-12-04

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

ตัวเลือกสำหรับประเมินช่วง Staging คือ Vercel (Next) + Render Node Web Service (Nest) + Supabase PostgreSQL จาก Git repository เดียวกัน

- Vercel ใช้ Root Directory `apps/web` และเปิด Include source files outside Root Directory เพื่อ build ด้วย workspace packages ตั้ง `NEST_API_URL` ฝั่ง server ให้ชี้ไปที่ Render [Vercel Monorepos](https://vercel.com/docs/monorepos/monorepo-faq)
- ตรวจใน Staging ว่า build log ของทั้งสอง host ใช้ pnpm เวอร์ชันที่ pin ใน `packageManager` เอกสาร Vercel ระบุว่า Corepack ใช้ค่านี้ ส่วนการตรวจจาก lockfile อัตโนมัติอาจเลือกคนละ major [Vercel Package Managers](https://vercel.com/docs/package-managers)
- Render ใช้ repository root เพื่ออ่าน lockfile และ shared config โดย build ด้วย `pnpm install --frozen-lockfile && pnpm --filter @46/api build` และ start ด้วย `pnpm --filter @46/api start` ตั้ง `API_HOST=0.0.0.0` และให้ `API_PORT` ตรงกับพอร์ตของ service [Render Monorepos](https://render.com/docs/monorepo-support) · [Render Web Services](https://render.com/docs/web-services)
- ใส่ `DATABASE_URL` เฉพาะฝั่ง Nest ใช้ Supabase Session pooler พอร์ต 5432 หาก Render เชื่อมผ่าน IPv4 และทดสอบสิทธิ์ของแอปกับแผนรัน migrations ใน Staging [Supabase Prisma Guide](https://supabase.com/docs/guides/database/prisma)
- ก่อนเลือกแพ็กเกจจริง ให้ตรวจข้อจำกัด Vercel Hobby สำหรับการใช้งานส่วนตัวที่ไม่ใช่เชิงพาณิชย์, cold start ของ Render Free, การพัก Supabase Free และ hosting สำหรับ Worker เมื่อถึง Phase 3 [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Render Free](https://render.com/docs/free) · [Supabase pricing](https://supabase.com/pricing)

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
- [ ] เก็บรายละเอียดการทำ Operational Logger ไว้คุยภายหลังตามที่ Product Owner แจ้ง 2026-12-05 โดยยึดขอบเขตใน [ADR 0016](../adr/0016-separate-audit-trail-from-operational-logs.md)

## Engineering Workflow Confirmation

ข้อเสนอเหล่านี้ถูกใช้ร่าง Engineering Execution Pack แต่ Product Owner ยังต้องยืนยันก่อนเริ่ม Phase 0:

- Foundation แล้วพัฒนาแบบ Vertical Slice
- `main` เป็น checked-in baseline, ใช้ short-lived `feature/*` และคง `demo` สำหรับ Prototype
- เตรียม Staging หลัง Repository Foundation โดยห้ามสมัครบริการมีค่าใช้จ่ายก่อนอนุมัติ
- [x] ลำดับ Phase, Foundation-first strategy และ Exit Gate ตาม [Implementation Plan](./implementation-plan.md) — Confirmed 2026-12-02

## Phase Authorization

- [x] `PHASE0-Q01: A` — Product Owner อนุมัติ Phase 0 และการ pin dependency หลังตรวจ compatibility เมื่อ 2026-12-03 ตาม [Final Review](./engineering-execution-pack-review.md)

## Technology Decision Register

สถานะที่ยืนยันแล้ว:

- [x] Prisma ORM 7
- [x] Tailwind CSS + shadcn/ui
- [x] Static Semantic Color Tokens; Feature code ห้าม raw palette/arbitrary hex
- [x] React Hook Form + Zod สำหรับ Complex Form
- [x] Local Development ไม่ใช้ Docker Compose; Phase 0 ใช้ PostgreSQL ที่ติดตั้งในเครื่อง และ Phase ถัดไปใช้ native process หรือ owned local adapter จนกว่า Product Owner จะอนุมัติให้เปลี่ยน
- [x] ใช้สไตล์ CSS ชุดเดียวสำหรับ UI; exact brand token values ยังรอ Brand Input
- [x] Internal authentication ใช้ Opaque Session + Secure HttpOnly Cookie; ไม่มี JWT ใน MVP
- [x] Typesense อยู่ใน Architecture แต่ติดตั้งเมื่อถึง Phase 5 Search
- [x] OpenAPI เป็น HTTP contract; Swagger UI เปิดเฉพาะ Development/Staging

Decision IDs:

- [x] `TECH-Q01` — ยืนยัน shadcn/ui แบบ Base UI ซึ่งไม่ใช้ Radix — Confirmed 2026-12-02
- [x] `TECH-Q02` — Product Owner ปรับ scope เมื่อ 2026-12-03 ให้ใช้สไตล์ CSS ชุดเดียวและถอด Theme Provider, theme switching และ Light/Dark toggle
- [x] `TECH-Q03` — Opaque revocable server-side session + Secure HttpOnly Cookie; ไม่สร้าง JWT ใน MVP — Confirmed 2026-12-02
- [x] `TECH-Q04` — ไม่ใช้ Docker Compose สำหรับ Local Development; Next/Nest/Worker รันด้วย `pnpm dev`, ใช้ Native PostgreSQL และเลือก native process/local adapter สำหรับ service อื่น — Confirmed 2026-12-02
- [x] `TECH-Q05` — Typesense อยู่ในแผน Search Phase และไม่ติดตั้งใน Repository Foundation — Confirmed 2026-12-02
- [x] `TECH-Q06` — OpenAPI เป็น contract ที่ต้องมี; Swagger UI เปิดเฉพาะ Development/Staging และไม่เปิด Public Production — Confirmed 2026-12-02
- [x] `TECH-Q07` — ลำดับ Foundation: monorepo → Nest foundation → generated OpenAPI client → UI/Next foundation → first Identity vertical slice — Confirmed 2026-12-02

## Phase 1 — Account Lifecycle

- [x] `IDENTITY-Q01: A` — ส่งลิงก์ทางอีเมล ทดสอบด้วย adapter ในเครื่อง เลือกผู้ส่งอีเมลจริงใน Deployment Decisions
- [x] `IDENTITY-Q02: A` — Invitation 24 ชั่วโมง และ Password Reset 30 นาที
- [x] `IDENTITY-Q03: A` — ผู้ใช้ตั้งรหัสผ่านใหม่เอง ขั้นต่ำ 15 ตัวอักษรในทุกบัญชี Back Office
- [x] `ACCOUNT-Q01: A` — Admin ปิดและเปิดบัญชีได้เฉพาะ Manager และ Agent
- [x] `ACCOUNT-Q02: A` — แยกการยกเลิกคำเชิญออกจากการปิดบัญชีที่เคยใช้งาน
- [x] `ACCOUNT-Q03: A` — หลังเปิดบัญชีเดิม ผู้ใช้ล็อกอินใหม่ด้วยรหัสผ่านเดิม
- [x] `INVITE-CANCEL-Q01: A` — ยืนยัน 2026-12-05 ดู [Internal User Lifecycle](../product/roles-permissions.md#internal-user-lifecycle)
- [x] `ACCOUNT-CREATE-Q01: A` — ยืนยัน 2026-12-05 ดู [Internal User Lifecycle](../product/roles-permissions.md#internal-user-lifecycle)

ยืนยันเมื่อ 2026-12-04 รายละเอียดอยู่ใน [Internal User lifecycle](../product/roles-permissions.md#internal-user-lifecycle)

## Phase 1 — Audit Event Visibility

- [x] `AUDIT-Q01: A` — ยืนยัน 2026-12-05 ดู [Audit Event Visibility](../product/roles-permissions.md#audit-event-visibility)

## Phase 1 — Change Account Role

- [x] `ROLE-Q01: A` — ยืนยัน 2026-12-05 ดู [Internal User Lifecycle](../product/roles-permissions.md#internal-user-lifecycle)
- [x] `ROLE-Q02: A` — ยืนยัน 2026-12-05 ดู [Internal User Lifecycle](../product/roles-permissions.md#internal-user-lifecycle)

## Phase 1 — Exit and User Grant

- [x] `GRANT-Q01: A` — Product Owner เลือกระงับ/คืน role default เมื่อ 2026-12-11
  - A (แนะนำ): ระงับสิทธิ์ด้วย DENY และคืนค่าเริ่มต้นของบทบาทโดยลบ override ไม่มีปุ่มสร้าง ALLOW รายบุคคลในรุ่นแรก ค่าเริ่มต้นของ Manager มีสิทธิ์นี้ตาม FR-A03 อยู่แล้ว
  - B: ให้เลือกสามค่า คือใช้ค่าเริ่มต้น/อนุญาตเฉพาะคน (ALLOW)/ระงับ (DENY) รองรับการอนุญาตรายบุคคลแม้ role default ไม่ได้อนุญาต
  - ทั้งสองแบบจำกัดเฉพาะ `property.schema.manage` ของ Manager ตาม PHASE1-Q01: A ไม่เปิดเป็นหน้าจัดการ arbitrary capability หรือสิทธิ์ของ Admin/Superadmin; กฎ ALLOW/DENY ที่ authorization ใช้อยู่เดิมไม่ถูกเปลี่ยนจากคำถามนี้
- [x] `GRANT-Q02: A` — Product Owner เลือกคงเซสชันและมีผลทันทีเมื่อ 2026-12-11
  - A (แนะนำ): ไม่ออกจากระบบ Nest ตรวจสิทธิ์ปัจจุบันทุกคำขออยู่แล้ว จึงระงับ/คืนสิทธิ์นี้ได้หลัง transaction สำเร็จ ส่วนสิทธิ์อื่นไม่เปลี่ยน
  - B: ยกเลิกเซสชันเดิมให้ Manager ต้องเข้าสู่ระบบใหม่เมื่อสิทธิ์นี้เปลี่ยน
  - ต้องทดสอบที่ Nest boundary รวม concurrency กับ schema writes และ Audit; ห้ามอาศัยการซ่อนปุ่มหรือข้อมูลสิทธิ์ที่ client เก็บไว้

- [x] `PHASE1-Q01: A` — Product Owner รับ Phase 1 และอนุมัติเริ่ม Phase 2 เมื่อ 2026-12-05 เปิดใช้หน้าจัดการ User Grant พร้อมสิทธิ์จริงของ Property Schema เพื่อให้ Admin ระงับสิทธิ์จัดการประเภททรัพย์และฟิลด์ของ Manager รายบุคคลได้ตาม [FR-A03](../product/feature-requirements.md#fr-a03-dynamic-property-schema)

## Phase 1 — Back Office Sign-in Scope

- [x] Product Owner ยกเลิก MFA และปิด `MFA-Q01–Q03` เมื่อ 2026-12-04 ข้อกำหนดปัจจุบันอยู่ใน [FR-A01](../product/feature-requirements.md#fr-a01-authentication-and-accounts)

## Phase 1 — Back Office User List

- [x] `USER-LIST-Q01: A` Admin เห็นเฉพาะ Manager และ Agent
- [x] `USER-LIST-Q02: A` รวมบัญชีรอรับคำเชิญในรายชื่อพร้อมสถานะและตัวกรอง

### งานปรับตารางรอบถัดไป

- [x] จัดกลุ่มจำนวนรายการต่อหน้าและปุ่มนำทางให้อยู่กึ่งกลางใต้ตารางจาก `@46/ui/table-pagination` และตรวจบนมือถือ
- [x] เพิ่มคอลัมน์ `ลำดับ` ไว้หน้า `บัญชี` นับต่อจากหน้าก่อนและเริ่มนับใหม่เมื่อเปลี่ยนตัวกรอง
- [x] ทำ Mock ตัวกรองชื่อหรืออีเมล บทบาท สถานะ วันที่สร้าง และวันที่แก้ไขล่าสุด
- [ ] กำหนด query และ API สำหรับตัวกรองรายคอลัมน์จริง โดยใช้ Mock ที่ตรวจแล้วเป็นฐาน
- [x] แสดง **ก่อนหน้า · 1 2 3 4 · ถัดไป** พร้อมตัวเลือกจำนวนรายการต่อหน้า และวาง **หน้า X จาก Y** ใต้ปุ่มเลขหน้าตามที่ Product Owner ระบุ ใช้จำนวนหน้าจาก generated client
- [x] Product Owner รับ `TableSkeleton` ที่ `packages/ui/src/components/shared` ประกอบจาก shadcn `Skeleton` ใช้กับ Property Type และ Attribute Definition loading ลงทะเบียนใน `SHARED.md` แล้ว (Account loading ยังใช้รูปแบบเฉพาะเดิม)

## Phase 2 — Attribute Definition

- [x] `ATTR-Q02: A` — Product Owner ยืนยันคีย์และชนิดข้อมูลคงที่ตั้งแต่สร้าง เมื่อ 2026-12-11
  - A (แนะนำ): คีย์และชนิดข้อมูลแก้ไม่ได้ตั้งแต่สร้าง หากต้องเปลี่ยนจากข้อความเป็นตัวเลข ให้เลิกใช้ฟิลด์เดิมและสร้างฟิลด์ใหม่ ส่วนชื่อ คำแนะนำ ตัวเลือก ข้อกำหนด และประเภททรัพย์ที่ใช้แก้ได้โดยสร้าง snapshot เวอร์ชันใหม่ เก็บประวัติเดิม
  - B: อนุญาตให้เปลี่ยนชนิดข้อมูลเฉพาะฟิลด์ที่ยังไม่มี Attribute Value ใช้งาน เมื่อมีค่าแล้วต้องเลิกใช้และสร้างใหม่ตาม FR-A03/ADR-0019
  - เลือก A เป็นข้อจำกัด UI/API ของรุ่นแรกที่เข้มกว่าเงื่อนไขขั้นต่ำใน ADR-0019 บันทึกกฎปัจจุบันใน FR-A03 แล้ว ไม่มีการแปลงค่าทรัพย์เก่าอัตโนมัติ

- [x] `ATTR-Q01: A` — Product Owner ยืนยันรุ่นแรกตามตัวเลือก A รายละเอียดขอบเขตเป็นเจ้าของโดย [FR-A03](../product/feature-requirements.md#fr-a03-dynamic-property-schema)
  - A (แนะนำ): ข้อความ (สั้น/ยาว), ตัวเลข, ใช่/ไม่ใช่, เลือกหนึ่งค่า, เลือกหลายค่า และวันที่ เช่น รายละเอียดส่วนกลาง, จำนวนลิฟต์, มีสวน, วัสดุปูพื้น, สิ่งอำนวยความสะดวก และวันที่ตรวจสภาพ
  - B: เริ่มเฉพาะข้อความและใช่/ไม่ใช่ก่อน แล้วเพิ่มชนิดอื่นภายหลัง
  - คำตอบนี้กำหนด validation, options และ schema version ของชุดฐานข้อมูลถัดไป ปิด decision gate แล้ว เริ่มชุดฐานข้อมูลก่อน Nest/OpenAPI และ Next
  - การเพิ่มฟิลด์ของผู้ใช้ต้องเป็นข้อมูลเฉพาะทรัพย์ตาม ADR เดิม ไม่เปลี่ยน Core Property Fields, สิทธิ์ หรือ workflow และไม่รวมการอัปโหลด Media

## Phase 2 — Property Catalog Foundation

- [x] `CATALOG-Q01: A` — Confirmed 2026-12-14: การรับฝากห้องคอนโดเดี่ยวกับความหมายของ Property/Unit
  - A (แนะนำ): สิ่งที่รับฝากเดี่ยวเป็น Property ของตัวเอง รวมถึงห้องคอนโด; Unit ใช้แบ่งทรัพย์ใหญ่เป็นส่วนย่อย เช่น อพาร์ตเมนต์หลายห้อง Project/Building เป็นบริบทที่อ้างอิงได้ ไม่ต้องสร้างทรัพย์อาคารที่บริษัทไม่ได้รับฝากก่อนลงห้อง
  - B: ห้องคอนโดเป็น Unit ใต้ Property ที่แทนอาคาร หลายห้องใช้ Property อาคารเดียวกัน
  - ปรับ glossary/logical model/FR-A02 และบันทึก ADR-0022 ให้ห้องที่รับฝากเดี่ยวเป็น Property ก่อน physical schema แล้ว
- [x] `CATALOG-Q02: A` — Confirmed 2026-12-14: ข้อมูลบังคับสำหรับบันทึกฉบับร่างครั้งแรก
  - A (แนะนำ): ชื่อเรียกภายในและประเภททรัพย์ ส่วนพื้นที่ จำนวนห้อง ทำเล และ attribute เติมภายหลังได้ ตรวจความครบก่อนเผยแพร่ตาม workflow ใน Phase Listing; ชื่อภายในไม่ใช่ Listing Translation
  - B: ชื่อ ประเภททรัพย์ พื้นที่ และทำเลต้องครบตั้งแต่บันทึกฉบับร่าง
- [x] `CATALOG-Q03: A` — Confirmed 2026-12-14: ผู้สร้าง immutable unique Property Code
  - A (แนะนำ): ระบบสร้างรหัสไม่ซ้ำ และเก็บรหัสอ้างอิงเดิมเป็นคนละ field สำหรับย้ายข้อมูล/CSV
  - B: เจ้าหน้าที่กรอกรหัสเองและระบบตรวจไม่ให้ซ้ำ
  - ยังไม่ล็อกรูปแบบ prefix/sequence ของรหัสด้วยคำถามนี้

- [x] `CATALOG-Q04: A` — Confirmed 2026-12-14: รูปแบบ business Property Code สำหรับ Nest create workflow
  - A (แนะนำ): `PR-7K9M2X4Q` — prefix PR ตามด้วยอักษร/ตัวเลขสุ่ม 8 ตัว ตัดตัวอ่านสับสน ตรวจ unique ที่ฐานข้อมูลและรองรับ collision แบบ bounded retry ไม่ใช้รหัสนี้แทน authorization
  - B: `PR-000001` — รหัสเลขเรียงลำดับ อนุญาตให้มีเลขข้ามจาก rollback/คำขอที่ยกเลิก
  - Product Owner ยืนยัน A แล้ว ใช้ alphabet 23456789ABCDEFGHJKMNPQRSTUVWXYZ (ไม่ใช้ 0/1/I/L/O) และ retry เมื่อฐานข้อมูลตรวจพบ collision โดยมีขอบเขต Demo fixture เดิมยังไม่ต้องเปลี่ยนรหัสและไม่ใช่รหัสที่ generator สร้าง

## Phase 2 — Project Context Foundation

ยืนยันคำตอบเมื่อ 2026-12-14 และเริ่มเฉพาะ Project schema/constraints ก่อน Nest API และ Next ตามลำดับ; Building และการเชื่อม Property เป็นชุดตรวจแยกภายหลัง Project เป็นข้อมูลบริบทโครงการ ไม่ใช่ทรัพย์ที่บริษัทรับฝากหรือ Listing

- [x] `PROJECT-Q01: B` — Confirmed 2026-12-14 — ชื่อโครงการตอนสร้าง
  - A (แนะนำ): บังคับชื่อไทย ชื่ออังกฤษเติมภายหลังได้; ก่อนเผยแพร่ข้อมูล Public สองภาษาต้องมีชื่อครบตาม publication gate
  - B: บังคับชื่อไทยและอังกฤษตั้งแต่สร้าง
- [x] `PROJECT-Q02: A` — Confirmed 2026-12-14 — รหัสโครงการ
  - A (แนะนำ): ระบบสร้าง immutable unique `PJ-` + 8 ตัวจาก alphabet เดียวกับ Property Code, bounded collision retry และเก็บรหัสไว้แม้ archive
  - B: เจ้าหน้าที่กำหนดรหัสเอง โดยต้องไม่ซ้ำและแก้ย้อนหลังไม่ได้
- [x] `PROJECT-Q03: A` — Confirmed 2026-12-14 — เลิกใช้โครงการที่มีทรัพย์อ้างอิงแล้ว
  - A (แนะนำ): archive ได้ เก็บโครงการและความสัมพันธ์เดิมให้อ่านได้ แต่ห้ามเลือกผูกใหม่; ไม่เปลี่ยนสถานะของทรัพย์หรือ Listing โดยอัตโนมัติ
  - B: ห้าม archive จนไม่มีทรัพย์อ้างอิง

### Project detail/edit behavior

- [x] `PROJECT-EDIT-Q01: A` — Confirmed 2026-12-16: Thai/English names can be edited even when Building/Property records reference the Project. Preserve code/identity and every child relationship, lifecycle, timestamp and version; dependent reads resolve the current central names.
- [x] `PROJECT-EDIT-Q02: A` — Confirmed 2026-12-16: Authorized detail reads include archived Projects as read-only with archive status. Archived Projects cannot be edited or newly assigned. Existing list/choice eligibility remains unchanged.

## Phase 2 — Building Context Foundation

Next Project list/create รับแล้ว (`0ede507`) ชุดถัดไปเตรียม Building root schema ก่อน Nest API/Next ตามลำดับ Building เป็นบริบทอาคาร ไม่จำเป็นต้องเป็น Property ที่บริษัทรับฝาก ตาม logical model สามารถมี optional Project หรือเป็น standalone ได้ ขอบเขตเสนอเริ่มจาก identity/code/names/optional project/creator/timestamps/archive; building facts/location และ Property association แยกเป็นชุดตรวจภายหลัง Product Owner ยืนยัน A ทั้งสามข้อแล้ว เริ่ม schema foundation ตามคำตอบด้านล่าง

- [x] `BUILDING-Q01: A` — Confirmed 2026-12-14 — ชื่ออาคารตอนสร้าง
  - A (แนะนำ): บังคับชื่อไทยและอังกฤษ เช่น “อาคาร A” / “Building A” เพื่อสอดคล้องกับ Project และ Public สองภาษา
  - B: บังคับเฉพาะชื่อไทย อังกฤษเติมภายหลัง
- [x] `BUILDING-Q02: A` — Confirmed 2026-12-14 — รหัสอาคาร
  - A (แนะนำ): ระบบสร้าง immutable unique `BL-` + 8 ตัวจาก alphabet เดียวกับ PR/PJ, bounded collision retry และเก็บรหัสไว้หลัง archive
  - B: เจ้าหน้าที่กรอกรหัสเอง โดยต้องไม่ซ้ำและแก้ย้อนหลังไม่ได้
- [x] `BUILDING-Q03: A` — Confirmed 2026-12-14 — เลิกใช้อาคารที่มีทรัพย์อ้างอิง
  - A (แนะนำ): archive ได้ คงความสัมพันธ์เดิมให้อ่านได้ แต่ห้ามเลือกผูกใหม่ ไม่เปลี่ยนสถานะ Property/Listing โดยอัตโนมัติ
  - B: ห้าม archive จนไม่มีทรัพย์อ้างอิง

## Phase 2 — Property Context Associations

Next Building รับแล้ว (`b771c45`) เตรียม bounded schema package เชื่อม Property กับ optional Project/Building ตาม logical hierarchy เดิม รองรับ standalone Property, Project-only context และ Building context ไม่รวม Core room facts, location, Unit หรือ Listing ในชุดนี้ Product Owner ยืนยัน A ทั้งสองข้อแล้ว ใช้กติกาต่อไปนี้ก่อนเริ่ม physical schema/flows

- [x] `REL-Q01: A` — Confirmed 2026-12-14 — เมื่อเลือก Building ที่อยู่ใน Project ให้ผู้ใช้กำหนดโครงการอย่างไร
  - A (แนะนำ): ใช้ Project ของ Building อัตโนมัติ และไม่ให้ Property เลือก Project อีกอันแยก เช่น เลือกอาคาร A ของโครงการ X แล้ว Property อยู่ใน X ทันที
  - B: ให้เลือก Project ก่อน แล้วเลือกได้เฉพาะ Building ที่ตรงกับ Project นั้น โดยระบบปฏิเสธคู่ที่ไม่ตรง
  - ทั้งสองทางต้องมี Project source of truth เดียวและไม่ยอมให้ความสัมพันธ์ขัดกัน แนวทาง physical ที่เสนอตามกฎ SSOT คืออ้าง Building แล้ว derive Project; direct Project reference ใช้เฉพาะ Property ที่ไม่ผูก Building การตั้งชื่อ physical fields/constraints ให้สรุปหลังตอบคำถาม ไม่เก็บ redundant Project ID โดยไม่มีเหตุผล/ADR
- [x] `REL-Q02: A` — Confirmed 2026-12-14 — เปลี่ยน Project ของ Building หลังมี Property อ้างแล้วได้หรือไม่
  - A (แนะนำสำหรับ MVP): ไม่อนุญาตเมื่อมี Property อ้าง (รวม archived references) เพื่อไม่ให้ Property/ข้อมูลอ้างอิงเดิมย้ายโครงการตามโดยไม่ตั้งใจ การแก้ข้อมูลต้องผ่าน workflow แยกที่ตรวจสอบได้
  - B: อนุญาตให้ย้าย Building และให้ Property ที่อ้างอ่าน Project ใหม่ตามกัน ต้องมีการแจ้งผลกระทบ การตรวจสิทธิ์และ Audit ก่อนดำเนินการ
  - การห้ามผูกใหม่กับ archived Project/Building และการคง reference เดิมยืนยันแล้วจาก PROJECT-Q03/BUILDING-Q03 ไม่ถามซ้ำ; active parent eligibility ต้องครอบคลุมการอ้าง Project ผ่าน Building ด้วย

## Phase 2 — Draft Property Editing

- [x] `PROPERTY-EDIT-Q01: A` — Confirmed 2026-12-15 — แก้ข้อมูลปัจจุบันของทรัพย์ฉบับร่างได้ทั้งหมด: ชื่อเรียกภายใน ประเภททรัพย์ พื้นที่ รหัสอ้างอิงเดิม และโครงการ/อาคาร รหัสทรัพย์ ผู้สร้าง และเวลาสร้างคงเดิม
  - B ที่ไม่ได้เลือก: เริ่มเฉพาะชื่อเรียกภายใน พื้นที่ และรหัสอ้างอิงเดิม
  - ยังคงกติกา REL-Q01/Q02 และ archive-reference เดิม; ไม่ใช่การอนุมัติย้าย Project ของ Building ที่มี Property อ้าง หรือเพิ่ม Listing/publication/media/location fields
  - แบ่งงาน schema concurrency foundation → Nest read/update + OpenAPI/client → Product Owner ตรวจรับ → Next editor + UX/UI → ตรวจรับ/commit ตาม governance ใช้ optimistic concurrency ตาม database standards; รายละเอียด transport เป็นของ Nest package ไม่ใช่ timestamp เป็น idempotency key

## Phase 2 — Property Room and Floor Facts

Next Draft Property editor รับแล้วเมื่อ 2026-12-15 (`dbb3192`) Product Owner ยืนยัน A ทั้งคู่จากคำถามรวมเมื่อ 2026-12-15 เริ่ม room/floor facts โดยแยก schema → Nest/OpenAPI → Next พร้อม review ตาม governance ไม่รวมราคา/Listing, ทำเล, Media, Unit, จำนวนชั้นทั้งหมดของบ้านหรืออาคาร และพื้นที่ที่ดินแยกประเภทในชุดนี้

- [x] `FACT-Q01: A` — Confirmed 2026-12-15: จำนวนห้องนอนและห้องน้ำเป็น fixed Core Property Fields แบบไม่บังคับ
  - A (แนะนำ): optional nonnegative integer; bedrooms=0 คือ Studio/ไม่มีห้องนอนแยก, bathrooms=0 คือไม่มีห้องน้ำ ส่วน null คือยังไม่ทราบ ไม่แทน null ด้วย0 และไม่บังคับตอนสร้าง Draft
  - B: Product Owner ระบุ field set/semantics ที่ต้องการเปลี่ยน
  - เมื่อรับแล้วตรวจ existing Attribute Definitions/reserved keys ก่อนกำหนด physical fields เพื่อไม่ให้ Core กับ configurable data มีแหล่งจริงซ้ำ
- [x] `FACT-Q02: A` — Confirmed 2026-12-15: ชั้นที่ตั้งทรัพย์
  - A (แนะนำ): optional short display text เช่น 12, 12A, G, M, B1 รองรับชื่อชั้นจริง ไม่ตีความเป็น numeric range และไม่ใช่จำนวนชั้นทั้งหมดของบ้าน/อาคาร
  - B: รับเฉพาะจำนวนเต็มและกำหนด basement/ground convention ก่อน implementation
  - แยกจาก private unit identifier และไม่เผยเป็น Public อัตโนมัติ การเผยแพร่/ค้นหายังเป็นของ Phase ที่เกี่ยวข้อง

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

## Phase 2 — Property Attribute Value foundation

Next Draft Property archive accepted in checkpoint `31b407f`. Proposed next bounded package: Property Attribute Value storage and database tests for existing Property subjects, then separately reviewed Nest/OpenAPI and Next packages. Unit remains a later package; do not introduce a generic polymorphic subject without an approved Unit model. Physical storage must preserve definition-version identity and historical readability under the existing data-model requirements.

- [x] `VALUE-Q01: A` — Confirmed 2026-12-15: When a definition changes labels/options/validation, keep stored values tied to their saved definition version. Adoption of a newer version requires explicit validation/review; no silent migration or erasure.
  - A (recommended): Keep each stored value tied to the definition version used when saved. Do not silently migrate or erase values. Moving to a newer definition version is an explicit later action with validation and review.
  - B: Move existing values to the latest definition automatically; incompatible values need an approved migration/failure policy before implementation.
- [x] `VALUE-Q02: A` — Confirmed 2026-12-15: When changing a Property Type, retain non-applicable values as history, exclude them from current fields/future public projections, and require explicit review before reuse if the type changes back.
  - A (recommended): Retain them as historical values, omit them from the current applicable fields and future public projections, and do not automatically restore them if the type changes back; explicit review is required before reuse.
  - B: Reject the type change until the operator explicitly resolves/removes the incompatible values, with retained audit/history semantics to be defined.

The answers authorize the bounded storage foundation and its tests. Nest value editing/type-change reconciliation and Next UI follow as separately reviewed packages; storage alone does not expose a value-writing endpoint.

### Nest Attribute Value editing behavior

Storage accepted in `5068afa`. The Product Owner confirmed the following Nest editing choices on 2026-12-15. Value validation is the next bounded package; value-edit/adoption/reconciliation endpoints follow separately.

- [x] `VALUE-Q03: A` — Confirmed 2026-12-15: Existing values may be edited against their saved version and validation. Adopting a newer version is explicit.
  - A (recommended): Allow editing against the saved version and its validation. Adopting the newer version is a separate explicit choice; never switch versions silently.
  - B: Keep the old value readable, but require explicit adoption of the latest version before editing it.
- [x] `VALUE-Q04: A` — Confirmed 2026-12-15: Deprecated-definition values remain readable and may be explicitly retired/cleared, but cannot be edited or newly entered.
  - A (recommended): Keep it readable; allow explicit retirement/clearing, but disallow further value edits and new entries for that definition. Retain its history.
  - B: Allow continued edits against the saved version on existing Properties, but disallow first-time entries for the deprecated definition.
- [x] `VALUE-Q05: A` — Confirmed 2026-12-15: Show affected fields and require explicit confirmation before retirement in the versioned type-change transaction; missing/stale acknowledgment must not silently retire values.
  - A (recommended): Show the affected fields and require explicit confirmation before retiring them in the same versioned type-change transaction. A stale or missing acknowledgment cannot silently retire values.
  - B: Retire non-applicable values automatically with the type change and report what moved to history after saving.

Recommended package order after answers: Property Schema-owned value validation using the confirmed six types; then Catalog-owned authorized reads/versioned writes/adoption/type reconciliation and generated OpenAPI/client; then separately reviewed Next controls. Maintain Controller → Service → owned repository port; do not introduce a separate login-style service per individual action or expose provider/database types across module boundaries.

### Nest Attribute Value write semantics

Attribute read accepted in `9e452b5`. These choices govern the next bounded value-write package; no write/adoption/type-change acknowledgment implementation is started while their answers are pending.

- [x] `VALUE-Q06: A` — Confirmed 2026-12-15: Save a batch atomically. Any invalid/conflicting change saves none; a real successful batch increments Property version once and appends one safe Audit Event. Untouched fields remain unchanged.
  - A (recommended): Atomic batch. If any requested change is invalid/conflicting, save none. A successful real change uses one Property version increment and one safe Audit Event for the batch; untouched fields remain unchanged.
  - B: Save valid fields and report failed fields separately. This requires a separate partial-success/version contract before implementation.
- [x] `VALUE-Q07: A` — Confirmed 2026-12-15: First entry/re-entry must use the latest applicable version. A stale loaded version requires reload/review. Existing current values still use VALUE-Q03: A.
  - A (recommended): Reject the stale definition version and require reloading/review before saving. New entries use the current applicable version. Existing current values still follow VALUE-Q03: A and may be edited against their saved version.
  - B: Allow new entries against the explicitly loaded older applicable version even if a newer version now exists.
- [x] `VALUE-Q08: A` — Confirmed 2026-12-15: Equivalent numeric representations or multi-select key order are no-ops; preserve stored representation and do not change history/version/timestamps/Audit. Text remains exact and duplicate keys remain invalid.
  - A (recommended): Numeric strings such as 1 and 1.00, and multi-select selections with identical keys in a different order, are unchanged. Preserve the stored representation and do not retire/reinsert, increment Property version/timestamps or append Audit for a batch with no real changes. Text remains exact; duplicate selection keys remain invalid.
  - B: Treat representation/order differences as changes and create replacement/history/version/Audit.

### Next Attribute Value editing

- [x] `ATTR-UI-Q01: A` — Confirmed 2026-12-16: Save only changed fields on the current page as one atomic batch; other pages stay untouched. Warn before changing page with unsaved changes. Do not accumulate a cross-page draft in this package.
  - A (recommended): Save current-page changes and warn before leaving an unsaved page.
  - B: Accumulate changes across pages and save the entire draft together; requires a separately defined cross-page state/conflict strategy.

### Next Attribute version-adoption UX

- [x] `ADOPT-UI-Q01: A` — Confirmed 2026-12-16: Review/prepare adoption per field, then save it atomically with other changed fields using the current-page Save button. The review confirmation stages a draft only; it does not write immediately. Nest adoption validation/history semantics remain unchanged.
  - A (recommended): Review/prepare adoption per field, then submit it with other changed fields through the current-page atomic Save button. This aligns with ATTR-UI-Q01:A.
  - B: Confirm and save the adopted field immediately, separately from the page draft; requires explicit handling of other unsaved edits and the changed Property version.

### Next Property Type-change confirmation UX

- [x] `TYPE-UI-Q01: A` — Confirmed 2026-12-16: On Save, capture the validated core draft and preview; require explicit confirmation when values would be retired. Cancel retains the draft.
  - A (recommended): On Save, validate/capture the complete core draft, request preview, then confirm affected-value retirement before the atomic PUT. Cancel retains all entered values.
  - B: Provide a separate preview/confirmation action before Save; the UI must invalidate its review when target, Property baseline or captured draft changes.
- [x] `TYPE-UI-Q02: A` — Confirmed 2026-12-16: If preview reports no affected values, continue the requested Save without another confirmation or retirement key.
  - A (recommended): Continue the requested Save without another confirmation; affected-value cases always require explicit confirmation.
  - B: Show confirmation for every Type change, including zero impacts. Never attach a retirement key when the accepted Nest contract reports none.

## Confirmed Prototype Follow-up

- Full interactive HTML prototype หลังเอกสารได้รับการยืนยันร่วมกัน
- ต้องมี Content Ownership Overlay ระบุสิ่งที่แก้ผ่าน Back Office, system-generated และ code-owned
- เก็บ Project Guide prototype ปัจจุบันเป็นโครงตั้งต้น และเลื่อนการเติมรายละเอียดจริงไปช่วงใกล้ Production หลัง Workflow และหน้าจอ Back Office มีความเสถียร เพื่อลดเอกสารล้าสมัยหรือการแก้ซ้ำ

## Prototype Review Decision

- [x] `PROTO-R01` — เลือก A, ดำเนินการ revision และ Product Owner ยืนยันว่า Prototype เพียงพอแล้ว — Confirmed 2026-12-02; known limitations อยู่ใน [`product-review.md`](../prototype/product-review.md)
