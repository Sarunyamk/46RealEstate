# Code Quality, Ownership and Reuse Standards

เอกสารนี้เป็นกฎกลางข้าม Next.js, NestJS และ Worker เป้าหมายคือ Code ที่เปลี่ยนแปลงได้อย่างปลอดภัย มีเจ้าของชัด และไม่สร้าง abstraction ซ้ำซ้อน คำว่า Clean หรือ DRY ไม่อนุญาตให้ Agent เพิ่ม layer/interface/base class โดยไม่มีปัญหาจริง

## 1. Core Principles

### Single Source of Truth

- Business fact/rule หนึ่งเรื่องมีเจ้าของหนึ่ง Module
- PostgreSQL เป็น authoritative data; Search, cache และ UI state เป็น projection/representation
- NestJS เป็น final authority ของ authorization, validation และ workflow
- OpenAPI จาก NestJS เป็น HTTP contract; `packages/api-client` เป็น generated artifact และห้ามแก้มือ
- Design token/UI primitive อยู่ `packages/ui`; business component อยู่ feature/app เจ้าของ
- Configuration มี typed schema และ owner; ห้าม copy environment/default ไปหลาย app โดยไม่ตั้งใจ

Single Source of Truth ไม่ได้แปลว่าทุกอย่างอยู่ไฟล์เดียว แต่ทุกสำเนาต้องรู้ว่าสร้างจากอะไรและ rebuild/ตรวจ freshness ได้อย่างไร

### Separation of Concerns

- Controller แปล HTTP; ไม่ตัดสิน Business Rule
- Use Case ประสานหนึ่ง business intention
- Domain รักษา invariant โดยไม่รู้จัก framework/database/network
- Repository/Adapter ติดต่อ persistence/provider และแปลง type/error
- Presenter/View Model แปลงข้อมูลเพื่อแสดงผล; ไม่เปลี่ยน business state
- React Component แสดงผล/interaction; ไม่คำนวณ permission/publication rule ขั้นสุดท้าย
- Worker รับงานหลัง commit และต้อง retry/idempotent; ไม่กลายเป็น backend อีกชุด

### Cohesion Before Reuse

วาง Code ใกล้เจ้าของและรวมสิ่งที่เปลี่ยนด้วยเหตุผลเดียวกัน อย่าย้ายไป `shared` เพียงเพราะ syntax คล้ายกัน

### Explicit Over Clever

เลือกชื่อและ flow ที่อ่านได้ตรง ๆ หลีกเลี่ยง metaprogramming, service locator, implicit global state, hidden I/O และ generic framework ภายในที่ทีมต้องเรียนเพิ่มโดยไม่มีผลคุ้มค่า

## 2. DRY Without Wrong Abstractions

ห้ามทำซ้ำ:

- Business invariant และ authorization policy
- Canonical conversion เช่น Money, Area และ Locale mapping
- API/schema definition ที่ generate ได้
- Provider normalization contract
- Design token และ accessible primitive ที่มี semantics เดียวกัน

ยอมให้ซ้ำชั่วคราวได้:

- Presentation markup ที่ดูคล้ายแต่มีความหมาย/การเปลี่ยนแปลงคนละทิศทาง
- Test setup เล็กน้อยที่การรวมทำให้ test อ่านยาก
- Mapping ที่ boundary คนละประเภทและต้องเปลี่ยนแยกกัน

สร้าง shared abstraction เมื่อครบทุกข้อ:

1. มีผู้ใช้จริงอย่างน้อยสองแห่ง
2. Semantics และ lifecycle เดียวกัน ไม่ใช่แค่โค้ดหน้าตาคล้าย
3. มี owner และตำแหน่งที่ชัด
4. API เล็กกว่า/ชัดกว่าการทำซ้ำ
5. Consumer ไม่ต้องรู้ implementation/provider detail
6. มี test ที่พิสูจน์ contract ร่วม

ถ้ายังไม่ครบ ให้เก็บ local และรอ evidence การเปลี่ยนแปลงครั้งถัดไป

## 3. Reuse Decision Tree

```text
กฎนี้เป็น Business Rule หรือไม่?
  yes -> อยู่ Module owner และ expose command/query/policy ที่จำเป็น
  no  -> ทำงานต่อ

เป็น UI primitive ที่ semantics/accessibility เดียวกันหรือไม่?
  yes + มี 2 consumers -> packages/ui
  no                    -> อยู่ feature/app

เป็น provider/library boundary ที่มีผลกว้างหรือมี replacement value จริงหรือไม่?
  yes -> owned Port + Adapter
  no  -> ใช้ library โดยตรงภายใน owner ที่จำกัด

เป็นเพียง syntax ซ้ำหรือชื่อ generic หรือไม่?
  yes -> อย่าสร้าง utils/base service
```

## 4. Interface and Port Policy

ควรมี Port สำหรับ dependency เช่น Repository, PasswordHasher, ObjectStorage, ImageProcessor, ListingSearch, MailSender และงานภายนอกที่ต้อง fake/replace/test contract

ไม่สร้าง Interface อัตโนมัติให้:

- ทุก Use Case class ที่มี implementation เดียว
- React Component
- DTO/mapper เล็กที่อยู่ boundary เดียว
- Library function บริสุทธิ์ที่ไม่มี replacement/cross-boundary need
- Base Repository ที่เปิด CRUD อิสระ

Adapter ใช้ `implements` owned interface และแปลง provider types/errors ให้หยุดที่ boundary ตัวอย่าง `Argon2PasswordHasher implements PasswordHasher`; Domain/Application ไม่รู้คำว่า Argon2

## 5. TypeScript Rules

- เปิด `strict` และ agreed strictness flags ทุก package
- ห้าม `any`; รับ external value เป็น `unknown` แล้ว parse/validate
- ใช้ discriminated union สำหรับ state/result ที่มีหลายกรณีชัดเจน
- หลีกเลี่ยง type assertion; assertion ต้องอยู่หลัง runtime proof หรือ isolated adapter
- ห้าม non-null assertion เพื่อปิด error โดยไม่พิสูจน์ invariant
- ใช้ branded/opaque types เมื่อ ID คนละชนิดสลับกันแล้วอันตราย
- Money, Area, Coordinate, Locale และ Date/Time ต้องมีหน่วย/ความหมายชัด
- ห้าม export type/provider client ที่ไม่จำเป็นจาก package/module
- Public function/component/contract ต้องมี return type ที่อ่านได้; local inference ใช้ได้เมื่อไม่ลดความชัด
- Exhaustive handling สำหรับ workflow status/transaction type; การเพิ่ม case ต้องทำให้ compile/test ชี้จุดที่ต้องแก้

## 6. Naming and Structure

- ใช้คำจาก `GLOSSARY.md`; ห้ามใช้ `property` แทน `listing` เมื่อหมายถึงประกาศ
- ชื่อ Use Case เป็น intention เช่น `PublishListing`, `ArchiveProperty`, `AcceptInquiry`
- Query บอกผลลัพธ์ เช่น `GetPublicListingDetail`; หลีกเลี่ยง `getData`, `process`, `handleThing`
- Port ใช้ความสามารถที่ระบบต้องการ ไม่ลอกชื่อ SDK เช่น `ObjectStorage.putPublicImage` แทนการ expose provider client
- ห้ามสร้าง catch-all `utils`, `helpers`, `common`, `shared-service`, `base-repository`
- File/folder จัดตาม business capability ก่อน technical type; technical subfolder ใช้ภายใน Module เมื่อช่วย dependency direction
- หนึ่ง file ไม่จำเป็นต้องหนึ่ง class หาก value types เล็กและ cohesive; ห้ามรวม unrelated exports เพื่อประหยัดจำนวนไฟล์

## 7. Function, Class and Side-effect Design

- หนึ่ง Use Case มีหนึ่ง business intention แต่ประสานหลาย dependency ได้
- Function ทำงานระดับ abstraction เดียวและชื่อบอก side effect
- I/O, clock, ID generation และ randomness ที่มีผลต่อ business/test ต้อง inject ผ่าน owned dependency หรือส่งเป็น input
- ห้ามซ่อน network/database write ใน getter, mapper, constructor หรือ decorator ที่ชื่อไม่สื่อ
- Mutation หลาย write ที่ต้องสำเร็จร่วมกันอยู่ transaction boundary เดียว
- Retryable operation ต้องมี idempotency strategy ก่อนเปิด retry
- ไม่กำหนดจำนวนบรรทัดตายตัว; แยกเมื่อมีหลายเหตุผลให้เปลี่ยนหรือ test/setup ซับซ้อนเกินความตั้งใจเดียว

## 8. Error and Result Policy

- Domain/Application ใช้ owned error/result ที่มี stable code และ safe context
- Adapter แปลง Prisma/provider/network errors; ห้ามปล่อย raw error เป็น API response
- Controller/BFF map owned errors เป็น status/response ที่ OpenAPI ระบุ
- Unexpected error มี correlation ID และถูก log แบบไม่เปิด secret/PII
- ห้าม catch แล้วเงียบ, คืน `null` ให้ทุก failure หรือใช้ exception เป็น normal branching โดยไม่กำหนด contract
- UI แยก validation, unauthorized, conflict, unavailable และ unexpected failure เมื่อผู้ใช้ต้องแก้ต่างกัน

## 9. Frontend Component Ownership

### `packages/ui`

- tokens, typography, layout primitives
- Button, Input, Select, Dialog, Drawer, Tabs, Carousel primitives
- accessible interaction behavior ที่ไม่รู้จัก Property/Listing/Inquiry
- Story/example และ component tests สำหรับ public API

### App/Feature-owned

- Listing Card, Property Filter, Publication Form, Inquiry Form, Agent Card
- mapping API DTO → View Model
- localized business copy, permission-aware actions และ route composition

ห้ามให้ `packages/ui` import app, API DTO หรือ business Module ถ้า Listing Card มี presentation primitives ที่ใช้ซ้ำ ให้ extract primitive ที่ไม่มีคำว่า Listing แทนการย้ายทั้ง business component

## 10. Next.js and NestJS Duplication Rule

Next.js ทำ validation เพื่อ UX ได้ แต่ NestJS ต้อง validate/authorize อีกครั้งและเป็นคำตอบสุดท้าย Frontend validation schema ห้ามถูกถือเป็น Business Rule authority

เมื่อ schema ต้องแชร์ผ่าน HTTP:

- NestJS OpenAPI เป็น contract
- generated client/type ใช้ใน Next.js transport layer
- Next.js แปลงเป็น form/view model ตามความต้องการ UI
- ห้าม import NestJS Domain source เข้า Next.js เพื่อ “ไม่ให้ซ้ำ” เพราะจะทำลาย deployment/boundary

## 11. Tests as Design Evidence

- Pure rule → Domain unit test
- Use Case orchestration → application test ด้วย owned fake ports
- Port implementation → shared adapter contract test เมื่อเหมาะสม
- Database mapping/constraint → real PostgreSQL integration test
- HTTP/auth/validation → API integration/OpenAPI test
- User journey → browser E2E เฉพาะ critical path
- Regression test อยู่ seam ที่เล็กที่สุดซึ่งพิสูจน์ defect และป้องกันซ้ำ

Test helper ถูกย้าย `packages/testkit` เมื่อมี consumer จริงมากกว่าหนึ่ง package และ semantics เสถียร ห้ามสร้าง giant fixture ที่ mutation ข้าม test

## 12. Review Checklist

- Rule นี้มีเจ้าของหนึ่งแห่งหรือยัง?
- มี Code ซ้ำเพราะ business knowledge ซ้ำ หรือเพียง presentation คล้าย?
- Abstraction มีผู้ใช้จริงสองแห่งและ semantics เดียวกันหรือยัง?
- Dependency ชี้เข้า Domain/owned Port หรือรั่วออกหา framework/provider?
- Function/class ซ่อน I/O หรือ global state หรือไม่?
- Error ถูก normalize และไม่รั่ว private/provider detail หรือไม่?
- Test พิสูจน์ behavior แทน implementation detail หรือไม่?
- การเพิ่ม flexibility นี้รองรับ Requirement จริงหรือเป็น speculative framework?

หากคำตอบไม่ชัด ให้เลือก implementation ที่เล็กและเฉพาะ owner ก่อน แล้วบันทึก evidence แทนการสร้าง abstraction ล่วงหน้า
