# 46 Real Estate — Progress

ไฟล์นี้เป็น Execution Checklist และ Handoff checkpoint สำหรับงานปัจจุบัน เพื่อให้ Agent กลับมาทำต่อได้หลัง context หาย, network หลุด หรือเปลี่ยน session แผนเต็มอยู่ใน [Implementation Plan](./docs/planning/implementation-plan.md), สถานะย่ออยู่ใน [Project State](./PROJECT_STATE.md) และ Git เป็นเจ้าของประวัติ

## Status Legend

- `[x]` เสร็จและมี Evidence/ไฟล์/commit
- `[-]` กำลังทำ; ต้องมี Resume note
- `[ ]` ยังไม่เริ่ม
- `[?]` รอ Product Owner ตอบ; ห้าม Agent เดา
- `[!]` Blocked; ระบุสาเหตุและสิ่งที่ต้องเปลี่ยน

## Current Workstream

**Phase 2 — Property Catalog and Configurable Schema**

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

### Phase 0 Evidence

- [x] Product Owner อนุมัติ `PHASE0-Q01: A` เมื่อ 2026-12-03
- [x] Workspace pnpm/Turborepo, Nest health และ Prisma lifecycle, generated OpenAPI client, Next ไทย/อังกฤษและ BFF, UI tokens, lint/boundaries และคู่มือรัน [README](./README.md)
- [x] ตรวจ lint, format, typecheck, contract freshness, build, HTTP smoke และ npm audit บนเครื่อง ทดสอบ API 3 เคสรวม Prisma readiness ด้วย PostgreSQL 18 แบบแยกฐานข้อมูล
- [x] Windows clean checkout ผ่าน frozen install, audit, secret scan, lint, format, typecheck, contract freshness, tests, build และ HTTP smoke ตรวจแล้วว่าไฟล์ tracked คงเดิม
- [x] จัดข้อความ UI แยกไฟล์ไทย/อังกฤษและแยกหมวด `header` / `home` ถอดระบบธีมตาม `TECH-Q02` ที่อัปเดต ตรวจ lint, format, typecheck, build และ smoke ของเส้นทางภาษาแล้ว
- [x] Product Owner รับ Phase 0 ส่วนที่ตรวจในเครื่องเมื่อ 2026-12-03 ชุดตรวจบนโค้ดล่าสุดผ่าน frozen install, audit, secret scan, lint, format, typecheck, OpenAPI freshness, PostgreSQL integration (3 tests), build และ HTTP smoke
- [x] GitHub Actions ผ่านทุกขั้นบน commit `a80c67a` ของ branch `feature/phase-0-foundation` [Foundation run 47030091418](https://github.com/Sarunyamk/46RealEstate/actions/runs/47030091418)
- [x] Product Owner อนุมัติเริ่ม Phase 1 เมื่อ 2026-12-03

### Phase 1 Review

- [x] Product Owner รับชุดแรกพร้อมระบุให้เพิ่ม timestamps เมื่อ 2026-12-03 เพิ่ม `createdAt` ครบ 8 ตารางและ `updatedAt` ครบตารางที่เปลี่ยนแถวเดิมได้ ทดสอบ PostgreSQL ผ่าน 6/6 รวม migration รอบแรก/รอบซ้ำและ drift check ผ่าน lint, format, typecheck, OpenAPI freshness, build และ smoke [schema](./apps/api/prisma/schema.prisma) · [migration](./apps/api/prisma/migrations/20261203000000_identity_audit_foundation/migration.sql)
- [x] Product Owner รับชุด AppModule แบบ static และ AppConfigService เมื่อ 2026-12-03 ตรวจ lint, format, typecheck และ OpenAPI freshness ผ่านใน clean copy หลังตรวจรับรัน PostgreSQL integration ซ้ำผ่าน 7/7, force build Nest/Next ผ่าน และเปิดทั้งสองแอปเพื่อทดสอบ HTTP smoke ผ่าน
- [!] Workspace หลัก resolve Nest และ typecheck ได้แล้วโดยใช้ virtual store นอก workspace บนเครื่องนี้ Turbopack ยังอ่าน dependency จาก path นั้นไม่ได้ ให้ใช้ `pnpm --filter @46/web exec next build --webpack` ชั่วคราวและรัน smoke จาก workspace ได้
- [x] Product Owner รับชุด PrismaModule/PrismaService และ Health เมื่อ 2026-12-03 ตรวจจาก workspace จริงผ่าน lint, format, typecheck, PostgreSQL 7/7 รวม shutdown, OpenAPI freshness, API build, Webpack build และ HTTP smoke
- [x] Product Owner รับ [AuthModule → AuthService → AuthRepository](./apps/api/src/modules/auth/auth.module.ts) และ Global PrismaModule เมื่อ 2026-12-03 ตรวจจาก workspace จริงผ่าน [ชุดทดสอบ](./apps/api/test/login.test.mjs) ร่วมกับ PostgreSQL 14/14, lint, format, typecheck, OpenAPI freshness, Nest build, Next Webpack build และ HTTP smoke
- [x] Product Owner รับ HTTP sign-in ฝั่ง Nest เมื่อ 2026-12-03 — [AuthController](./apps/api/src/modules/auth/auth.controller.ts), [OpenAPI](./apps/api/openapi.json) และ [ชุดทดสอบ](./apps/api/test/login.test.mjs) ตรวจจาก workspace จริงหลังแยก Next ออกแล้วผ่าน 17/17 กับ PostgreSQL, lint, format, Nest/API-client typecheck, Nest build และ contract freshness ตัวจำกัด login ใช้หน่วยความจำต่อ Nest process
- [x] Product Owner รับ Back Office sign-in ฝั่ง Next เมื่อ 2026-12-03 — ใช้ Input และ Label จาก shadcn CLI 4.23.1 (`add input field`) และแยก Field, FieldLabel กับ FieldError เป็นไฟล์ละ component [SignInForm](./apps/web/src/features/identity/forms/sign-in-form.tsx) ใช้ [signInFields](./apps/web/src/features/identity/forms/sign-in-fields.ts) เพื่อเรนเดอร์ markup เดียวด้วย `map` ร่วมกับ React Hook Form, Zod และ `useTransition`
  - ตรวจจาก workspace จริงผ่าน frozen install, lint, format, typecheck, Nest build, Next Webpack build, OpenAPI freshness, PostgreSQL 17/17 และ [HTTP smoke](./scripts/smoke.mjs) ซึ่งยืนยัน `data-slot`, label association, sign-in และ logout หลังเปลี่ยน component แล้ว CLI dry-run ชี้ไฟล์ไปที่ `packages/ui` ชุดก่อนเปลี่ยน source ผ่าน Chrome ที่ 360px และ reduced motion รวม validation ภาษาไทยกับการเข้า/ออกระบบด้วยแป้นพิมพ์
  - รอบรวม markup ผ่าน lint, format, typecheck, Next Webpack build, PostgreSQL 17/17 และ HTTP smoke ที่ตรวจ label และ autocomplete ของทั้งสองช่อง
- [x] Product Owner ยืนยัน [`IDENTITY-Q01–Q03`](./docs/planning/open-items.md#phase-1--account-lifecycle) เมื่อ 2026-12-04
- [x] Product Owner รับชุดรับคำเชิญและตั้งรหัสผ่านครั้งแรกฝั่ง Nest เมื่อ 2026-12-04 — [UserService](./apps/api/src/modules/user/user.service.ts), [UserRepository](./apps/api/src/modules/user/user.repository.ts) และ [PasswordHasherModule](./apps/api/src/platform/password-hasher/password-hasher.module.ts) ทดสอบ PostgreSQL 26/26 รวม [9 เคสใหม่](./apps/api/test/user-invitation.test.mjs) ครอบคลุมหมดอายุ การใช้ซ้ำพร้อมกัน และ rollback ถ้า Audit Event เขียนไม่สำเร็จ ผ่าน lint, format, typecheck, Nest build, Next Webpack build, OpenAPI freshness และ Back Office smoke
- [x] Product Owner รับชุดออกคำเชิญฝั่ง Nest เมื่อ 2026-12-04 — [UserService](./apps/api/src/modules/user/user.service.ts) และ [ชุดทดสอบ](./apps/api/test/user-invitation.test.mjs) PostgreSQL 31/31 รวม 5 เคสใหม่ ตรวจอายุ 24 ชั่วโมง, ลิงก์ที่ออกจริงใช้ตั้งรหัสผ่านได้, ออกพร้อมกันสำเร็จครั้งเดียว, ออกใหม่หลังหมดอายุ, rollback เมื่อบันทึก audit ไม่ได้ และปิด local inbox ใน staging ผ่าน lint, format, typecheck, Nest build, OpenAPI freshness และ Back Office smoke จาก Next build ที่ตรวจรับแล้ว
- [x] Product Owner รับชุด Password Reset ฝั่ง Nest เมื่อ 2026-12-04 — [UserService](./apps/api/src/modules/user/user.service.ts), [UserRepository](./apps/api/src/modules/user/user.repository.ts) และ [ชุดทดสอบ](./apps/api/test/user-password-reset.test.mjs) ตรวจลิงก์อายุ 30 นาที ผลตอบกลับเดียวกันสำหรับอีเมลที่ขอรีเซ็ตได้และขอไม่ได้ ใช้ลิงก์ได้ครั้งเดียว เพิกถอน session และลิงก์รีเซ็ตอื่นหลังตั้งรหัสผ่านใหม่ และ rollback เมื่อเขียน Audit Event ไม่สำเร็จ ผ่าน PostgreSQL 40/40 รวม 9 เคสใหม่, lint, format, typecheck, Nest build, OpenAPI freshness และ Back Office smoke จาก Next build ที่ตรวจรับแล้ว
  - รอบตรวจตามภาพ VS Code เพิ่ม workspace SDK และ alias `#api/` ตรวจด้วย TypeScript Server ที่มากับ VS Code พบ 0 diagnostics ใน `auth.controller.ts` และ `user.service.ts` Node โหลด Nest exports และ alias จากไฟล์ build ได้จริง รัน PostgreSQL และ Back Office smoke ซ้ำผ่าน
- [x] Product Owner รับชุดปิดและเปิดบัญชีฝั่ง Nest เมื่อ 2026-12-04 ตาม [ACCOUNT-Q01–Q03](./docs/planning/open-items.md#phase-1--account-lifecycle) — [UserService](./apps/api/src/modules/user/user.service.ts), [UserRepository](./apps/api/src/modules/user/user.repository.ts) และ [ชุดทดสอบ](./apps/api/test/user-account-status.test.mjs) ตรวจจาก workspace จริงผ่าน PostgreSQL 51/51 รวม 11 เคสใหม่, lint, format, Nest/API-client typecheck, Nest build, OpenAPI freshness และ Back Office sign-in/logout smoke จาก Next build ที่ตรวจรับแล้ว
- [x] Product Owner รับ [Capabilities ฝั่ง Nest](./apps/api/src/modules/user/user.service.ts) เมื่อ 2026-12-04 — ใช้กฎเดียวกันทั้ง `hasCapability` และการเปลี่ยนสถานะบัญชี [integration tests](./apps/api/test/user-account-status.test.mjs) ผ่าน PostgreSQL 52/52 ครอบคลุม Role Capability, User Grant, บัญชี inactive และการบันทึก capability ใน Audit Event ผ่าน lint, format, typecheck, Nest build, OpenAPI freshness และ Back Office sign-in/logout smoke
- [x] Product Owner [ยกเลิก MFA](./docs/planning/open-items.md#phase-1--back-office-sign-in-scope) เมื่อ 2026-12-04 คอลัมน์ `mfa_verified_at` ใน Session ยังไม่ได้ใช้โดย runtime
- [x] Product Owner รับ [HTTP endpoint ปิด–เปิดบัญชีฝั่ง Nest](./apps/api/src/modules/user/user.controller.ts) เมื่อ 2026-12-04 — `PATCH /api/v1/admin/users/{userId}/status` ใช้ session จาก Nest และตรวจสิทธิ์ก่อนเขียนสถานะ รัน PostgreSQL 55/55 รวม [HTTP integration ใหม่ 3 เคส](./apps/api/test/user-account-status.test.mjs) ตรวจ validation, session/role denial, การส่งซ้ำ, revoke และ Audit Event ผ่าน lint, format, workspace typecheck, Nest build, OpenAPI/client freshness และ Back Office sign-in/logout smoke
- [x] Product Owner รับ [API รายชื่อบัญชีฝั่ง Nest](./apps/api/src/modules/user/user.controller.ts) ตาม [USER-LIST-Q01–Q02](./docs/planning/open-items.md#phase-1--back-office-user-list) — `GET /api/v1/admin/users` ตรวจขอบเขต Role และ `user.list.read` แยกจากสิทธิ์ปิด–เปิด ตรวจ PostgreSQL 59/59 รวม [HTTP integration ใหม่ 4 เคส](./apps/api/test/user-account-status.test.mjs) ผ่าน lint, format, workspace typecheck, Nest build, OpenAPI/client freshness และ Back Office sign-in/logout smoke
- [x] Product Owner รับ [หน้ารายชื่อบัญชีฝั่ง Next](./apps/web/src/features/identity/components/account-list-screen.tsx) หลังตรวจพรีวิวบนเครื่อง — ตารางจาก shadcn CLI 4.23.1 แยกแต่ละ component ใน `packages/ui` ใช้ generated client ฝั่ง Server ทดสอบ Nest/PostgreSQL 59/59 และ [HTTP smoke](./scripts/smoke.mjs) ครอบคลุม TH/EN, redirect เมื่อขาด session, ข้อความเมื่อไม่มีสิทธิ์, ตัวกรอง, pagination, empty state และ no-store/noindex ผ่าน lint, format, workspace typecheck, Next Webpack build และ contract freshness
  - ตรวจ Chrome ที่ 360px แล้ว หน้าหลักไม่มี horizontal overflow เลื่อนตารางได้ภายในกรอบ และใช้ Tab/Enter เลือกตัวกรองขณะเปิด reduced motion ได้
- [x] Product Owner รับการแยกภาษา — Back Office ภาษาไทยที่ `/th/back-office` และ Public ไทย–อังกฤษ [HTTP smoke](./scripts/smoke.mjs) ตรวจข้อความภาษาไทย, การสลับภาษา Public และ redirect จาก URL อังกฤษเดิมที่เก็บพารามิเตอร์ตัวกรอง/หน้าไว้ ผ่าน PostgreSQL 59/59, Next Webpack build, typecheck, lint, format และ OpenAPI/client freshness
- [x] Product Owner รับ [สัญญา Nest สำหรับปุ่มปิด–เปิดบัญชี](./apps/api/src/modules/user/schemas/user-list.schema.ts) — GET รายชื่อส่ง `availableStatus` เฉพาะแถวที่ทำรายการได้ ใช้กฎเดียวกับ PATCH และ PATCH ตรวจสิทธิ์ปัจจุบันเสมอ ตรวจ PostgreSQL 60/60 รวม [เคสถอนสิทธิ์หลัง GET](./apps/api/test/user-account-status.test.mjs) ผ่าน lint, format, workspace typecheck, Nest build, OpenAPI/client freshness และ Back Office smoke
- [x] ตั้งฐานข้อมูลพัฒนา `46_realestate` ใน PostgreSQL เครื่องนี้แล้ว — ใช้ migration Identity and Audit, ตรวจครบ 8 ตารางและไม่พบ schema drift เพิ่ม `apps/api/.env` ที่ Git ignore ไว้ และอัปเดต [env example](./apps/api/.env.example) กับ [README](./README.md) เปิด Nest โหมด development จากไฟล์จริงแล้ว `/health/ready` และ `/docs` ตอบ HTTP 200
  - Seed ข้อมูล Demo ตามคำขอในฐานพัฒนาเครื่องนี้ มี Admin 1 บัญชีและทีม 36 บัญชี ครบสามสถานะ ตรวจรันซ้ำแล้วไม่มีแถวเพิ่ม เปิด Studio จาก root ด้วย `pnpm --filter @46/api exec prisma studio` และดูตาราง `public.internal_users`
- [x] บันทึกชุด Users & Roles ที่ Product Owner ให้ commit จากพรีวิว `/th/back-office/users` — ปิด–เปิดบัญชีผ่าน BFF, ตัวแบ่งหน้าตามตัวอย่าง shadcn, ค่าเริ่มต้น 25 แถว และ Skeleton หลังตรวจ session
  - ตรวจ workspace ผ่าน lint, format, typecheck, Next Webpack build, PostgreSQL 60/60, OpenAPI freshness และ [HTTP smoke](./scripts/smoke.mjs) ครอบคลุม origin, session, denial, การปิด–เปิดจริง และการเพิกถอน session
  - ใช้ [UI UX Pro Max](./.agents/skills/ui-ux-pro-max/SKILL.md) ตรวจโฟกัสและการจัดวาง ทดสอบ Chrome ที่ 1440px และ 360px รวม Skeleton แบบ streaming, ใช้คีย์บอร์ดเลือกจำนวนแถว, ก่อนหน้า–ถัดไป, คงตัวกรองและกลับหน้าแรกเมื่อเปลี่ยนขนาดหน้า รวมถึงคอลัมน์ปุ่มตรึงและกล่องยืนยัน ผล local lab รอบนี้ LCP 316ms, CLS 0 และ interaction สูงสุด 88ms
  - แยก registry primitives ที่ `packages/ui/src/components/shadcn` และ project-owned `TablePagination` ที่ `packages/ui/src/components/shared` ตรวจ target ของ package exports ครบ และบันทึกใน [SHARED.md](./SHARED.md)

- [x] ปรับหน้ารายชื่อบัญชีตาม [รายการปรับตาราง](./docs/planning/open-items.md#งานปรับตารางรอบถัดไป) — จัดตัวแบ่งหน้ากึ่งกลาง เพิ่มลำดับต่อเนื่อง และทำ Mock ตัวกรองรายคอลัมน์ใน `apps/web/src/features/identity/components/` ผ่าน lint, format, typecheck, Nest/Next production build, OpenAPI freshness, PostgreSQL 60/60 และ HTTP smoke ตรวจ Chrome 1440px/360px รวมคีย์บอร์ด การเปิด Mock, Skeleton, ลำดับ 1 → 11 และการเปลี่ยนสถานะ

- [x] เพิ่ม `totalItems` และ `totalPages` ใน [Nest/OpenAPI](./apps/api/src/modules/user/schemas/user-list.schema.ts) สำหรับรายชื่อบัญชี ใช้ตัวกรองและสิทธิ์ชุดเดียวกับรายการ และให้ Nest คำนวณจำนวนหน้าที่เปิดได้ตามเพดานเดิม ผ่าน Nest build, lint, format, typecheck, OpenAPI freshness, PostgreSQL 60/60 และ HTTP smoke กับ Next production build ของชุดตาราง

- [x] เชื่อมจำนวนหน้ากับ Back Office ที่ `AccountListPagination` และ `TablePagination` — แสดงปุ่มเลขหน้าที่กดข้ามได้ และวางข้อความหน้าปัจจุบันใต้แถวปุ่ม ผ่าน lint, format, typecheck, Next production build, PostgreSQL 60/60 และ HTTP smoke ตรวจ Chrome 1440px/360px กับข้อมูล Demo รวมกดคีย์บอร์ดจากหน้า 1 ไปหน้า 4 และยืนยันว่าข้อความอยู่ใต้ปุ่ม

- [x] ต่อ HTTP รับคำเชิญ Back Office ฝั่ง Nest — `POST /api/v1/admin/users/invitations/accept` รับโทเคนใช้ครั้งเดียวและรหัสผ่านที่ผู้ใช้ตั้งเองก่อนมี session ใช้ rate limit แยกจาก sign-in และบันทึก Audit Event ด้วย correlation ID ของ HTTP อัปเดต OpenAPI และ generated client ผ่าน Nest build, lint, format, typecheck, contract freshness, PostgreSQL 62/62 และ Back Office HTTP smoke

- [x] ต่อหน้าตั้งรหัสผ่านจากคำเชิญฝั่ง Next — โทเคนอยู่ใน fragment และส่งเฉพาะเมื่อส่งฟอร์มผ่าน BFF ใช้ RHF, Zod และ shadcn ตรวจการกรอกและรหัสยืนยัน พร้อมกลับไปเข้าสู่ระบบเมื่อสำเร็จ ผ่าน lint, format, typecheck, Next production build, PostgreSQL 62/62 และ HTTP smoke รวม origin, รับคำเชิญครั้งเดียวและเข้าสู่ระบบ ตรวจ Chrome ที่ 360px และ desktop ตั้งแต่เปิดลิงก์จนเข้าสู่ระบบด้วยรหัสผ่านใหม่

- [x] ต่อ HTTP ออกลิงก์คำเชิญสำหรับบัญชีเดิมที่รอรับคำเชิญ — `POST /api/v1/admin/users/{userId}/invitations` ตรวจ session, capability `user.invitation.issue` และขอบเขตบทบาท ใช้ local delivery adapter และบันทึก Audit Event ตรวจการปฏิเสธเมื่อขาดสิทธิ์ มีลิงก์ที่ยังใช้ได้ หรือ session ถูกเพิกถอน ผ่าน Nest build, lint, format, typecheck, OpenAPI freshness, PostgreSQL 63/63 และ Back Office HTTP smoke

- [x] ให้ Nest บอกว่าบัญชีใดออกคำเชิญได้ผ่าน `canIssueInvitation` ในรายชื่อบัญชี ตรวจสิทธิ์เดียวกับการออกลิงก์ ส่งค่าเมื่อบัญชียังรอรับคำเชิญและไม่มีลิงก์ที่ใช้ได้ ตรวจผลก่อนออกลิงก์ หลังออกลิงก์ เมื่อหมดอายุ และเมื่อผู้ใช้ไม่มีสิทธิ์ ผ่าน Nest build, lint, format, typecheck, OpenAPI freshness, PostgreSQL 63/63 และ Back Office HTTP smoke

- [x] ต่อปุ่มออกคำเชิญฝั่ง Next — แสดงตาม `canIssueInvitation` ผ่าน BFF ที่ตรวจ origin และ session ใช้กล่องยืนยันร่วมกับการเปลี่ยนสถานะ ระบุอีเมลผู้รับ แจ้งผลและรีเฟรชตารางเมื่อสำเร็จ ผ่าน lint, format, typecheck, Next production build, PostgreSQL 63/63 และ HTTP smoke ตรวจ Chrome ที่ 360px/desktop รวม Escape การคืนโฟกัส และปุ่มหายหลังออกลิงก์

- [x] ต่อ HTTP ขอรีเซ็ตและตั้งรหัสผ่านใหม่ใน Nest — `POST /api/v1/admin/users/password-reset/request` ตอบ 202 และไม่มี body เหมือนกันสำหรับอีเมลที่ใช้ได้ บัญชีปิดใช้งาน และอีเมลที่ไม่มีบัญชี ส่วน `POST /api/v1/admin/users/password-reset/complete` รับลิงก์ใช้ครั้งเดียวและเพิกถอน session เดิมเมื่อสำเร็จ จำกัดคำขอแยกตามขั้นและตรวจ OpenAPI freshness, lint, format, typecheck, Nest build, PostgreSQL 65/65 และ Back Office HTTP smoke

- [x] ต่อหน้าลืมรหัสผ่านและตั้งรหัสผ่านใหม่ใน Next — ส่งคำขอผ่าน BFF เดียวกันกับหน้ารับคำเชิญ แสดงผลตอบกลับทั่วไป ส่งโทเคนจาก URL fragment ตอนยืนยัน และล้าง session cookie ฝั่งเว็บเมื่อสำเร็จ ผ่าน lint, format, typecheck, Next production build, PostgreSQL 65/65 และ HTTP smoke ครอบคลุม origin, รหัสเดิมใช้ไม่ได้และ session เดิมถูกเพิกถอน ตรวจ Chrome ที่ 360px/desktop ตั้งแต่ขอลิงก์ใน inbox Demo จนล็อกอินด้วยรหัสใหม่ และตรวจหน้ารับคำเชิญซ้ำ

- [x] ยกเลิกคำเชิญตาม [`INVITE-CANCEL-Q01: A`](./docs/planning/open-items.md#phase-1--account-lifecycle) — Nest ใช้สิทธิ์ `user.invitation.cancel` และขอบเขตบทบาท ส่ง `cancellableInvitationId` ในรายชื่อเพื่อระบุลิงก์ที่จะยกเลิก ลิงก์เดิมถูกเพิกถอนใน transaction เดียวกับ Audit Event บัญชียังเป็น `INVITED` และคำขอเก่าที่ส่งซ้ำจะไม่แตะลิงก์ใหม่ ผ่าน Nest build, OpenAPI freshness, lint, format, typecheck, PostgreSQL 67/67 และ Back Office HTTP smoke

- [x] ต่อปุ่มยกเลิกคำเชิญฝั่ง Next — ใช้ `cancellableInvitationId` จาก Nest กล่องยืนยันระบุอีเมลและผลของการยกเลิก แถวคงสถานะรอรับคำเชิญและปุ่มออกคำเชิญกลับมาตามสิทธิ์ ผ่าน lint, format, typecheck, Next production build, PostgreSQL 67/67 และ HTTP smoke ตรวจ Chrome ที่ 360px/desktop รวม Escape, การคืนโฟกัส, ลิงก์เดิมใช้ไม่ได้ และออกคำเชิญใหม่จากแถวเดิม

- [x] เพิ่มบัญชี Back Office ตาม [`ACCOUNT-CREATE-Q01: A`](./docs/planning/open-items.md#phase-1--account-lifecycle) — Nest สร้างบัญชี `INVITED` โดยยังไม่ออกลิงก์ ส่ง `creatableRoles` ในรายชื่อ ใช้สิทธิ์ `user.account.create` และบันทึก Audit Event ทดสอบอีเมลซ้ำแบบคำขอพร้อมกัน สิทธิ์ตามบทบาท และ rollback เมื่อเขียน Audit Event ไม่สำเร็จ ผ่าน Nest build, lint, format, typecheck, OpenAPI freshness, PostgreSQL 70/70 และ Back Office HTTP smoke

- [x] ต่อฟอร์มเพิ่มบัญชีฝั่ง Next — Product Owner รับงานแล้ว หน้า `/th/back-office/users/new` ใช้ฟอร์ม React Hook Form, Zod และ shadcn พร้อมตัวเลือกบทบาทจาก Nest บันทึกผ่าน BFF `/api/users` แล้วกลับไปรายชื่อรอรับคำเชิญ ผ่าน lint, format, typecheck, OpenAPI freshness, Next production build, PostgreSQL 70/70 และ Back Office HTTP smoke ตรวจ Chrome ที่ 360px และ 1440px ครอบคลุมคีย์บอร์ด โฟกัสและข้อความเมื่อกรอกไม่ครบ อีเมลซ้ำ และบัญชีใหม่ในรายชื่อพร้อมปุ่มออกคำเชิญ

- [x] Product Owner รับชุด Audit Event query ฝั่ง Nest ตาม [`AUDIT-Q01: A`](./docs/planning/open-items.md#phase-1--audit-event-visibility) — `GET /api/v1/admin/audit-events` กรองสิทธิ์ก่อนนับและแบ่งหน้า ส่งเฉพาะ metadata และบันทึกการเปิดดู ผ่าน Nest build, lint, format, typecheck, OpenAPI freshness, PostgreSQL 74/74 (Audit HTTP 4 เคส) และ Back Office smoke ชุดทดสอบตั้งค่า `audit.events.read` ในฐานชั่วคราว ส่วนฐานที่จะใช้งานต้องจัดสิทธิ์ตาม Role/Capability

- [x] เพิ่มชื่อผู้ดำเนินการและชื่อบัญชีเป้าหมายใน Audit Event read response — Nest ส่งชื่อที่แสดงปัจจุบันของบัญชีในรายการตามสิทธิ์และรองรับเหตุการณ์ที่ไม่มีผู้ดำเนินการ ผ่าน Nest build, lint, format, typecheck, OpenAPI freshness, PostgreSQL 74/74 และ Back Office HTTP smoke แก้ fixture บทบาทที่ใช้ร่วมกันเพื่อให้ทดสอบพร้อมกันได้

- [x] Product Owner รับหน้า Audit Events ใน Next — แสดงชื่อผู้ดำเนินการพร้อมบทบาทและชื่อบัญชีที่เกี่ยวข้อง ใช้ข้อความภาษาไทยเมื่อไม่มีชื่อ ตารางใช้ตัวแบ่งหน้าร่วมกับรายชื่อบัญชีและมี skeleton ผ่าน Next production build, lint, format, typecheck, PostgreSQL 74/74 และ Back Office HTTP smoke ตรวจผลใน Chrome 360px และ 1440px ยืนยันชื่อและไม่มี UUID ในตาราง การเลื่อนด้วยคีย์บอร์ด เลขหน้า และเปลี่ยนจำนวนรายการต่อหน้า

- [x] Product Owner รับ API เปลี่ยนบทบาทบัญชีเดิมฝั่ง Nest ตาม [`ROLE-Q01: A` และ `ROLE-Q02: A`](./docs/planning/open-items.md#phase-1--change-account-role) — `PATCH /api/v1/admin/users/{userId}/role` ตรวจสิทธิ์ของบทบาทเดิมและใหม่ รองรับทุกสถานะ ถอน `ALLOW` คง `DENY` ยกเลิกเซสชันและลิงก์ที่ยังใช้ได้ พร้อม Audit Event ใน transaction เดียวกัน รายชื่อบัญชีส่ง `availableRoles` ตามสิทธิ์
  - Evidence: Nest build, lint, format, typecheck, OpenAPI freshness, secret scan, PostgreSQL 80/80 และ Back Office smoke ผ่าน ตรวจ migration จากฐานเปล่าและฐานชั่วคราวที่มี Audit Event เดิม รวมการคงประวัติ Admin หลังเปลี่ยนเป็น Manager, คำขอพร้อมกัน และ rollback

- [x] Product Owner รับปุ่มเปลี่ยนบทบาทบัญชีฝั่ง Next — แสดงเฉพาะแถวที่ Nest ส่ง `availableRoles` กล่องยืนยันแสดงบัญชี บทบาทปัจจุบัน ผลต่อลิงก์/สิทธิ์ และส่งผ่าน BFF `/api/users/{userId}/role` อัปเดตตารางและประกาศผลหลังบันทึก ผ่าน lint, format, typecheck, Next production build, PostgreSQL 80/80 และ Back Office smoke ครอบคลุม origin, session, Role scope และการออกคำเชิญใหม่ ตรวจ Chrome 360px/1440px รวมการเลือก ยกเลิก คืนโฟกัส ยืนยัน และแถวที่อัปเดต

- [x] Product Owner รับ Phase 1 และอนุมัติ Phase 2 ตาม [`PHASE1-Q01: A`](./docs/planning/open-items.md#phase-1--exit-and-user-grant) — Nest/Next build, lint, format, typecheck, OpenAPI freshness, PostgreSQL 80/80 และ Back Office smoke ผ่าน รวมการปฏิเสธ Admin ที่แตะ Superadmin และ Agent ที่พยายามเปลี่ยนบัญชี ตรวจ Chrome ว่า session cookie เป็น HttpOnly/Secure และไม่พบค่า session หรือข้อมูลบัญชีตัวอย่างใน Public HTML, localStorage และ sessionStorage

- [x] Product Owner รับฐานข้อมูล Property Type — เพิ่ม `PropertyType` พร้อมคีย์ไม่ซ้ำ กลุ่มคงที่ 7 กลุ่ม ชื่อไทย/อังกฤษ ผู้สร้าง `createdAt`, `updatedAt` และ `archivedAt` ผ่าน Prisma deploy จากฐานเปล่าและฐานชั่วคราวที่มีบัญชีกับ Audit Event, schema drift check, Nest build, lint, format, typecheck, OpenAPI freshness, PostgreSQL 82/82 และ Back Office smoke
- [x] Apply migration ในฐานพัฒนา `46_realestate` ที่พอร์ต 5432 — ใช้ `prisma migrate deploy` ครบ 3 migrations ตรวจ schema drift แล้วไม่พบความต่าง อ่านตาราง `public.property_types` ได้ครบ 9 คอลัมน์และมี 0 แถว ณ จุดตรวจนี้
- [x] Product Owner รับ API สร้างและดูรายการ Property Type ฝั่ง Nest — `PropertySchemaModule` มี Controller, Service, Repository/Interface และ schemas/OpenAPI แยกไฟล์ ตรวจ `property.schema.manage` กับบทบาท Admin, Superadmin, Manager สร้างคีย์ไม่ซ้ำและ Audit Event ใน transaction เดียวกัน รายการแบ่งหน้ามีลำดับคงที่และแสดงเฉพาะประเภทที่ยังใช้งาน
  - Evidence: Nest build, lint, format, workspace typecheck, OpenAPI freshness, PostgreSQL 86/86 (Property Types HTTP 4 เคสใหม่), migration รอบแรก/รอบซ้ำและ drift check พร้อม Back Office smoke ผ่าน ตรวจ concurrent duplicate, การปฏิเสธ Agent และ DENY, session ที่ถูกยกเลิก, client attribution, archived key และ rollback
  - Product Owner รับงานแล้ว เตรียมเปิดหน้า Next โดยใช้ฐานพัฒนาเดียวกับ Prisma Studio
- [x] คืน Demo เพิ่มบัญชีที่พอร์ต `56529` — process เดิมส่งหน้าเว็บพร้อมไฟล์ static ของ build ก่อนหน้า เปิด preview ด้วย build ปัจจุบันแล้ว หน้าเพิ่มบัญชีตอบ HTTP 200 และโหลดไฟล์ครบ 9/9 ทดสอบ Chrome บนมือถือ/เดสก์ท็อป ทั้งกรอกข้อมูล ตรวจอีเมลซ้ำ สร้างบัญชี และเห็นปุ่มออกคำเชิญ หลัง build Next รอบใหม่ให้รีสตาร์ต Demo ที่ใช้ build directory เดียวกันก่อนแชร์ลิงก์

- [x] Product Owner รับหน้าสร้างและดูรายการ Property Type ฝั่ง Next — `features/property-schema` และ BFF `/api/property-types` ใช้ React Hook Form/Zod และ shadcn มี pagination, skeleton, inline validation และข้อผิดพลาดคีย์ซ้ำ ผ่าน lint, format, typecheck, Next production build, PostgreSQL 86/86 และ Back Office smoke รวม Property Types ใหม่ ตรวจ Chrome 360px/1440px การกรอก การคืนโฟกัสเมื่อ validation ล้มเหลว คีย์ซ้ำ และผลหลังสร้าง
  - ตรวจรับแล้ว [หน้ารีวิว](http://127.0.0.1:56532/th/back-office/property-types) ใช้ฐาน `46_realestate` พอร์ต 5432 ตาราง `property_types` มีรายการที่สร้างผ่าน Chrome ชื่อ `Demo ที่ดินตรวจระบบ` คีย์ `demo-land-review-1796485077153` ตรวจอ่านจาก DB ตรงกัน เปิด [Prisma Studio](http://localhost:51212/#schema=public&table=property_types&view=table) ให้ดูฐานเดียวกันแล้ว อัปเดต Shared Catalog และ traceability ตามชุดที่รับแล้ว

- [x] Product Owner รับ API แก้ไข Property Type ฝั่ง Nest — `PATCH /api/v1/admin/property-types/{typeId}` รับชื่อไทย/อังกฤษหรือกลุ่มอย่างน้อยหนึ่งค่า เก็บคีย์ ผู้สร้าง และเวลาสร้างเดิม ตรวจ session, role/capability และสถานะ archive ล็อกแถวก่อนแก้และบันทึก Audit Event ใน transaction เดียวกัน การส่งค่าเดิมไม่เขียน timestamp หรือ audit ซ้ำ
  - Evidence: Nest build, OpenAPI freshness, lint, format, workspace typecheck, PostgreSQL 90/90 และ Back Office smoke ผ่าน ทดสอบ partial updates พร้อมกัน การส่งซ้ำ สิทธิ์ที่ถูกปฏิเสธ payload/UUID ผิด แถว archive และ rollback
  - Product Owner รับชุด Nest แล้ว ซ่อม dependency ตาม frozen lockfile และใช้ virtual store ใน `node_modules/.pnpm-property-edit` ของโปรเจกต์แล้ว

- [x] Product Owner รับหน้าแก้ไข Property Type ฝั่ง Next — ฟอร์มร่วม create/edit และ BFF PATCH โหลดข้อมูลเดิม แก้ชื่อไทย/อังกฤษและกลุ่ม เก็บคีย์เดิม และส่งเฉพาะฟิลด์ที่เปลี่ยน
  - Evidence: lint, format, workspace typecheck, Next production build, PostgreSQL 90/90 และ Back Office HTTP smoke รวม edit ผ่าน ตรวจ Chrome 360px/1440px ทั้ง validation, Escape/คืนโฟกัส, ยกเลิกแล้วเปิดใหม่ และบันทึก ตรวจอ่านจากฐาน `46_realestate` ตาราง `property_types` พบ Demo คีย์ `demo-land-review-1796485077153` เปลี่ยนเป็น `Demo ที่ดินตรวจระบบ (แก้ไข)` / `Demo Land review edited` / `COMMERCIAL` ตรงกับ UI
  - ตรวจรับแล้ว อัปเดต SHARED และ traceability ตาม behavior ที่ผ่านการตรวจ เปิด [หน้าตรวจ](http://127.0.0.1:56532/th/back-office/property-types) ด้วย `pnpm preview` จาก root หลัง build ล่าสุด และเปิด [Prisma Studio](http://localhost:51212/#schema=public&table=property_types&view=table) ด้วย `pnpm db:studio`

- [x] Product Owner รับชุดพอร์ตพรีวิวคงที่ — เพิ่ม `pnpm preview` จาก root ใน [README](./README.md#fixed-review-preview) ใช้ Web `56532` และ Nest `56531` ทุกครั้ง อ่านฐานจาก `apps/api/.env` เมื่อพอร์ตชนให้หยุด process เดิมแล้วรันใหม่ ห้ามเปลี่ยนเลขพอร์ตหนี ทดสอบ syntax, lint, format และกรณีพอร์ตชนผ่าน เปิดจริงแล้วหน้า sign-in กับ API readiness ตอบ 200 ที่พอร์ตเดิม
  - ตามคำขอให้ Studio ใช้พอร์ตเดิม เพิ่ม `pnpm db:studio` จาก root ที่ `http://localhost:51212` อ่าน Prisma config/ฐานพัฒนาจาก `apps/api/.env` ตรวจ CLI ที่ติดตั้งรองรับ `--port`/`--browser` แล้ว เปิดคำสั่งจริงและตรวจ HTML, studio.js, studio.css ตอบ HTTP 200 ครบ ไม่เปลี่ยนพอร์ต PostgreSQL `5432`

### Next Phase 2 Work Package

- [x] Product Owner รับ Nest API Archive Property Type — `POST /api/v1/admin/property-types/{typeId}/archive` ไม่ต้องส่ง body ตอบ 204 เมื่อ archive แล้วหรือส่งซ้ำ ใช้ Controller → Service → Repository/Interface พร้อม OpenAPI/generated client เก็บข้อมูลและคีย์เดิมไว้ แถว archive ไม่อยู่ในรายการ active และแก้ไขไม่ได้
  - Evidence 2026-12-11: Nest build, lint, format, workspace typecheck, OpenAPI/client freshness, PostgreSQL 94/94 และ Back Office HTTP smoke ผ่าน รวม migration รอบแรก/รอบซ้ำและ drift check ทดสอบ concurrent archive เพียงหนึ่ง audit, คำขอซ้ำไม่เปลี่ยน timestamp, แข่งกับ update, session/role/DENY/UUID/404 และ rollback หาก audit ล้มเหลว รอบแรก sandbox ปฏิเสธการ spawn Prisma engine; รันใหม่ด้วยสิทธิ์ process ที่จำเป็นแล้วผ่านครบ
  - เปิด preview ที่พอร์ตเดิมแล้ว ลอง HTTP กับฐานพัฒนา `46_realestate` จริงโดยสร้างเฉพาะ Demo คีย์ `demo-archive-review-179a2f1e-ce18-4485-a27b-2b5ba08891d6` อ่านกลับจาก `property_types` พบ `archived_at`/`updated_at` ตรงกันและมี `property.type.archived` หนึ่งรายการ ไม่ต้องเพิ่ม migration
  - Product Owner รับแล้ว อัปเดต data model และ traceability ตาม behavior ที่ตรวจผ่าน ชุด Next ทำต่อแยกหลัง commit นี้ ห้าม archive ข้อมูลที่ผู้ใช้สร้างเองเพื่อทดสอบ ให้ใช้ Demo แยกเสมอ
- [x] Product Owner รับ Next Archive Property Type — เพิ่ม `PropertyTypeArchiveDialog`/`PropertyTypeArchiveNotice` ใน `features/property-schema/components` และ BFF `POST /api/property-types/{typeId}/archive` ใช้ generated client, shadcn และ `useAuthAction` เดิม แสดงชื่อก่อนยืนยัน ปิดปุ่มระหว่างส่ง คง pageSize/เลขหน้าและปรับกลับหน้าที่มีข้อมูลเมื่อจำเป็น พร้อมข้อความสำเร็จที่รับโฟกัส
  - Evidence 2026-12-11: lint, format, workspace typecheck, Next production build, secret scan, PostgreSQL 94/94 และ Back Office smoke รวม Archive ผ่าน ตรวจ origin/session/Agent denial, UUID/404, no-store, retry, จำนวนรายการลดลงและคงข้อความสำเร็จผ่าน redirect กรณีเกินหน้าสุดท้าย
  - ตรวจ Chrome 360px/1440px: เปิดด้วยคีย์บอร์ด, initial focus ที่ยกเลิก, Escape/ปุ่มยกเลิกคืนโฟกัส, ปุ่ม disabled และปิดกล่องไม่ได้ระหว่างส่ง, ยิงหนึ่งคำขอ, แถวหายหลังบันทึกและโฟกัสที่ข้อความสำเร็จ ตรวจฐานจริง `46_realestate.property_types` พบ Demo `demo-archive-ui-1796957378422` ยังอยู่ มี archivedAt/updatedAt และ Audit `property.type.archived` หนึ่งรายการ
  - ตรวจรับแล้ว อัปเดต SHARED/traceability ตาม behavior ที่ทดสอบ เปิดพรีวิวที่ `http://127.0.0.1:56532/th/back-office/property-types` และ Studio ที่ `http://localhost:51212` ตาราง `property_types` หาก process หยุดใช้ `pnpm preview` กับ `pnpm db:studio` จาก root ที่พอร์ตเดิม
- [x] Product Owner รับฐานข้อมูล Attribute Definition ตาม [`ATTR-Q01: A`](./docs/planning/open-items.md#phase-2--attribute-definition) — [Prisma schema](./apps/api/prisma/schema.prisma) เพิ่ม stable identity, numbered snapshots, options และ type assignments ตาม [data model](./docs/architecture/data-model.md#attributedefinition) ชุดนี้ยังไม่มี Nest CRUD/OpenAPI, Next editor หรือ Attribute Value
  - Evidence: Prisma validate/format, Nest build, lint, format, workspace typecheck, OpenAPI/client freshness, secret scan, PostgreSQL 99/99 และ Back Office smoke ผ่าน รวม migration จากฐานว่าง/รอบซ้ำและ drift check [tests ใหม่](./apps/api/test/attribute-definition-schema.test.mjs) ครอบคลุมชนิดข้อมูลที่รับแล้ว, bilingual metadata/defaults/timestamps, แยกเวอร์ชันไม่ทับข้อมูลเดิม, deprecation/key reservation, duplicate keys/versions/assignments, FK/restrict, database checks และ transaction rollback
  - ใช้ [migration](./apps/api/prisma/migrations/20261211030000_attribute_definition_foundation/migration.sql) ในฐานพัฒนา `46_realestate` แล้ว ไม่พบ drift เทียบก่อน/หลังมีบัญชี 37 แถว ประเภททรัพย์ 5 แถว Audit 8 แถวเท่าเดิม ตารางใหม่ `attribute_definitions`, `attribute_definition_versions`, `attribute_options`, `attribute_type_assignments` มี 0 แถวทั้งหมด ยังไม่ seed ข้อมูลธุรกิจ เปิด Studio ใหม่ที่พอร์ตเดิม `51212` แล้ว
  - ตรวจรับแล้ว อัปเดต traceability ตามผลตรวจ ชุดถัดไปเป็น Nest application package; DB foundation ยังไม่ใช่ editor ที่ใช้งานได้ ถ้า preview/Studio หยุดใช้ `pnpm preview`/`pnpm db:studio` จาก root ห้ามเปลี่ยนพอร์ต
- [x] Product Owner รับ Nest สร้าง/ดูรายการ Attribute Definition — `POST`/`GET /api/v1/admin/attribute-definitions` ใน `PropertySchemaModule` เดิม เพิ่ม `AttributeDefinitionController`, schemas/validation และ OpenAPI แยกไฟล์ ผ่าน `PropertySchemaService` → Repository/Interface สร้าง definition/snapshot/options/applicability/Audit ใน transaction เดียว พร้อม generated client
  - Evidence: Nest build, lint, format, workspace typecheck, OpenAPI/client freshness, secret scan, PostgreSQL 106/106 และ Back Office smoke ผ่าน [HTTP tests ใหม่](./apps/api/test/attribute-definitions.test.mjs) ครอบคลุมทุกชนิดข้อมูล, core-key/payload/config protection, numeric/date/selection bounds, live session/role/DENY, active-type eligibility, concurrent duplicate/archive, deprecated-key reservation, latest-snapshot pagination และ rollback
  - ขอบเขต: รุ่นแรกเป็น create/list เท่านั้น มีคีย์อ้างอิงคงที่และ snapshot เวอร์ชัน 1; update/deprecate/version lifecycle, User Grant UI, Next editor และ Attribute Value ยังไม่เริ่ม ค่า min/max ของ NUMBER รับ decimal strings (จำนวนเต็มไม่เกิน 12 หลัก ทศนิยมไม่เกิน 6) เพื่อไม่เสีย precision ชนิดอื่นรับเฉพาะ validation keys ของตัวเอง จำกัด options/types อย่างละ 50 และ TEXT สูงสุด 10,000 ตัวอักษร; discovery flags ต้องเปิด public visibility และ numeric units ต้องครบ TH/EN
  - ทดสอบ runtime จริงที่พอร์ตเดิม `56531` ฐาน `46_realestate`: สร้าง Demo key `demo-amenities-api-review-1796959094224` ผ่าน HTTP ได้เวอร์ชัน 1, options 2, type assignment 1 และ Audit `property.attribute.created` หนึ่งรายการ ตรวจ GET ตรงกับ DB และ duplicate ตอบ 409 เปิด Swagger `/docs` ตอบ 200 ไม่เพิ่ม migration
  - ตรวจรับแล้ว อัปเดต canonical docs/SHARED/traceability แยก key/label/pagination schemas กับ OpenAPI security composition ให้ Property Type/Attribute Definition ใช้ร่วมกันใน module; ชื่อ types/constants กลางเปลี่ยนเป็น PropertySchema เพื่อสื่อขอบเขต ถ้า process หยุดใช้ `pnpm preview`/`pnpm db:studio` จาก root พอร์ตเดิม
- [ ] Project/Building/Draft Property/Unit และ Attribute Value — ตาม Implementation Plan แล้วตรวจรับ Phase 2
- [x] Product Owner รับ Next รายการ Attribute Definition — `/th/back-office/attribute-definitions` อ่าน generated client ฝั่ง Server ผ่าน `readBackOfficeList` เดิม มีเมนู ตาราง shadcn, เลขลำดับ, รายละเอียด snapshot แบบแถวขยาย, visibility, created/updated timestamps, pagination และ protected loading ชุดนี้ยังไม่มีฟอร์มสร้าง แสดง applicability เป็นจำนวนประเภทตาม contract และไม่ใช้ UUID เป็นชื่อ
  - Evidence: lint, format, workspace typecheck, Next production build, secret scan, PostgreSQL 106/106 และ Back Office smoke รวมรายการใหม่ผ่าน ตรวจ guest redirect, Agent denial, EN→TH redirect, no-store/noindex, metadata/options, pagination/ลำดับต่อเนื่อง, invalid query, empty state และข้อมูลไม่ออก Public HTML
  - ตรวจ Chrome 360px/1440px พร้อม reduced motion: คีย์บอร์ดเปิด/ปิดแถวรายละเอียด, ตารางเลื่อนภายในกรอบ, ปุ่ม/หัวคอลัมน์รายละเอียดตรึงและอ่านได้, เปลี่ยน 25→10, ไปหน้า 2 และ redirect จากหน้าที่เกินจำนวนจริง ผ่าน local lab LCP 468ms, CLS 0, interaction สูงสุด 72ms (ค่าทดลองในเครื่อง ไม่ใช่ field INP)
  - Dataset ฐานจริง `46_realestate`: Demo 12 definitions ครบ 6 ชนิดข้อมูลพร้อม Audit 12 รายการ ชุด `demo-attribute-list-review-00` ถึง `-10` สร้างผ่าน Nest และรันซ้ำไม่สร้างเพิ่ม มี Demo จากชุด API เดิมอีกหนึ่งรายการ ตรวจข้อมูลใน Studio พอร์ต `51212` เดียวกัน
  - เพิ่ม `packages/ui/src/components/shared/table-skeleton.tsx` แยกจาก shadcn primitives ใช้จริงที่ Property Type/Attribute Definition loading และแยก formatter วันที่เฉพาะ Property Schema ออกจาก table แก้ test Archive เดิมให้ตรวจ delta เฉพาะ actor ของ fixture เพื่อไม่ชนข้อมูลที่ suite อื่นสร้างพร้อมกัน บันทึกข้อควรระวัง build/typecheck ใน Next standards แล้ว
  - ตรวจรับแล้ว อัปเดต SHARED/traceability ตามผลตรวจ ชุดถัดไปทำฟอร์มสร้างแยก หาก process หยุดรัน `pnpm preview`/`pnpm db:studio` จาก root พอร์ตเดิม ห้ามรัน Next build/typegen/typecheck พร้อมกันใน checkout เดียวตาม [Next standards](./docs/engineering/nextjs-standards.md#local-verification)
- [ ] เมื่อปิดงาน `feature/phase-2-property-catalog` แล้ว push ทุก commit ของ branch นี้ขึ้น `origin` และตรวจ local/remote HEAD ตรงกัน Product Owner อนุญาตไว้แล้วตาม [Documentation Governance](./docs/engineering/documentation-governance.md#7-documentation-review-cadence)
- [x] Product Owner รับ Next ฟอร์มสร้าง Attribute Definition — ตรวจรับแล้วที่ [ฟอร์มเพิ่มฟิลด์](http://127.0.0.1:56532/th/back-office/attribute-definitions/new) ใช้ RHF/Zod, `useAuthAction`/transition, shadcn Checkbox/Textarea จาก CLI `4.23.1` ใน `packages/ui` และ generated client ผ่าน BFF POST ตัวเลือกประเภททรัพย์แบ่งหน้าผ่าน GET BFF รองรับครบ TEXT, NUMBER, BOOLEAN, SINGLE_SELECT, MULTI_SELECT, DATE พร้อมข้อกำหนด ตัวเลือก/ลำดับ และ visibility/discovery flags
  - Evidence: PostgreSQL integration 106/106, Back Office HTTP smoke รวม create/picker (origin/session/role/invalid payload/duplicate/oversize/no-store/noindex), OpenAPI freshness, lint, format, workspace typecheck, Nest/Next production build, secret scan และ dependency audit ผ่าน Audit ไม่พบ known vulnerability หลังแก้ override `@hey-api/shared>cross-spawn` เป็น `7.1.2` ตาม [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) เพิ่มเฉพาะ `lucide-react` ที่ Checkbox registry ใช้; ยังไม่ยืนยันนโยบาย icons ทั้งผลิตภัณฑ์แทน Proposed เดิม
  - Chrome 360px/1440px: บันทึกครบ 6 ชนิดผ่าน Next BFF, validation และโฟกัสเมื่อกรอกไม่ครบ/คีย์ซ้ำ, options ซ้ำและเรียงลำดับ, เลือกประเภทข้ามหน้าแล้วนำออก, pending/disabled และป้องกัน hidden config ของคนละชนิดหลุดใน payload ผ่าน แก้ native-button composition ของ Base UI 1.9 ตาม [official Checkbox guidelines](https://base-ui.com/react/components/checkbox), การคืนโฟกัสหลัง RHF เปิด input อีกครั้ง และใช้ Field horizontal เพื่อไม่ล้นมือถือ ตรวจ reduced motion และทุกชนิดข้อมูลไม่ล้นจอแล้ว Local lab: LCP 316ms/104ms, CLS 0/0, interaction duration 24ms/24ms (ไม่ใช่ field INP)
  - อ่านตรงจากฐาน `46_realestate` ยืนยันชุด `demo-ui-field-*-1796963670858` ครบ 6 definitions/versions และ Audit 6 รายการ, assignments ครบ, ทศนิยม `999999999999.123456` คงเดิม, options ของ MULTI_SELECT เป็น pool/garden ตามที่เรียงผ่าน UI ข้อมูลทดสอบทุกชุดติดชื่อ Demo มี Demo TEXT/NUMBER จากรอบตรวจแก้ก่อนหน้าคงไว้ด้วย ประเภทชั่วคราวคีย์ `demo-attribute-picker-*` ที่สร้างเพื่อทดสอบข้ามหน้าถูก archive หมดแล้ว ไม่แก้ข้อมูลที่ผู้ใช้สร้าง
  - แก้ Nest validation ของ sortOrder/option sortOrder ให้ไม่เกิน PostgreSQL Int32 (`2147483647`) และ regenerate OpenAPI เพิ่ม HTTP regression ทั้งสองกรณี ค่าที่เกินตอบ 400 แทนไปล้มที่ database ไม่มี migration ใหม่
  - Resume: preview กำลังรันที่ Web `56532`, Nest `56531`, Studio `51212` ถ้าหยุดใช้ `pnpm preview`/`pnpm db:studio` จาก root Product Owner รับ flow แล้ว อัปเดต data-model/technology-stack/SHARED/traceability และปิดชุดนี้ตาม governance ชุดถัดไปคือ Nest update/version lifecycle ยืนยัน ATTR-Q02: A แล้ว คีย์และชนิดข้อมูลคงที่ตั้งแต่สร้าง ยังไม่เริ่ม User Grant และยังไม่ push branch ที่ยังไม่จบ

- [x] Product Owner รับ Nest แก้ไข Attribute Definition ตาม `ATTR-Q02: A` — ตรวจรับแล้วที่ `PUT /api/v1/admin/attribute-definitions/{definitionId}` ที่ [Swagger](http://127.0.0.1:56531/docs) แยก Controller/Service/Repository/Interface/schema/OpenAPI ใน `PropertySchemaModule` เดิม คีย์และชนิดข้อมูลไม่รับใน editable snapshot; Service ตรวจชนิดข้อมูลตาม snapshot ที่ repository lock ไว้
  - Contract: ส่ง `{ expectedVersion, snapshot }` เป็น editable snapshot เต็ม optional metadata ที่ไม่ส่งถูกล้าง และฟิลด์ที่มี default ใช้ default ของ schema ตรวจ stale version ก่อนเขียนตอบ 409; deprecated ตอบ 409, ไม่พบตอบ 404, config/ประเภททรัพย์ผิดตอบ 400 ใหม่แต่ละ snapshot มี version/creator/createdAt ของตัวเอง root คง key/creator/createdAt และอัปเดต updatedAt ข้อมูลเดิมไม่เปลี่ยนไม่สร้าง snapshot หรือ Audit ซ้ำ
  - Evidence: Nest build, generated OpenAPI/client และ contract freshness, workspace typecheck, Next production build, lint, format, secret scan และ PostgreSQL integration 113/113 พร้อม Back Office smoke ผ่าน ทดสอบการแก้ครบ 6 ชนิด, ห้าม key/dataType/client attribution, clearing metadata, timestamps/creator/history, validation, live session/role/DENY, no-op, missing/deprecated, Admin/Manager เขียนพร้อมกัน, applicability/archive พร้อมกัน และ rollback ทั้ง snapshot/options/assignments/timestamp เมื่อ Audit ล้มเหลว
  - ใช้ `insertAttributeSnapshot` ภายใน repository ร่วมกับ create เพื่อลดการเขียน snapshot/options/applicability ซ้ำ แยก Prisma read projection/mapper ที่ `persistence/attribute-definition.projection.ts` ให้ list กับ update ใช้ร่วมกัน ชนิด Prisma ไม่ออกจาก persistence สัญญา HTTP ยัง generate จาก Nest รองรับการคงประเภทที่ถูก archive หลังผูกไว้แล้ว แต่ไม่เพิ่มประเภท archive ใหม่
  - ลอง HTTP และอ่านตรงในฐานพัฒนา `46_realestate` แล้ว: Demo key `demo-attribute-revision-1796975665576` มีเวอร์ชัน 1/2 ชนิด BOOLEAN เดิม คำแนะนำเวอร์ชันเก่าคงอยู่ ใหม่ล้างได้ และ Audit `property.attribute.updated` หนึ่งรายการ no-op ไม่เพิ่มเวอร์ชัน stale ตอบ 409/type injection ตอบ 400 ไม่แก้ข้อมูลผู้ใช้เดิม และไม่มี migration ใหม่
  - Version references: ตรวจ Nest 12 controller/parameter handling จาก [official docs](https://docs.nestjs.com/controllers) และ Prisma 7 interactive transactions จาก [versioned docs](https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions) ตาม pinned Nest `12.6.3`/Prisma `7.10.1`; ไม่ใช้ตัวอย่าง Prisma 8 ที่ URL docs ทั่วไป redirect ไป
  - Resume: preview รันที่ Web `56532`, Nest `56531`, Studio `51212` Product Owner รับแล้ว อัปเดต canonical API/data-model/SHARED/traceability ตามผลตรวจ ชุดถัดไปเตรียม Next edit โดยใช้ฟอร์มเดิมร่วมกัน; deprecation/User Grant ยังไม่เริ่ม ไม่ push จน branch เสร็จตามคำสั่งเดิม ถ้า process หยุดใช้ `pnpm preview`/`pnpm db:studio` จาก root รันทดสอบซ้ำด้วย `PG_BIN` และ `TEST_BACK_OFFICE_SMOKE=1` ตาม README

## Phase Status

ตารางนี้ใช้ดู Roadmap และสถานะแบบเร็ว รายละเอียด Objective, In/Out of Scope และ Exit Gate ทั้งหมดอยู่ใน [Implementation Plan](./docs/planning/implementation-plan.md)

| Phase | Goal | Status / Next Gate |
| --- | --- | --- |
| Pre-production requirements | Scope, requirements and architecture baseline | Complete — SRS/Product docs/ADRs |
| Prototype | Validate public/back-office UX and content ownership | Complete — Product Owner approved as sufficient |
| Engineering confirmation | Close stack/structure decisions before code | Complete |
| Phase 0 — Repository Foundation | Reproducible monorepo, API/Web foundations and quality gates | Complete — owner accepted local verification and hosted CI passed |
| Phase 1 — Identity, Access and Audit | Secure internal users, sessions, capabilities and audit | Complete — Product Owner accepted |
| Phase 2 — Property Catalog and Schema | Draft Property/Unit CRUD and configurable attributes | Authorized — Property Type data foundation first |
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
3. อ่านหัวข้อ Current Workstream และรายการ Resume ในไฟล์นี้
4. ตรวจ Exit Gate ของ Phase ปัจจุบันใน [Implementation Plan](./docs/planning/implementation-plan.md)
5. พัฒนาตามขอบเขตที่บันทึกไว้ใน `PROJECT_STATE.md`
6. ก่อนสร้าง shared component/function/schema ให้ตรวจ [`SHARED.md`](./SHARED.md) และค้น Code ด้วย `rg`

## Update Protocol

- อัปเดตทันทีเมื่อเริ่ม/จบ bounded task, พบ blocker, เปลี่ยน Gate หรือรอคำตอบ
- รายการ `[-]` ต้องบอกไฟล์/จุด Resume; ห้ามเขียนเพียง “กำลังทำ”
- เปลี่ยนเป็น `[x]` เมื่อมี Evidence และ validation ผ่านเท่านั้น
- เมื่อ Phase จบ ให้ย่อ checklist เก่าเหลือ Gate evidence แล้วเปิด Current Workstream ใหม่
- ห้ามคัดลอก Git log, รายการ commit รายวัน หรือรายละเอียด Requirement ทั้งชุดมาที่นี่
- Commit การเปลี่ยน Progress พร้อมงานที่ทำให้สถานะเปลี่ยน ไม่สร้าง commit ที่โกหกว่างานเสร็จก่อน Code/Test
