# 46 Real Estate — Software Requirements Specification

> Version 0.2 · Draft for shared-understanding approval · 2 ธันวาคม 2569

## Document Control

| รายการ | ค่า |
|---|---|
| Product | 46 Real Estate Website and Back Office |
| Purpose | Company Portfolio + Property Discovery + Property Publishing |
| UI languages | Public Web ไทยและอังกฤษ · Back Office ภาษาไทย |
| Business owner | 46 Real Estate |
| Status | Shared Understanding อนุมัติแล้ว · Full HTML Prototype รอ Product Review |
| Production code | ยังไม่เริ่มจนกว่า Prototype และเอกสารจะได้รับการยืนยัน |

เอกสารนี้เป็นข้อกำหนดแม่ เอกสารรายละเอียดที่เชื่อมโยงอยู่ใน [Documentation Index](docs/README.md) หากข้อความขัดกัน ให้แก้ข้อขัดแย้งในเอกสารต้นทางและปรับเอกสารนี้พร้อมกัน ห้ามใช้ความทรงจำในโค้ดเป็นแหล่งอ้างอิงแทนเอกสาร

## 1. Product Vision

46 Real Estate เป็นเว็บไซต์เดียวที่มีสามหน้าที่สัมพันธ์กัน:

1. **Corporate Portfolio** — สื่อสารตัวตน บริการ ผลงาน และความน่าเชื่อถือของบริษัท
2. **Property Discovery** — ให้บุคคลทั่วไปค้นหา เปรียบเทียบ และดูทรัพย์เพื่อขาย เช่า หรือเซ้ง
3. **Content Hub** — บทความและ Area Guide เพื่อให้ความรู้ สนับสนุน SEO และพาผู้ใช้ไปยังทรัพย์ที่เกี่ยวข้อง

เว็บไซต์เป็นช่องทางเผยแพร่และติดต่อ ไม่ใช่ Marketplace, Booking System หรือ CRM เต็มรูปแบบ

## 2. Goals and Success Criteria

- ผู้ค้นหาทรัพย์หา Listing ที่เหมาะสมและติดต่อบริษัทผ่าน LINE, Email หรือแบบฟอร์มได้ง่าย
- เจ้าของทรัพย์และ Agent ภายนอกติดต่อเพื่อฝากทรัพย์หรือร่วมงานได้โดยไม่ต้องสร้างบัญชี
- บริษัทจัดการข้อมูลทรัพย์ สถานะ ราคา ผู้รับผิดชอบ และเนื้อหาเว็บไซต์ได้จาก Backoffice
- หน้า Public สำคัญค้นพบได้จาก Search Engine และมี Technical SEO ที่ถูกต้อง
- โครงสร้างรองรับอสังหาริมทรัพย์ทุกประเภทและการขยายจากกรุงเทพฯ/ปริมณฑลไปทั่วประเทศ
- Infrastructure library และ provider สำคัญเปลี่ยนได้โดยไม่ทำให้ Business Logic ต้องเขียนใหม่

## 3. Scope

### 3.1 MVP In Scope

- หน้า Home, About, Services, Portfolio/Case Study และ Contact
- Property Search, type-aware Filter, POI/Nearby Discovery, Discovery Collections, Sort, Pagination, Detail, Related, Favorite, Share และ Compare
- Hot Property Carousel และประกาศทั่วไป
- ธุรกรรมขาย เช่า และเซ้ง โดยทรัพย์เดียวมีหลาย Listing ได้
- แบบฟอร์มติดต่อแบบสั้นสำหรับผู้สนใจ เจ้าของทรัพย์ และ Agent/Co-broker
- Content Hub, Article และ Area Guide ภาษาไทย/อังกฤษ
- Backoffice สำหรับ Property Publishing, Dynamic Attributes, Geographic Area/POI, Discovery Collections, Media Import, CSV Import, Hot Property, Content, User/Role และ Inquiry Inbox แบบจำกัด
- Audit Trail สำหรับการกระทำสำคัญ
- SEO, Accessibility, Responsive Design, Analytics Consent และ Privacy Controls

### 3.2 Explicitly Out of Scope for MVP

- การสมัครบัญชีของ Public, เจ้าของทรัพย์ หรือ Agent ภายนอก
- การลงประกาศด้วยตนเองจาก Public/Agent
- Booking, Reservation, Payment, Contract และระบบบริหารค่าเช่า
- CRM Pipeline, Lead Assignment, Agent Notification และการติดตาม Deal
- Commission, Revenue, Sales Ranking และ Agent Performance
- ระบบสร้าง Schema ฐานข้อมูลหรือแก้ Source Code ผ่าน Backoffice
- AI Translation แบบ Auto-publish และการ Sync ประกาศไป Marketplace อัตโนมัติ
- Map/draw-boundary search, commute-time routing, Saved Search Alert และ External Market Valuation

Future scope ต้องผ่านการอนุมัติใหม่ ห้ามรวมเข้า MVP โดยนัย

## 4. Users and Roles

### 4.1 Public Actors

- **Property Seeker** ค้นหา ดู เปรียบเทียบ บันทึกในอุปกรณ์ และติดต่อบริษัท
- **Property Owner** ส่งชื่อ เบอร์โทร และรายละเอียดสั้นเพื่อให้บริษัทติดต่อกลับ
- **External Agent / Co-broker** ติดต่อร่วมงานผ่านช่องทางเดียวกัน

Public actors ไม่มีบัญชีและไม่สามารถสร้างหรือเผยแพร่ Listing

### 4.2 Backoffice Roles

| Role | ขอบเขตหลัก |
|---|---|
| Superadmin | ความสามารถทั้งหมดของระบบ รวม Technical Integration และการกู้คืนการเข้าถึง |
| Admin | เจ้าของบริษัท จัดการผู้ใช้ทั่วไป บทบาท การ Reactivate และ Business Configuration ได้เกือบทั้งหมด แต่แตะ Superadmin/Secret/Code/Database Schema ไม่ได้ |
| Manager / Backoffice | สร้าง แก้ไข Publish, Unpublish, Archive ทรัพย์และ Listing จัดราคา สถานะ Hot Property, CSV และ Assigned Agent |
| Agent | อ่านข้อมูลทรัพย์ที่อนุญาต ดูทรัพย์ที่รับผิดชอบได้ แต่สร้าง แก้ไข ลบ หรือ Publish ไม่ได้ |

Permission ใช้ Deny-by-default และตรวจที่ API ทุกครั้ง รายละเอียดอยู่ที่ [Roles and Permissions](docs/product/roles-permissions.md)

## 5. Canonical Domain Model

ลำดับข้อมูลหลักเป็นแบบ Optional Hierarchy:

`Project → Building → Property → Unit → Listing`

- **Property** คือทรัพย์ทางกายภาพ
- **Unit** คือหน่วยย่อยที่ประกาศแยกได้ เช่น ห้องในคอนโดหรือยูนิตในอาคาร
- **Listing** คือข้อเสนอทางธุรกิจของ Property/Unit หนึ่งรายการ แยกตามขาย เช่า หรือเซ้ง
- ทรัพย์เดียวสามารถมี Listing ขายและเช่าพร้อมกันได้ โดย URL, ราคา และสถานะแยกกัน
- **Assigned Agent** เป็นผู้รับผิดชอบที่แสดงต่อสาธารณะได้
- **Created By** เป็นผู้สร้างข้อมูลและใช้เพื่อ Audit ไม่ใช่ข้อความ Public

คำศัพท์บังคับอยู่ใน [GLOSSARY.md](GLOSSARY.md)

## 6. Functional Requirements

### 6.1 Corporate and Content

- Home ต้องมี Hero, Search Entry, Hot Property Carousel, Featured Content, Services, Proof/Portfolio และ CTA
- About/Services อธิบายบริการขาย เช่า ซื้อ เซ้ง และการทำงานกับเจ้าของ/Agent
- Portfolio/Case Study แสดงผลงานบริษัทโดยแยกจากประกาศทรัพย์
- Content Hub รองรับ Article และ Area Guide ที่เชื่อมไปยัง Search Landing Page และ Listing
- เนื้อหาสาธารณะที่กำหนดเป็น Bilingual ต้องมี TH/EN ก่อน Publish

### 6.2 Search and Discovery

- ค้นหาและกรองตาม Transaction, Property Type, Geographic Area/Project, Price, Bedroom, Bathroom, Area, Furnishing, Pet Policy, Move-in Availability, Amenities, Nearby POI และ Dynamic Filter ที่อนุญาต
- Search state อยู่ใน URL เพื่อ Share, Back/Forward และ SEO ได้
- Sort อย่างน้อย Recommended, Latest/Last Verified, Price Low–High/High–Low, Area และ Nearest เมื่อมี POI context
- Listing Card แสดงรูป ราคา Transaction, Type, Location, Key facts, Availability, POI ที่ใกล้ที่สุดพร้อม Approximate Distance และ Hot badge เมื่อเกี่ยวข้อง
- Compare รองรับรายการที่เปรียบเทียบกันได้และแสดงค่าไม่พร้อมใช้อย่างชัดเจน
- Favorite ใช้ Local Storage ใน MVP เพราะ Public ไม่มีบัญชี
- Listing Detail มี Gallery, Facts, Dynamic Attributes, Description, Map, Assigned Agent, Contact CTA, Nearby Places แยกประเภท, Related และ SEO metadata
- Listing ที่ไม่พร้อมให้บริการแล้วยังคงเข้าถึงได้ แสดงสถานะชัดเจนและแนะนำทรัพย์ใกล้เคียง
- Home/Landing มี Discovery Collections เช่น ใกล้ BTS/MRT, ใกล้สถานศึกษา, Pet Friendly, พร้อมเข้าอยู่, Family, Luxury และ Investment

### 6.3 Inquiry and Contact

- แบบฟอร์มเก็บเพียงชื่อ เบอร์โทร และข้อความ พร้อม Context ที่ระบบแนบ เช่น Listing/หน้า/ภาษา
- ผู้ใช้เลือก LINE Business หรือ Email ได้โดยตรง
- ระบบไม่สัญญาว่าเป็นการจองและไม่แสดง Availability แบบ Real-time Booking
- Backoffice Inquiry Inbox มีเพียง `New`, `Contacted`, `Closed`, `Spam`
- ไม่มี Assignment, Pipeline, Commission หรือ Agent Notification ใน MVP

### 6.4 Property Publishing Backoffice

- CRUD Property, Unit และ Listing ตามสิทธิ์
- Draft, Review, Published, Unpublished/Archived และ Transaction Availability ต้องแยกความหมายกัน
- รองรับ Validation, Preview และ Bilingual Publication Gate ก่อน Publish
- แก้ราคา สถานะ Assigned Agent, Hot Property, ลำดับ Carousel และช่วงเวลาแสดงผลได้
- แสดง Audit History ของผู้สร้าง ผู้แก้ไข ผู้ Publish และการเปลี่ยนแปลงสำคัญ
- Soft Delete/Archive เป็นค่าเริ่มต้น; Hard Delete จำกัดเฉพาะกรณีที่กำหนด

### 6.5 Dynamic Property Attributes

ใช้ Hybrid Schema:

- Core fields ที่ Workflow, Search และ Permission พึ่งพาเก็บเป็นคอลัมน์/Entity ที่ชัดเจน
- Admin และ Manager สร้าง `AttributeDefinition` ได้ เช่น ชื่อ TH/EN, Data Type, Required, Property Types, Options, Unit, Visible, Filterable, Comparable, Sort Order และ Validation โดย Admin เพิกถอน capability ของ Manager รายบุคคลได้
- ค่าของ Attribute ที่ยืดหยุ่นเก็บในโครงสร้าง Dynamic เช่น JSONB โดยไม่แก้ Database Schema ทุกครั้ง
- Attribute ห้ามควบคุม Permission, Publication Workflow หรือ Logic สำคัญ
- หากต้องเปลี่ยน Data Type ของ Attribute ที่มีข้อมูลแล้ว ให้ Deprecate และสร้าง Definition ใหม่

### 6.6 Media and Video

- ไม่มี Image Upload UI ใน MVP
- ผู้ดูแลให้ Google Drive links; Backend/Worker ตรวจสิทธิ์ นำเข้าไฟล์ แล้วเก็บใน Managed Object Storage/CDN
- Public ห้าม Hotlink รูปจาก Google Drive
- รองรับ Alt text, Caption, Sort order, Cover image และสถานะ Import
- YouTube ใช้ Custom Poster และโหลด iframe หลังคลิก เพื่อลด UI ที่ไม่จำเป็น; ไม่รับประกันการซ่อน Branding ของ YouTube ทั้งหมด

### 6.7 CSV Import

- Manager ดาวน์โหลด Template ที่มี Version และกรอกตามคอลัมน์มาตรฐาน
- Import ต้องมี Upload → Parse → Validate → Preview → Confirm
- Error ต้องระบุ Row/Column/Message และดาวน์โหลดผลลัพธ์ได้
- รองรับการสร้าง/อัปเดตผ่าน Stable Identifier โดยไม่ทำซ้ำโดยไม่ตั้งใจ
- Import ทำงานแบบ Job และมี Audit; ห้าม Publish อัตโนมัติเมื่อข้อมูลไม่ผ่าน Publication Gate

### 6.8 Map

- Prototype ใช้ Leaflet และ OpenStreetMap attribution
- Leaflet เป็น Rendering Library ไม่ใช่ Tile Provider
- Production ต้องเลือก Tile/Geocoding Provider ที่สอดคล้อง Usage Policy และปริมาณใช้งาน
- Integration อยู่หลัง Map/Geocoding Adapter และห้ามผูก Business Logic กับ Provider
- ห้ามเลือกบริการมีค่าใช้จ่ายโดยไม่ได้รับอนุมัติจากเจ้าของโครงการ

### 6.9 Location, POI and Discovery Collections

- Geographic Area, Point of Interest, Transit Line/Station และ Nearby Place Relation เป็น Core Domain ไม่ใช่ Dynamic Attribute หรือข้อความใน Listing
- Project เป็นแหล่งพิกัด/POI เริ่มต้นให้ Property/Unit ในโครงการ; override ต้องมีเหตุผลและ Audit
- MVP คำนวณ Approximate straight-line distance โดยไม่พึ่ง Routing Provider และแสดงคำว่า “ประมาณ”
- Walking distance/time แสดงเมื่อมีข้อมูล routed ที่ตรวจสอบได้จาก replaceable provider เท่านั้น
- Admin/Manager จัดการ POI, source, verification, relation review และ Discovery Collection ผ่าน Backoffice
- Collection รองรับ Manual/Dynamic rules, TH/EN, placement, schedule, preview และ Publish gate

Functional detail ทั้งหมดอยู่ที่ [Feature Requirements](docs/product/feature-requirements.md)

## 7. Backoffice Editability Rule

Prototype ต้องมี **Content Ownership Overlay** ที่เปิด/ปิดได้ และติดป้ายทุกส่วนสำคัญเป็น:

- `BO` — แก้ได้ผ่าน Backoffice
- `SYSTEM` — ระบบคำนวณหรือสร้างจากข้อมูล
- `CODE` — เปลี่ยนผ่าน Source/Deployment เท่านั้น
- `PENDING` — ยังรอ Business, Legal หรือ Provider decision

ตารางสิทธิ์แก้ไขอยู่ที่ [Content Control Matrix](docs/prototype/content-control-matrix.md)

## 8. Architecture Requirements

### 8.1 Stack and Repository

- TypeScript strict monorepo
- Next.js สำหรับ Public Website และ Backoffice UI
- NestJS สำหรับ Business API
- PostgreSQL เป็น Transactional Source of Truth
- Prisma อยู่เฉพาะ Infrastructure Adapter ของ NestJS
- Typesense เป็น Search Read Model ที่สร้างใหม่ได้
- Worker + Transactional Outbox สำหรับ Media Import, Search Sync และงาน Async
- OpenAPI เป็น API contract และสร้าง Typed Client ให้ Next.js

### 8.2 Request Flow

- Browser interaction: `Browser → Next.js BFF/Route Handler → NestJS`
- Server-rendered read: `Next.js Server Component → NestJS` โดยตรงเมื่อเหมาะสม
- Next.js ทำ Web orchestration, cookie/session boundary และ response shaping เท่านั้น
- NestJS เป็น Single Source of Truth ของ Business Rules, Authorization และ Validation

### 8.3 NestJS Boundaries

`Controller → Application/Use Case → Domain → Port ← Infrastructure Adapter`

- Controller รับ request และ map response ไม่ใส่ Business Logic
- Repository interface เป็น Port ของ Domain/Application; Prisma เป็น Adapter
- `PasswordHasher` มี contract เช่น `hash`, `verify`, `needsRehash`; Argon2id เป็น Adapter ที่เปลี่ยนได้
- หลีกเลี่ยง Generic Base Repository, God Service, Shared Utils ที่รวมคนละ Domain และการทำซ้ำ Business Rule

### 8.4 Next.js Boundaries

- Server Component เป็นค่าเริ่มต้น; Client Component ใช้เมื่อจำเป็นต้องมี browser state/interaction
- Public data access ผ่าน generated API client ไม่เรียก Prisma หรือ Database
- SEO metadata, canonical, hreflang และ structured data สร้างฝั่ง server
- URL เป็น Single Source of Truth ของ public search state

รายละเอียดอยู่ใน [System Architecture](docs/architecture/system-architecture.md), [Next.js Standards](docs/engineering/nextjs-standards.md) และ [NestJS Standards](docs/engineering/nestjs-standards.md)

## 9. SEO Requirements

- URL สาธารณะแยก `/th` และ `/en` พร้อม localized slug และ stable identifier
- มี canonical และ reciprocal hreflang ถูกต้อง
- Index เฉพาะ Curated Landing Pages; Filter combination ทั่วไปใช้ noindex/canonical ตามกฎ
- Sitemap แยกตาม content type/language และรวมเฉพาะหน้าที่ indexable
- Listing ปิดแล้ว: HTTP 200, noindex/follow, ถอดจาก sitemap และแนะนำรายการอื่น
- Structured data ใช้เฉพาะชนิดที่ตรงเนื้อหา เช่น Organization, BreadcrumbList และ Article; ไม่ใช้ Product/VacationRental เพื่อหวัง rich result ที่ไม่ตรงบริบท
- Core Web Vitals target ที่ p75: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1
- Admin แก้ SEO title/description/เนื้อหาได้ แต่ canonical, robots, hreflang และ schema mechanics เป็น System rule

รายละเอียดอยู่ที่ [SEO Requirements](docs/seo/seo-requirements.md)

## 10. Security, Privacy and Audit

- Opaque revocable server-side session; cookie เป็น HttpOnly, Secure และ SameSite ตามความเหมาะสม
- Rate Limit, CSRF/Origin protection, Login throttling และการตรวจสิทธิ์ฝั่ง Server สำหรับ Back Office
- Password hash ผ่าน version-aware PasswordHasher โดยใช้ Argon2id เป็นค่าเริ่มต้น
- RBAC ตรวจที่ NestJS API; การซ่อน UI ไม่ถือเป็น Authorization
- Audit Trail แยกจาก Operational Log และเก็บ Actor, Action, Target, Time และ before/after ที่เหมาะสม
- Privacy Notice acknowledgment แยกจาก optional Marketing Consent
- Inquiry เก็บข้อมูลเท่าที่จำเป็นและไม่มีเอกสาร/รูปใน Public form
- Retention, DSR และ Cookie category ต้องผ่าน Legal/Privacy review ก่อน Production

## 11. UX, Visual and Accessibility

- ทิศทาง `Modern Editorial Luxury`: น้ำเงินเข้ม ทอง พื้นสว่าง Typography อ่านง่าย
- Responsive ครบ Mobile, Tablet และ Desktop
- Animation มีจุดประสงค์ สุภาพ และรองรับ `prefers-reduced-motion`
- ห้าม Scroll hijacking, autoplay ที่รบกวน, animation หนัก และ 3D ที่ทำลาย Performance
- Keyboard navigation, visible focus, semantic HTML, form label/error และ contrast มุ่งสู่ WCAG 2.2 AA
- Empty, Loading, Error, No Result, Unavailable และ Permission Denied ต้องมี state ที่ออกแบบไว้

## 12. Non-functional Requirements

- Availability, backup, RPO/RTO และ incident process ใช้ค่าเริ่มต้นชั่วคราวตาม [Production Readiness](docs/operations/production-readiness.md) และยืนยันหลังทดลองใช้งาน
- API และ background job ต้อง idempotent ในจุดที่ retry ได้
- Search index และ derived media metadata ต้อง rebuild ได้จาก PostgreSQL/managed assets
- ใช้ structured logs, metrics, traces, health checks และ alerting โดยไม่บันทึก secret/PII เกินจำเป็น
- Provider และ library version ต้อง pin และอัปเกรดผ่าน test ไม่อิงคำสั่งของเวอร์ชันเก่าโดยไม่ตรวจเอกสารทางการ

## 13. Testing and Quality Gates

- Unit test สำหรับ Domain และ Use Case
- Integration test สำหรับ Repository Adapter, Outbox, Search Sync และ Import
- Contract test ระหว่าง OpenAPI กับ generated client
- E2E สำหรับ Search → Detail → Contact และ Backoffice Draft → Publish → Public
- Authorization matrix test ทุก role/action
- SEO, Accessibility, Responsive, Performance และ security checks ก่อน release
- CI ต้องผ่าน typecheck, lint, tests, build, migration validation และ dependency/security scan

รายละเอียดอยู่ที่ [Testing Strategy](docs/engineering/testing-strategy.md)

## 14. Delivery Lifecycle (High-level)

หัวข้อนี้อธิบายวงจรส่งมอบระดับ Product เท่านั้น Phase การพัฒนา, In/Out of Scope และ Exit Gate ที่ Agent ต้องใช้ทำงานจริงเป็นเจ้าของโดย [Production Implementation Plan](docs/planning/implementation-plan.md)

1. **Requirements and Architecture** — เอกสารชุดนี้และ ADR
2. **Full Interactive HTML Prototype** — Public ครบ flow และ Backoffice representative flow
3. **Prototype Review** — ปรับ UX, content ownership และ scope
4. **Production Foundation** — Monorepo, contracts, auth, database และ CI/CD
5. **MVP Implementation** — Public, Backoffice, import, search, media, SEO
6. **UAT and Launch Readiness** — content, legal, security, performance, backup และ observability

## 15. Prototype Acceptance

Prototype ต้องแสดงอย่างน้อย:

- Home + Hot Property, Search/Filter/Results, Listing Detail และ Compare
- Discovery Collections, Nearby POI filters/card context และ Nearby Places บน Listing Detail
- Portfolio/Case Study, Article/Area Guide และ Contact/ฝากทรัพย์/Co-broker
- Responsive layout, meaningful animation และ key UI states
- Backoffice Dashboard, Property List/Editor, Dynamic Schema, Location/POI, Discovery Collections, Hot Property, CSV Import, Content, User/Role และ Inquiry Inbox
- Content Ownership Overlay ที่บอกว่าอะไรแก้ผ่าน Backoffice ได้
- Demo data ต้องติดป้ายชัดว่าเป็นข้อมูลสมมติ

รายละเอียดอยู่ที่ [Prototype Brief](docs/prototype/prototype-brief.md)

## 16. Pending Inputs — Not Prototype Blockers

- Logo, final brand font, company profile, address และ official contact channels
- Production hosting, object storage, email, analytics, map tile/geocoding provider และ budget
- Legal wording, privacy retention, cookie categories และ consent tooling
- Production availability/RPO/RTO หลังทดลองใช้และประเมินผลกระทบ
- การยืนยัน Sales countdown/agent performance เป็น Future scope เท่านั้น

รายการติดตามอยู่ที่ [Open Items](docs/planning/open-items.md)

## 17. Shared-understanding Approval

Business requirements Q1–Q100 ถูกนำมาสรุปในเอกสารชุดนี้แล้ว การยืนยันเอกสารนี้หมายถึง:

- วิสัยทัศน์ ขอบเขต บทบาท Workflow และ Architecture ตรงกับความตั้งใจ
- รายการใน Section 16 ยังเปิดอยู่แต่ไม่ขวางการทำ Prototype
- อนุญาตให้เริ่ม Full Interactive HTML Prototype ตาม Section 15
- การยืนยัน Prototype ภายหลังจึงเป็น Gate ก่อนเริ่ม Production Application Code

**Approval recorded:** เจ้าของโครงการยืนยันให้เริ่ม Full Prototype แล้วเมื่อ 2 ธันวาคม 2569 ปัจจุบัน Prototype อยู่ที่ [`prototype/`](prototype/) และยังต้องผ่าน Product Review ก่อนเริ่ม Production Application Code
